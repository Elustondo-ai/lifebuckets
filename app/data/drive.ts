import type {TrackerData} from './model';
import {trackerToSheets,type LocalStore,type Snapshot,type SheetRows} from './local-store';
import type {Answer,ApiCall} from './registration';

/** Connecting a Google Drive root folder (UI model pages 16 and 23, 05's pages 26 and 30): the consent of the server's
 *  authorization-code flow, the server-side folder browser, setup with its `choose_tracker` step, the upload of
 *  earlier snapshots, and Disconnect. No Google token ever reaches the browser. Routes and fields are T3's
 *  (`03fc949`); every call carries the regId header. */

export class DriveError extends Error{constructor(message:string,readonly code:string,readonly reason?:string){super(message)}}
const fail=(answer:Answer,fallback:string)=>answer==='offline'?new DriveError('LifeBuckets cannot reach the server. Check your connection and try again.','offline'):
 new DriveError(typeof answer.body.error==='string'?answer.body.error:fallback,String(answer.body.code??'error'),
  typeof answer.body.reason==='string'?answer.body.reason:undefined);
async function post<T>(call:ApiCall,path:string,body:unknown,fallback:string,read:(b:Record<string,any>)=>T):Promise<T>{
 const answer=await call(path,body);
 if(answer==='offline'||!answer.ok)throw fail(answer,fallback);
 return read(answer.body);
}

// ---- Consent: the server's authorization-code flow ------------------------------------------------------------------

/** `connect` from a local member, `reconnect` under "Drive needs approval", `folder` at D3's Close day step. */
export type ConsentPurpose='connect'|'reconnect'|'folder';
/** Where the callback sends the browser, as `/?drive=<outcome>`; `closed` when the user closed the pop-up first (Back to
 *  safety on the unverified-app screen included), which changes nothing. */
export const CONSENT_OUTCOMES=['connected','denied','account_mismatch','scope_missing','consent_needed','state_invalid',
 'not_invited','google_unavailable','membership_changed','scope_refused'] as const;
export type ConsentOutcome=typeof CONSENT_OUTCOMES[number]|'closed';
export const isOutcome=(v:unknown):v is typeof CONSENT_OUTCOMES[number]=>(CONSENT_OUTCOMES as readonly unknown[]).includes(v);
/** `POST /api/drive/connect {purpose}`: Google's authorization URL; 403 `not_invited`, 409 `wrong_state`. */
export function consentUrl(call:ApiCall,purpose:ConsentPurpose):Promise<string>{
 return post(call,'/api/drive/connect',{purpose},'Google Drive could not be reached. Try again.',b=>{
  if(typeof b.url!=='string'||!/^(https:\/\/|\/)/.test(b.url))throw new DriveError('Something went wrong. Try again.','invalid_answer');
  return b.url as string;
 });
}
interface PopupWindow {closed:boolean;close():void;location?:{search?:string;origin?:string}}
interface PopupHost {
 open(url:string,name:string,features:string):PopupWindow|null;
 addEventListener(type:'message',fn:(e:MessageEvent)=>void):void;removeEventListener(type:'message',fn:(e:MessageEvent)=>void):void;
 location:{origin:string};
}
/** The outcome in an address's `?drive=`, or null. */
export function outcomeIn(search:string):typeof CONSENT_OUTCOMES[number]|null{
 const v=new URLSearchParams(search).get('drive');return isOutcome(v)?v:null;
}
/** Opens Google's consent in a pop-up and waits for its outcome: the page loaded there relays `/?drive=` to its
 *  opener (see `relayConsentOutcome`), and the pop-up's own address is read too once it is back on this origin. A
 *  closed pop-up is `closed`; a blocked one is `popup_blocked`, and the page may then go there in full instead. */
export async function connectConsent(call:ApiCall,purpose:ConsentPurpose,host:PopupHost=window,pollMs=300):Promise<ConsentOutcome>{
 const url=await consentUrl(call,purpose);
 const popup=host.open(url,'lifebuckets-drive','popup,width=520,height=680');
 if(!popup)throw new DriveError('Your browser blocked the Google window. Allow pop-ups for LifeBuckets, or continue in this window.','popup_blocked');
 return new Promise<ConsentOutcome>(resolve=>{
  let timer:ReturnType<typeof setInterval>|undefined;
  const done=(outcome:ConsentOutcome)=>{host.removeEventListener('message',listen);if(timer)clearInterval(timer);try{if(!popup.closed)popup.close()}catch{}resolve(outcome)};
  const listen=(e:MessageEvent)=>{
   const d=e.data as {lifebuckets?:string;outcome?:string}|null;
   if(e.origin===host.location.origin&&d?.lifebuckets==='drive'&&isOutcome(d.outcome))done(d.outcome);
  };
  host.addEventListener('message',listen);
  timer=setInterval(()=>{
   if(popup.closed){done('closed');return}
   // Cross-origin while Google shows its pages; readable once the callback has sent it back here.
   try{const found=popup.location?.origin===host.location.origin?outcomeIn(popup.location.search??''):null;if(found)done(found)}catch{}
  },pollMs);
 });
}
/** In a pop-up the callback opened, the page tells its opener the outcome and closes; it answers true when it did. */
export function relayConsentOutcome(win:{opener:unknown;location:{search:string;origin:string};close():void}=window):boolean{
 const outcome=outcomeIn(win.location.search),opener=win.opener as {postMessage?:(m:unknown,o:string)=>void}|null;
 if(!outcome||!opener?.postMessage)return false;
 try{opener.postMessage({lifebuckets:'drive',outcome},win.location.origin);win.close();return true}catch{return false}
}

// ---- The folder browser -----------------------------------------------------------------------------------------------

export interface Folder {id:string;name:string}
const folder=(v:unknown):Folder=>{
 const f=v as Record<string,unknown>;
 if(!f||typeof f.id!=='string'||typeof f.name!=='string')throw new DriveError('Something went wrong. Try again.','invalid_answer');
 return {id:f.id,name:f.name};
};
/** One level of My Drive's folders, by parent and by name; no parent is the top of My Drive. The screen keeps the path. */
export async function listFolders(call:ApiCall,parent?:string):Promise<{parent:Folder|null;folders:Folder[]}>{
 const answer=await call('/api/drive/folders'+(parent?'?parent='+encodeURIComponent(parent):''));
 if(answer==='offline'||!answer.ok)throw fail(answer,'Google Drive could not be reached. Try again.');
 const p=answer.body.parent;
 return {parent:p&&typeof p==='object'?folder(p):typeof p==='string'?{id:p,name:''}:null,
  folders:Array.isArray(answer.body.folders)?answer.body.folders.map(folder):[]};
}

// ---- A shared folder (SPRINT-013): its pasted link -------------------------------------------------------------------

/** What setup connects: a folder picked in the old flow's browser, by ID, or the link of one shared with LifeBuckets. */
export type FolderTarget=string|{link:string};
/** `POST /api/drive/folder`: LifeBuckets can open and edit the linked folder. A refusal says what to fix, such as
 *  `folder_unreachable` before it is shared. Whose folder it is, setup checks after Google's approval. */
export function checkFolderLink(call:ApiCall,link:string):Promise<void>{
 return post(call,'/api/drive/folder',{link},'LifeBuckets couldn’t check that link. Try again.',b=>{
  if(b.shared!==true)throw new DriveError('Something went wrong. Try again.','invalid_answer');
 });
}
/** The link, kept for this tab only while Google's approval takes over the window; read once. */
const LINK_KEY='lifebuckets.folder-link';
export function keepLink(link:string,store:Pick<Storage,'setItem'>=sessionStorage){try{store.setItem(LINK_KEY,link)}catch{}}
export function takeLink(store:Pick<Storage,'getItem'|'removeItem'>=sessionStorage):string{
 try{const link=store.getItem(LINK_KEY)??'';store.removeItem(LINK_KEY);return link}catch{return ''}
}

// ---- Setup: History, the tracker, the check, the switch --------------------------------------------------------------

/** The setup body is at most 300 KB (T3). */
export const MAX_SETUP_BYTES=300*1024;
export const setupBytes=(body:unknown)=>new TextEncoder().encode(JSON.stringify(body)).length;
export interface Linked {state:'linked';rootId:string;historyId:string;trackerId:string;created:boolean;trackerOutside:boolean}
export type SetupAnswer={kind:'linked';linked:Linked}|{kind:'choose';trackers:Folder[]};
/** `POST /api/drive/setup`. A local member sends the local tracker as Sheet rows; when the root already holds trackers
 *  and no `choice` was sent, the answer is `choose`, with the trackers to offer. `choice` is a tracker's ID, to use it
 *  as it is (the local work stays in the browser, inactive), or "new" with the tracker to create "LifeBuckets". A D3
 *  member sends only the folder. A found file is never overwritten. */
export async function setupFolder(call:ApiCall,target:FolderTarget,options:{choice?:string;tracker?:TrackerData;base?:SheetRows|null}={}):Promise<SetupAnswer>{
 const body:Record<string,unknown>=typeof target==='string'?{folderId:target}:{folderLink:target.link};
 if(options.choice)body.choice=options.choice;
 if(options.tracker&&(!options.choice||options.choice==='new'))body.tracker=trackerToSheets(options.tracker,options.base);
 if(setupBytes(body)>MAX_SETUP_BYTES)throw new DriveError('Your tracker is too large to move in one step. Download it instead.','too_large');
 const answer=await call('/api/drive/setup',body);
 if(answer!=='offline'&&answer.status===409&&answer.body.code==='choose_tracker')
  return {kind:'choose',trackers:Array.isArray(answer.body.trackers)?answer.body.trackers.map(folder):[]};
 if(answer==='offline'||!answer.ok)throw fail(answer,'Your folder was not connected. Nothing changed. Try again.');
 const b=answer.body;
 if(typeof b.trackerId!=='string'||typeof b.historyId!=='string')throw new DriveError('Something went wrong. Try again.','invalid_answer');
 return {kind:'linked',linked:{state:'linked',rootId:String(b.rootId??(typeof target==='string'?target:'')),historyId:b.historyId,trackerId:b.trackerId,
  created:b.created===true,trackerOutside:b.trackerOutside===true}};
}
/** Disconnect Google: revokes the whole grant, keeps the membership and every file; 502 `revoke_failed` on a refusal. */
export function disconnectDrive(call:ApiCall):Promise<{disconnected:boolean;state:string}>{
 return post(call,'/api/drive/disconnect',{},'LifeBuckets couldn’t remove its Google access. Try again.',
  b=>({disconnected:b.disconnected===true,state:String(b.state??'linked')}));
}

// ---- Uploading earlier snapshots, one at a time (D6) -----------------------------------------------------------------

export type UploadState='waiting'|'uploading'|'checking'|'done'|'failed';
export interface UploadProgress {items:{id:string;day:string;state:UploadState}[];done:number;total:number;error?:string}
/** At most 10 a minute: a start every 6 s at the soonest, and a 60 s wait after `rate_limited` (05's page 26, T3). */
export const UPLOAD_SPACING_MS=6_000,RATE_WAIT_MS=60_000;
/** Uploads every snapshot not yet in Drive, one at a time, oldest first. Each is found again by its snapshot ID, so a
 *  resend answers `created: false`. Only `status: "done"` marks it uploaded; the browser keeps it either way. A 429
 *  waits 60 s and tries again, twice at most; any other failure stops the run, keeping what is done, and the next run
 *  resumes. */
export async function uploadSnapshots(call:ApiCall,store:Pick<LocalStore,'snapshots'|'markUploaded'|'cells'>,
 onProgress:(p:UploadProgress)=>void=()=>{},wait:(ms:number)=>Promise<void>=ms=>new Promise(r=>setTimeout(r,ms)),now:()=>number=Date.now):Promise<UploadProgress>{
 const all=await store.snapshots(),pending=all.filter(s=>!s.uploaded);
 const items=pending.map(s=>({id:s.id,day:s.day,state:'waiting' as UploadState}));
 const already=all.length-pending.length;
 const progress=():UploadProgress=>({items:items.map(i=>({...i})),done:already+items.filter(i=>i.state==='done').length,total:all.length});
 const base=await store.cells();
 onProgress(progress());
 let lastStart=-Infinity;
 for(const [i,snapshot] of pending.entries()){
  for(let attempt=0;;attempt++){
   const gap=lastStart+UPLOAD_SPACING_MS-now();
   if(gap>0)await wait(gap);
   lastStart=now();items[i].state='uploading';onProgress(progress());
   try{
    const answer=await uploadOne(call,snapshot,base);
    items[i].state='checking';onProgress(progress());
    await store.markUploaded(snapshot.id,{fileId:answer.fileId,name:snapshot.day,at:new Date(now()).toISOString()});
    items[i].state='done';onProgress(progress());
    break;
   }catch(e){
    if(e instanceof DriveError&&e.code==='rate_limited'&&attempt<2){items[i].state='waiting';onProgress(progress());await wait(RATE_WAIT_MS);continue}
    items[i].state='failed';
    const p={...progress(),error:e instanceof Error?e.message:'An earlier day could not be uploaded.'};
    onProgress(p);return p;
   }
  }
 }
 return progress();
}
async function uploadOne(call:ApiCall,s:Snapshot,base:SheetRows|null):Promise<{fileId:string}>{
 return post(call,'/api/drive/snapshots',{snapshotId:s.id,day:s.day,closedAt:s.closedAt,tracker:trackerToSheets(s.tracker,base)},
  'An earlier day could not be uploaded. It stays in this browser; LifeBuckets tries again later.',b=>{
   if(b.status!=='done'||typeof b.fileId!=='string')throw new DriveError('An earlier day’s copy did not check out. LifeBuckets tries again later.','not_done');
   return {fileId:b.fileId};
  });
}
