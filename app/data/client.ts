import {initializeApp,deleteApp,type FirebaseApp} from 'firebase/app';
import {initializeAuth,inMemoryPersistence,browserLocalPersistence,connectAuthEmulator,signInWithEmailAndPassword,signInWithPopup,reauthenticateWithPopup,GoogleAuthProvider,browserPopupRedirectResolver,onAuthStateChanged,signOut,type Auth,type User} from 'firebase/auth';
import {getFirestore,clearIndexedDbPersistence,terminate} from 'firebase/firestore';
import {makeMapView,parseTracker,initialOf,nextColor,validCheckIn,localDay,MAX_REFLECTION,NOT_TODAY,type MapView,type MapRow,
 type ColorEdit,type ColorField,type CellColor,type Color,type CheckIn,type Phase,type TrackerData} from './model';
import {config} from './config';
import {clearLocalColors} from './local-colors';
import {saveTracker,loadTracker,saveQueue,loadQueue,clearTrackers} from './tracker-cache';
import {createSync,overlayTracker,type Sync,type SyncStatus,type Change,type ChangeField,type Entry,type Result,
 type BatchAnswer,type DrainResult,type SavedQueue} from './queue';
import {readRegistration,register,recordLocal,requestKey,REG_HEADER,SIGN_OUT_CODES,RegistrationError,type Registration,
 type ApiCall,type Answer} from './registration';
import {LocalStore,StoreFull,indexedDbBackend,localPresence,starterTracker,sheetsToTracker,parseCells,askPersistence,rememberRegId,
 recalledRegId,forgetRegId,databaseName,type SheetRows} from './local-store';
import {applyChanges,applyEvent,RuleError} from './local-rules';
import {connectConsent,consentUrl,outcomeIn,relayConsentOutcome,listFolders,setupFolder,disconnectDrive,uploadSnapshots,checkFolderLink,keepLink,
 takeLink,type ConsentPurpose,type FolderTarget,type UploadProgress} from './drive';
import {startClose,confirmClose,trackerWorkbook,xlsx,downloadName} from './account';
export const hosted=config.hosted;
export const signInMethod=config.signIn;

/** One cell whose latest color change the tracker refused. */
export interface Unsaved {itemId:string;field:ColorField}
/** One queued change, for the unsaved dot on its mark or the "Waiting to save" line under its reflection. */
export interface Queued {itemId:string;field:ChangeField}
/** link: the server says there is no usable link yet; offline: the time of the saved copy being shown, when the server
 *  cannot be reached; phase events are then refused, while a trusted device still queues marks and reflections.
 *  initial: the avatar's letter only, never the name or email. assistant: the server's yes or no, from its latest answer.
 *  view: the tracker as last read with the queue laid over it; during `loading` a trusted device already shows its
 *  saved copy this way. reflections: the open day's reflection text by Item ID, the same way.
 *  pending: phase events in flight plus queued changes. unsaved: color changes the tracker refused (S010-AC28).
 *  sync: the sync chip's state (GUI page 24). queued: the changes not yet saved.
 *  Sprint 012 (UI model pages 14 to 23): registration is what GET /api/registration answered, read before anything
 *  else; `registration` is the phase for `none`, with `noAccount` after Log in found none and `already` after Register
 *  found one. mode says where the live tracker is: `local` in this browser, `linked` in Drive. `local-missing` explains
 *  that this browser lacks the local data the membership says exists. driveApproval: the grant ended (`grant_ended`),
 *  shown over a trusted copy, or as the `drive-approval` phase on another device. storageFull: a local write failed.
 *  upload: the earlier days' upload. closedCopy: where a linked Close day saved its copy; localClosed: saved in this
 *  browser. connecting: setup is moving the tracker, so changes pause. */
export interface State {
 phase:'signed-out'|'loading'|'link'|'ready'|'error'|'cleanup'|'registration'|'local-missing'|'drive-approval';
 view?:MapView;uid?:string;message?:string;code?:string;shareWith?:string;notice?:string;offline?:string;trusted:boolean;
 initial?:string;assistant?:boolean;pending?:number;unsaved?:Unsaved[];reflections?:Record<string,string>;
 sync?:SyncStatus;queued?:Queued[];
 registration?:Registration;mode?:'local'|'linked';noAccount?:boolean;already?:boolean;
 driveApproval?:'disconnected'|'ended';storageFull?:boolean;upload?:UploadProgress;
 closedCopy?:{fileId:string;name:string}|null;localClosed?:boolean;connecting?:boolean;
}
/** One cycle event (UI model page 01). The controller adds the day, phase and revision the page showed. */
export type CycleMove={event:'open';date:string}|{event:'next';checkIn?:CheckIn}|{event:'back';to:Phase}|
 {event:'cancel'}|{event:'review'}|{event:'close'};
/** A refused or unconfirmed write: the message to show, and the server's code when there is one. */
/** `detail` carries a refusal's extra fields, such as `copy_failed`'s `kept` list or `grant_ended`'s `reason`. */
export class ActionError extends Error{constructor(message:string,readonly code?:string,readonly detail?:Record<string,unknown>){super(message)}}
const TRUST='lifebuckets.trusted',CLEANUP='lifebuckets.cleanup',EPOCH='lifebuckets.epoch';
const UNREACHABLE='LifeBuckets cannot reach the server. Check your connection and try again.';
const NOT_SAVED='Your change was not saved.';
const NEEDS_CONNECTION='This needs a connection.';
const SESSION_CHANGED='Your session changed. Sign in again.';
/** Why Close day could not go ahead after sending the queue (S010-AC29). */
const NOT_DRAINED:Record<Exclude<DrainResult,'saved'>,string>={offline:NEEDS_CONNECTION,
 paused:'Sync is paused. Your changes are kept on this device.',failed:'Your changes could not be saved yet. Try again.',
 timeout:'Your changes could not be saved yet. Try again.'};
export const CLOSE_NOT_SAVED='A change was not saved. Check it, then close the day.';
/** Back online, the queue's batch has this long to answer before a plain read shows the tracker. */
const BACK_ONLINE_WAIT_MS=15_000;
/** Signing out waits this long for the queue before asking (GUI page 24). */
const SIGN_OUT_WAIT_MS=15_000;
/** Signing out found changes the tracker does not have: the screen asks before `logout({discard: true})`. */
export class UnsavedChanges extends ActionError{
 constructor(readonly count:number){
  super(count===1?"1 change hasn't reached your tracker. Sign out and lose it?":
   count+" changes haven't reached your tracker. Sign out and lose them?",'unsaved_changes');
 }
}
export const CHANGED_ELSEWHERE='Your tracker changed elsewhere. This is where your day stands now.';
/** A page shown again reads the tracker, unless the last read began this recently (05: spare the read quota). */
const FRESH_MS=10_000;
const LINK_CODES=['not_linked','link_ended','tab_missing'];
let state:State={phase:'signed-out',trusted:false};
const listeners=new Set<()=>void>();
export const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
export const snapshot=()=>state;
function emit(next:State){state=next;listeners.forEach(fn=>fn())}
/** base: the tracker as last read, or offline the saved copy; the queue is laid over it. sync: this account's queue.
 *  registration: the membership this page holds. local: a local member's store and tracker, with its write chain.
 *  intent: which button signed in, Register or Log in. */
interface Runtime {app:FirebaseApp;auth:Auth;stops:(()=>void)[];trusted:boolean;epoch:string|null;reads:number;readAt:number;
 pending:number;base?:TrackerData;sync?:Sync;registration?:Registration;local?:LocalSide;intent?:'register'|'login'}
interface LocalSide {store:LocalStore;tracker:TrackerData;chain:Promise<unknown>;unsaved:Unsaved[];closed:boolean;cells:SheetRows|null}
/** The regId the page holds, sent on every request (UI model page 14). */
let currentRegId:string|undefined;
/** The regId the page holds, for calls made outside `api`, such as the assistant's (registration.ts's REG_HEADER). */
export const regId=():string|null=>currentRegId??null;
let runtime:Runtime|undefined,generation=0,bootPromise:Promise<void>|undefined,disposePromise:Promise<void>|undefined;
function stopReads(){++generation;runtime?.stops.splice(0).forEach(fn=>fn());runtime?.sync?.stop();tokenCache=undefined;currentRegId=undefined}
function blocked(){return localStorage.getItem(CLEANUP)!==null}
async function exclusive<T>(fn:()=>Promise<T>):Promise<T>{
 if(!navigator.locks)throw Error('Persistence coordination is unavailable. Use a supported browser.');
 return navigator.locks.request('lifebuckets-session',fn);
}
function live(r:Runtime,user:User,token:number){
 return runtime===r&&generation===token&&r.auth.currentUser===user&&!blocked()&&r.epoch===localStorage.getItem(EPOCH);
}
const initialFor=(user:User)=>initialOf(user.displayName,user.email);
/** The account's last ID token, in memory only, so a batch sent while the page is being left starts its fetch at once:
 *  the browser may end the page before an awaited token arrives (05's page 21, `keepalive`). Tokens last an hour. */
let tokenCache:{uid:string;token:string;at:number}|undefined;
const TOKEN_FRESH_MS=45*60_000;
async function freshToken(user:User,refresh=false):Promise<string>{
 const token=await user.getIdToken(refresh);tokenCache={uid:user.uid,token,at:Date.now()};return token;
}
/** One call to the tracker routes with a fresh ID token. A network failure, or an answer that is not the server's, is 'offline'.
 *  `refresh` forces a new ID token, after a 401; `keepalive` lets a batch outlive the page being left. */
async function api(user:User,path:string,body?:unknown,options:{refresh?:boolean;keepalive?:boolean}={}):Promise<Answer>{
 let response:Response;
 try{
  const cached=options.keepalive&&!options.refresh&&tokenCache?.uid===user.uid&&Date.now()-tokenCache.at<TOKEN_FRESH_MS?tokenCache.token:undefined;
  // With a cached token nothing is awaited before fetch, so it starts inside pagehide or visibilitychange.
  const token=cached??await freshToken(user,options.refresh===true);
  response=await fetch(path,{method:body===undefined?'GET':'POST',cache:'no-store',credentials:'same-origin',
   keepalive:options.keepalive===true,
   headers:{Authorization:'Bearer '+token,...(currentRegId?{[REG_HEADER]:currentRegId}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},
   body:body===undefined?undefined:JSON.stringify(body)});
 }catch{return 'offline'}
 let parsed:unknown;
 try{parsed=await response.json()}catch{parsed=undefined}
 const value=parsed&&typeof parsed==='object'?parsed as Record<string,any>:undefined;
 if(response.ok&&value)return {ok:true,status:response.status,body:value};
 if(!value||typeof value.code!=='string')return 'offline';
 // The membership is gone or changed: the page signs out, so an old tab never writes into a new registration.
 if((SIGN_OUT_CODES as readonly string[]).includes(value.code)&&path!=='/api/registration')void registrationEnded(value.code);
 return {ok:false,status:response.status,body:value};
}
/** The calls of one signed-in user, for the registration, Drive and account modules. */
const bound=(user:User):ApiCall=>(path,body)=>api(user,path,body);
const ENDED:Record<string,string>={membership_changed:'This account changed on another device. Sign in again.',
 not_registered:'This LifeBuckets account isn’t active any more. Sign in again.'};
let ending=false;
async function registrationEnded(code:string){
 if(ending)return;ending=true;
 try{await logout({discard:true});emit({phase:'signed-out',trusted:false,message:ENDED[code]})}catch{}finally{ending=false}
}
/** Reads the tracker and shows it. Only the newest read of the current session may change the page. This is the only
 *  place `view`, and so `view.cycle`, is set: nothing opens or closes a day on load (UI model page 06). */
async function read(r:Runtime,user:User,token:number,notice?:string):Promise<void>{
 const sequence=++r.reads;r.readAt=Date.now();
 const current=()=>live(r,user,token)&&r.reads===sequence;
 const answer=await api(user,'/api/tracker');
 if(!current())return;
 const base={uid:user.uid,trusted:r.trusted,initial:initialFor(user)};
 if(answer==='offline'){
  // Only an unreachable server falls back to the saved copy; a server answer never does. The copy holds no assistant flag.
  const saved=r.trusted?loadTracker(localStorage,user.uid):null;
  if(saved){try{r.base=saved.data;emit({...base,phase:'ready',...drawn(r,saved.data),offline:saved.savedAt,notice,...queueFields(r)});return}catch{}}
  emit({...base,phase:'error',code:'offline',message:UNREACHABLE,...queueFields(r)});return;
 }
 if(!answer.ok){
  const {code,error:message,shareWith,reason}=answer.body;
  if(code==='grant_ended'){
   // Drive needs approval (UI model page 23): a trusted device shows its saved copy with phase events disabled; any
   // other device shows only Reconnect.
   const why=reason==='disconnected'?'disconnected' as const:'ended' as const,saved=r.trusted?loadTracker(localStorage,user.uid):null;
   if(saved){try{r.base=saved.data;emit({...base,...linkedFields(r),phase:'ready',...drawn(r,saved.data),offline:saved.savedAt,driveApproval:why,notice,...queueFields(r)});return}catch{}}
   emit({...base,...linkedFields(r),phase:'drive-approval',driveApproval:why,message,...queueFields(r)});return;
  }
  emit({...base,phase:LINK_CODES.includes(code)?'link':'error',code,message,shareWith,...queueFields(r)});return;
 }
 try{
  const data=parseTracker(answer.body);makeMapView(data);
  r.base=data;
  if(r.trusted)try{saveTracker(localStorage,user.uid,data)}catch{}
 }catch{emit({...base,phase:'error',code:'invalid_answer',message:'Something went wrong. Reload and try again.',...queueFields(r)});return}
 emit({...base,...linkedFields(r),phase:'ready',...drawn(r,r.base),notice,assistant:answer.body.assistant===true,
  driveApproval:undefined,...queueFields(r)});
}
/** A linked member's part of the state: the registration and the mode, and the upload while it runs. */
function linkedFields(r:Runtime):Pick<State,'registration'|'mode'|'upload'|'closedCopy'>{
 return {registration:r.registration,mode:'linked',upload:state.upload,closedCopy:state.closedCopy};
}
const fieldOf=(field:ChangeField):ColorField=>field==='day'?'actionStatusDay':'status';
/** A saved queue as a new page starts it: waiting changes and refused reflections stay, refused colors go, since the
 *  page shows the tracker's colors afresh, as Try again does. */
function startQueue(saved:SavedQueue|null):SavedQueue|null{
 return saved&&{entries:saved.entries,notSaved:saved.notSaved.filter(n=>n.field==='reflection')};
}
/** The queue's part of the state: what waits, what the tracker refused, and the counts today's screens read. */
function queueFields(r:Runtime):Pick<State,'pending'|'unsaved'|'sync'|'queued'>{
 const status=r.sync?.status(),entries=r.sync?.entries()??[];
 return {pending:r.pending+entries.length,sync:status,queued:entries.map(({itemId,field})=>({itemId,field})),
  unsaved:(status?.notSaved??[]).filter(n=>n.field!=='reflection').map(n=>({itemId:n.itemId,field:fieldOf(n.field)}))};
}
/** The view and reflections the screens draw: the tracker as read, with the queue laid over it (UI model page 10). */
function drawn(r:Runtime,data:TrackerData):Pick<State,'view'|'reflections'>{
 const entries=r.sync?.entries()??[],notSaved=r.sync?.status().notSaved??[];
 const shown=overlayTracker(data,entries,notSaved);
 return {view:makeMapView({...data,rows:shown.rows,outcomes:shown.outcomes}),reflections:shown.reflections};
}
/** Shows the queue's latest state over the current page, without reading. */
function update(r:Runtime){
 if(runtime!==r||!state.uid)return;
 emit({...state,...(state.view&&r.base?drawn(r,r.base):{}),...queueFields(r)});
}
/** Counts one phase event while it is in flight, so the page can tell that a change is still being saved. */
async function sending<T>(r:Runtime,work:()=>Promise<T>):Promise<T>{
 r.pending++;update(r);
 try{return await work()}finally{r.pending--;update(r)}
}
function parseResults(value:unknown):Result[]{
 if(!Array.isArray(value))throw Error('Invalid results');
 return value.map(raw=>{
  const v=raw as Record<string,unknown>;
  if(!v||typeof v.itemId!=='string'||!['status','day','reflection'].includes(v.field as string)||
   !['saved','refused'].includes(v.outcome as string)||(v.code!==undefined&&v.code!==null&&typeof v.code!=='string'))throw Error('Invalid result');
  return {itemId:v.itemId,field:v.field as ChangeField,outcome:v.outcome as Result['outcome'],...(typeof v.code==='string'?{code:v.code}:{})};
 });
}
/** Sends one batch to POST /api/tracker/changes (UI model page 07). Its answer is GET's plus a result per change, so it
 *  replaces the tracker as read, and is saved on a trusted device, with no second read. */
async function sendBatch(r:Runtime,user:User,token:number,changes:Change[],
 options:{keepalive:boolean;refresh:boolean}):Promise<BatchAnswer>{
 if(!navigator.onLine)return {kind:'offline'};
 const answer=await api(user,'/api/tracker/changes',{changes},options);
 if(!live(r,user,token))return {kind:'network'};
 if(answer==='offline')return navigator.onLine?{kind:'network'}:{kind:'offline'};
 if(!answer.ok)return {kind:'status',status:answer.status,code:String(answer.body.code),
  message:typeof answer.body.error==='string'?answer.body.error:undefined};
 let results:Result[],data:TrackerData;
 try{results=parseResults(answer.body.results);data=parseTracker(answer.body);makeMapView(data)}
 catch{return {kind:'status',status:500,code:'invalid_answer',message:'Something went wrong. Reload and try again.'}}
 // A fresh read: an older GET still in flight must not replace it.
 r.base=data;r.reads++;r.readAt=Date.now();
 if(r.trusted)try{saveTracker(localStorage,user.uid,data)}catch{}
 if(state.phase==='ready')emit({...state,...drawn(r,data),offline:undefined,
  ...(typeof answer.body.assistant==='boolean'?{assistant:answer.body.assistant}:{}),...queueFields(r)});
 return {kind:'ok',results};
}
function session(){
 const r=runtime,user=r?.auth.currentUser;
 if(!r||!user||blocked()||state.uid!==user.uid)throw Error('Your session changed. Sign in again.');
 return {r,user,token:generation};
}
async function createRuntime(trusted:boolean){
 if(!config.hosted&&!['127.0.0.1','localhost'].includes(location.hostname))throw Error('This build requires a local review host.');
 if(trusted){try{await probeStorage()}catch{throw Error('Persistence is unavailable. Uncheck remember data and sign in for this session.')}}
 const app=initializeApp(config.firebase,'lifebuckets');
 const auth=initializeAuth(app,{persistence:trusted?browserLocalPersistence:inMemoryPersistence});
 if(!config.hosted)connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
 const r:Runtime={app,auth,stops:[],trusted,epoch:localStorage.getItem(EPOCH),reads:0,readAt:0,pending:0};
 runtime=r;
 await auth.authStateReady();
 if(blocked()){await dispose();return}
 r.stops.push(onAuthStateChanged(auth,user=>{
  if(runtime!==r)return;
  // Keep the auth listener, replace only this account's listeners.
  r.stops.splice(1).forEach(fn=>fn());r.sync?.stop();r.sync=undefined;r.base=undefined;const token=++generation;
  if(!user){emit({phase:'signed-out',trusted:r.trusted});return}
  if(blocked()||r.epoch!==localStorage.getItem(EPOCH)){void dispose();return}
  // This account's queue: kept with the saved copy on a trusted device, in memory only on any other (UI model page 05).
  void freshToken(user).catch(()=>{});
  r.sync=createSync({send:(changes,options)=>sendBatch(r,user,token,changes,options),online:()=>navigator.onLine,
   save:queue=>{if(r.trusted&&live(r,user,token))try{saveQueue(localStorage,user.uid,queue)}catch{}},
   changed:()=>{if(live(r,user,token))update(r)}},startQueue(r.trusted?loadQueue(localStorage,user.uid):null));
  emit({phase:'loading',uid:user.uid,trusted:r.trusted,initial:initialFor(user)});
  // Registration first (UI model page 14): a sign-in alone writes nothing.
  void begin(r,user,token);
  // Nothing pushes changes: the page reads again when it is back online, and when it is shown again (UI model page 05).
  // Back online, a waiting queue goes at once instead, and its answer is the fresh read.
  // If the batch can't save (it fails, or is refused whole and pauses), a read still shows what the tracker holds and
  // ends the offline copy (S010-AC11).
  const online=()=>{
   if(!live(r,user,token))return;
   if(r.local){void syncRegistration(r,user,token);return}
   const sync=r.sync;
   if(!sync?.entries().length){void read(r,user,token);return}
   sync.syncNow();
   void sync.drain(BACK_ONLINE_WAIT_MS).then(result=>{if(live(r,user,token)&&(result!=='saved'||state.offline))void read(r,user,token)});
  };
  const offline=()=>{if(live(r,user,token))update(r)};
  const shown=()=>{
   if(!live(r,user,token)||r.local||!r.registration)return;
   if(document.visibilityState==='hidden'){r.sync?.leave();return}
   if(document.visibilityState==='visible'&&Date.now()-r.readAt>=FRESH_MS)void read(r,user,token);
  };
  const leave=()=>{if(live(r,user,token))r.sync?.leave()};
  // A device that keeps nothing warns before the tab closes while changes wait.
  const warn=(event:BeforeUnloadEvent)=>{
   if(!r.trusted&&live(r,user,token)&&r.sync?.entries().length){event.preventDefault();event.returnValue=''}
  };
  window.addEventListener('online',online);window.addEventListener('offline',offline);
  document.addEventListener('visibilitychange',shown);
  window.addEventListener('pagehide',leave);window.addEventListener('beforeunload',warn);
  r.stops.push(()=>window.removeEventListener('online',online),()=>window.removeEventListener('offline',offline),
   ()=>document.removeEventListener('visibilitychange',shown),()=>window.removeEventListener('pagehide',leave),
   ()=>window.removeEventListener('beforeunload',warn));
 }));
}
/** After sign-in: the registration, then the page its state asks for. Offline, a browser that already holds the
 *  registration opens from its local store or trusted copy, and checks the membership once back online. */
async function begin(r:Runtime,user:User,token:number):Promise<void>{
 const call=bound(user),base={uid:user.uid,trusted:r.trusted,initial:initialFor(user)};
 let registration:Registration,already=false;
 try{registration=await readRegistration(call)}
 catch(e){
  if(!live(r,user,token))return;
  const code=e instanceof RegistrationError?e.code:'error',kept=recalledRegId(localStorage,user.uid);
  if(code==='offline'&&kept)registration={state:kept.state,regId:kept.regId,driveAllowed:false,formerLink:false,local:null};
  else{emit({...base,phase:'error',code,message:code==='offline'?'Connect to the internet to register or log in.':
   e instanceof Error?e.message:'Something went wrong. Reload and try again.'});return}
 }
 if(!live(r,user,token))return;
 if(registration.state==='none'){
  if(r.intent!=='register'){emit({...base,phase:'registration',registration,noAccount:r.intent==='login'});r.intent=undefined;return}
  try{({registration,already}=await register(call,requestKey()))}
  catch(e){if(live(r,user,token))emit({...base,phase:'registration',registration,message:e instanceof Error?e.message:'You weren’t registered. Try again.'});return}
  if(!live(r,user,token))return;
 }else already=r.intent==='register';
 r.intent=undefined;r.registration=registration;currentRegId=registration.regId!;
 rememberRegId(localStorage,user.uid,{regId:registration.regId!,state:registration.state as 'local'});
 if(registration.state==='local')await startLocal(r,user,token,registration,already);
 else startLinked(r,user,token,already);
}
/** Back online, or after setup: reads the registration again and moves to the page it asks for. */
async function syncRegistration(r:Runtime,user:User,token:number){
 try{
  const registration=await readRegistration(bound(user));
  if(!live(r,user,token))return;
  if(registration.regId!==r.registration?.regId){void registrationEnded('membership_changed');return}
  const was=r.registration?.state;r.registration=registration;
  rememberRegId(localStorage,user.uid,{regId:registration.regId!,state:registration.state as 'local'});
  if(was==='local'&&registration.state!=='local'){r.local=undefined;startLinked(r,user,token,false)}
  else if(r.local)emitLocal(r,user);
  else emit({...state,registration});
 }catch{}
}
/** A linked member (UI model page 05): the trusted copy at once, then the tracker; a saved queue goes after the first
 *  read; earlier days still in this browser resume their upload (05's page 26). */
function startLinked(r:Runtime,user:User,token:number,already:boolean){
 const copy=r.trusted?loadTracker(localStorage,user.uid):null;
 let early:Pick<State,'view'|'reflections'|'offline'>={};
 if(copy)try{early={...drawn(r,copy.data),offline:copy.savedAt};r.base=copy.data}catch{}
 emit({phase:'loading',uid:user.uid,trusted:r.trusted,initial:initialFor(user),...early,...linkedFields(r),already,...queueFields(r)});
 void read(r,user,token).then(()=>{
  if(!live(r,user,token)||state.phase!=='ready'||state.offline)return;
  r.sync?.syncNow();void resumeUploads(r,user,token);
 });
}
/** A local member (UI model page 15): the store for this uid and regId, seeded from the starter at the first start, or
 *  an explanation when the membership says this browser should hold data it lacks ("Explain only"). */
async function startLocal(r:Runtime,user:User,token:number,registration:Registration,already:boolean){
 const base={uid:user.uid,trusted:r.trusted,initial:initialFor(user),registration,mode:'local' as const};
 const store=new LocalStore(indexedDbBackend(user.uid,registration.regId!));
 let tracker:TrackerData|null,count:number;
 try{tracker=await store.tracker();count=(await store.snapshots()).length}
 catch{if(live(r,user,token))emit({...base,phase:'error',code:'storage',message:'This browser’s storage isn’t available. LifeBuckets can’t keep your work here.'});return}
 if(!live(r,user,token))return;
 // The membership's markers (GET /api/registration's `local`) say whether this browser should already hold local data;
 // a registration recalled offline has none, so they are read with an empty report.
 const markers=registration.local??await recordLocal(bound(user),{});
 if(!live(r,user,token))return;
 registration={...registration,local:markers};r.registration=registration;
 // Never a silent restart (05's page 25): with no tracker here and no markers to compare, nothing is seeded.
 if(!tracker&&!markers){emit({...base,phase:'error',code:'offline',message:'Connect to the internet to open your LifeBuckets tracker.'});return}
 const presence=localPresence(markers,!!tracker,count);
 if(presence==='missing'||presence==='behind'){emit({...base,phase:'local-missing',code:presence});return}
 let cells=tracker?await store.cells():null;
 if(!tracker){
  const first=await starter(user);tracker=first.tracker;cells=first.cells;
  if(!live(r,user,token))return;
  try{await store.seed(tracker,new Date(),cells);void recordLocal(bound(user),{started:localDay()});void askPersistence()}
  catch(e){if(live(r,user,token))emit({...base,phase:'error',code:e instanceof StoreFull?'storage_full':'storage',storageFull:e instanceof StoreFull,
   message:e instanceof StoreFull?'This browser’s storage is full. LifeBuckets can’t start here.':'This browser’s storage isn’t available.'});return}
  if(!live(r,user,token))return;
 }
 r.local={store,tracker,chain:Promise.resolve(),unsaved:[],closed:false,cells};
 emitLocal(r,user,{already});
}
/** The starter's rows from the server (T3), Pablo's sanitized one once supplied, with its cells kept for the Sheet;
 *  the built-in synthetic starter, with no cells, if the server can't give it. */
async function starter(user:User):Promise<{tracker:TrackerData;cells:SheetRows|null}>{
 try{
  const answer=await api(user,'/api/registration/starter');
  const cells=answer!=='offline'&&answer.ok?parseCells(answer.body):null;
  if(cells)return {tracker:sheetsToTracker(cells),cells};
 }catch{}
 return {tracker:starterTracker(),cells:null};
}
/** Shows the local tracker: saved once the store wrote it, so nothing waits, and the assistant is off (D8). */
function emitLocal(r:Runtime,user:User,extra:Partial<State>={}){
 const side=r.local!;
 emit({phase:'ready',uid:user.uid,trusted:r.trusted,initial:initialFor(user),registration:r.registration,mode:'local',
  view:makeMapView(side.tracker),reflections:side.tracker.reflections,assistant:false,pending:0,queued:[],unsaved:[...side.unsaved],
  sync:{state:navigator.onLine?'saved':'offline',count:0,retryAt:null,pause:null,notSaved:[],lastSavedAt:null},
  storageFull:state.storageFull,localClosed:side.closed,...extra});
}
/** Earlier days kept in this browser from local mode upload once linked, one at a time, and resume at the next load. */
async function resumeUploads(r:Runtime,user:User,token:number){
 const regId=r.registration?.regId;
 if(!regId||r.registration?.state!=='linked'||typeof indexedDB==='undefined')return;
 try{
  const known=await indexedDB.databases?.();
  if(!known?.some(d=>d.name===databaseName(user.uid,regId)))return;
 }catch{return}
 const store=new LocalStore(indexedDbBackend(user.uid,regId));
 const shown=(upload:UploadProgress)=>{if(live(r,user,token))emit({...state,upload})};
 await uploadSnapshots(bound(user),store,p=>{if(p.total>0)shown(p)});
}
async function dispose():Promise<void>{
 if(disposePromise)return disposePromise;
 const r=runtime;stopReads();runtime=undefined;
 if(!r)return;
 disposePromise=(async()=>{try{await signOut(r.auth);await deleteApp(r.app)}finally{disposePromise=undefined}})();
 return disposePromise;
}
async function cleanup(){
 emit({phase:'cleanup',trusted:false,message:'Clearing personal data from this device…'});
 await dispose();
 // Nothing can block these, so saved trackers and colors go first, even if an old tab blocks the cache clear below.
 clearTrackers(localStorage);clearLocalColors(localStorage);
 // Earlier versions kept a Firestore cache under this app name; clearing it touches no network.
 const app=initializeApp(config.firebase,'lifebuckets');
 try{
  const db=getFirestore(app);await terminate(db);
  let failure:unknown;
  for(let attempt=0;attempt<2;attempt++){
   try{await withTimeout(clearIndexedDbPersistence(db),2000);failure=undefined;break}
   catch(e){failure=e;await new Promise(r=>setTimeout(r,250))}
  }
  if(failure)throw failure;
  localStorage.removeItem(TRUST);localStorage.removeItem(CLEANUP);
  emit({phase:'signed-out',trusted:false});
 }catch{
  emit({phase:'cleanup',trusted:false,message:'Cleanup is blocked. Close other LifeBuckets tabs and retry; account switching stays locked.'});
  throw Error('Cleanup blocked');
 }finally{await deleteApp(app)}
}
/** The close's copy (T4): `{id, name}`, such as "2026-12-12 — LifeBuckets — 2026-12-12T21-40-00Z". */
export const copyOf=(v:unknown)=>{
 const c=v as {id?:unknown;fileId?:unknown;name?:unknown}|null,id=c?.id??c?.fileId;
 return c&&typeof id==='string'&&typeof c.name==='string'?{fileId:id,name:c.name}:null;
};
const STORE_FULL_CLOSE='This browser’s storage is full, so the day stays open. Download your tracker to keep your work.';
/** A local member's phase event (UI model pages 15 and 17): the local rules, then the store. A local close keeps the
 *  day as a snapshot and resets it in one transaction, then records the snapshot day and count, best effort. */
async function moveLocal(r:Runtime,user:User,move:CycleMove):Promise<void>{
 const side=r.local!;await side.chain;
 const t=side.tracker,shown={openDay:t.openDay,phase:t.cycle.phase,revision:t.cycle.revision};
 let out:ReturnType<typeof applyEvent>;
 try{out=applyEvent(t,move,shown,new Date(),localDay())}
 catch(e){if(e instanceof RuleError)throw new ActionError(e.message,e.code);throw e}
 try{
  if(out.closed){
   const kept=await side.store.close({day:out.closed.openDay!,closedAt:out.tracker.cycle.closedAt!,tracker:out.closed},out.tracker);
   const count=(await side.store.snapshots()).length;
   void recordLocal(bound(user),{snapshotDay:kept.day,snapshots:count});side.closed=true;
  }else{await side.store.save(out.tracker);if(move.event==='open')side.closed=false}
 }catch(e){
  emitLocal(r,user,{storageFull:e instanceof StoreFull});
  throw new ActionError(e instanceof StoreFull?(move.event==='close'?STORE_FULL_CLOSE:STORAGE_FULL):NOT_SAVED,e instanceof StoreFull?'storage_full':'storage');
 }
 side.tracker=out.tracker;side.unsaved=[];emitLocal(r,user,{storageFull:false});
}
/** The signed-in Google account's display name, for the screens that name it (GUI pages 26, 30 and 32), or '' when it
 *  has none. Never the email (S006-AC17): the screens word an empty name without one. Read at render, never kept. */
export function accountLabel(user:{displayName?:string|null}|null|undefined):string{
 const name=user?.displayName?.trim()??'';
 return name&&!name.includes('@')?name:'';
}
export function accountName():string{return accountLabel(runtime?.auth.currentUser)}
/** Register from the Register-or-Log-in screen, already signed in: a new membership, then local mode. */
export async function registerAccount():Promise<void>{
 const {r,user,token}=session();r.intent='register';await begin(r,user,token);
}

// ---- Google Drive (UI model pages 16 and 23) ---------------------------------------------------------------------------

/** Connect Google Drive's consent in a pop-up (`connect`, `reconnect` or D3's `folder`); after Reconnect the queue goes
 *  and the tracker is read again. A blocked pop-up throws `popup_blocked`; `continueConsentHere` then goes in full. */
export async function connectDrive(purpose:ConsentPurpose):Promise<Awaited<ReturnType<typeof connectConsent>>>{
 const {r,user,token}=session();
 const outcome=await connectConsent(bound(user),purpose);
 if(outcome==='connected'&&purpose==='reconnect'&&live(r,user,token)){r.sync?.syncNow();await read(r,user,token)}
 return outcome;
}
/** The consent in this window: the callback brings the browser back to `/?drive=<outcome>`, and a pasted folder link
 *  waits in this tab for it. */
export async function continueConsentHere(purpose:ConsentPurpose,link?:string):Promise<void>{
 const {user}=session(),url=await consentUrl(bound(user),purpose);
 if(link)keepLink(link);
 location.assign(url);
}
export const takeFolderLink=()=>takeLink();
/** The outcome the callback put in this page's address, read once and cleared from it. */
export function consumeDriveOutcome():ReturnType<typeof outcomeIn>{
 if(typeof location==='undefined')return null;
 const outcome=outcomeIn(location.search);
 if(outcome){const url=new URL(location.href);url.searchParams.delete('drive');history.replaceState(history.state,'',url.pathname+url.search+url.hash)}
 return outcome;
}
export function driveFolders(parent?:string){const {user}=session();return listFolders(bound(user),parent)}
export function checkFolder(link:string){const {user}=session();return checkFolderLink(bound(user),link)}
/** Setup with the chosen root (UI model page 16). A local member's tracker goes as Sheet rows; when the root holds
 *  trackers the answer is `choose`, and the screen asks again with a tracker's ID or "new". A D3 member sends only the
 *  folder. Changes pause while it runs and waiting changes go first. Once linked, changes stay paused while the screen
 *  says so, until `finishConnect`: switching at once replaced the page, and the success message with it. */
export async function connectFolder(folder:FolderTarget,choice?:string){
 const {r,user,token}=session();
 let linked=false;
 emit({...state,connecting:true});
 try{
  if(r.sync?.entries().length&&(await r.sync.drain())!=='saved')throw new ActionError('Your changes must reach your tracker first. Try again.','queue');
  if(r.local)await r.local.chain;
  const answer=await setupFolder(bound(user),folder,{choice,tracker:r.local?.tracker,base:r.local?.cells});
  linked=answer.kind==='linked';
  return answer;
 }finally{if(!linked&&live(r,user,token))emit({...state,connecting:false})}
}
/** Continue, after a folder connected: the membership is read again, the page switches to the Sheet, and earlier days
 *  start uploading. If that read fails, the page reloads, so nothing more is written to the browser's old tracker. */
export async function finishConnect():Promise<void>{
 const {r,user,token}=session(),was=r.registration?.state;
 await syncRegistration(r,user,token);
 if(!live(r,user,token))return;
 if(was==='local'&&r.local){location.reload();return}
 if(state.connecting)emit({...state,connecting:false});
}
/** Uploads earlier days still waiting, as when the app opens. */
export async function retryUploads():Promise<void>{const {r,user,token}=session();await resumeUploads(r,user,token)}
/** Disconnect Google (UI model page 23): waiting changes go first, unless the user agreed to leave them waiting; then
 *  the whole grant is revoked, the membership stays, and the page shows Drive needs approval. */
export async function disconnectGoogle(options:{leaveWaiting?:boolean}={}):Promise<void>{
 const {r,user,token}=session();
 if(!options.leaveWaiting&&r.sync?.entries().length){
  await r.sync.drain(SIGN_OUT_WAIT_MS);
  if(r.sync.entries().length)throw new UnsavedChanges(r.sync.entries().length);
 }
 await disconnectDrive(bound(user));
 if(live(r,user,token))await read(r,user,token);
}

// ---- Close account (UI model page 19) ---------------------------------------------------------------------------------

export function closeAccountStart(){const {user}=session();return startClose(bound(user))}
/** Confirm: the server revokes the grant and ends the membership; then a local-only member's browser copy is deleted,
 *  and only that uid and regId's; then the page signs out. `deleteFailed` says the browser copy couldn't be removed. */
export async function closeAccountConfirm(challenge:string,text:string):Promise<{revoked:boolean;hadGrant:boolean;sharedTracker:boolean;deleteFailed:boolean}>{
 const {r,user}=session(),local=r.registration?.state==='local'?r.local:undefined;
 const result=await confirmClose(bound(user),challenge,text);
 let deleteFailed=false;
 if(local){try{await local.chain;await local.store.destroy()}catch{deleteFailed=true}}
 forgetRegId(localStorage,user.uid);
 await logout({discard:true});
 return {...result,deleteFailed};
}
/** A local member's download: the tracker and every closed day, as one .xlsx built in this browser. */
export async function localDownload():Promise<{name:string;bytes:Uint8Array}|null>{
 const {r}=session();
 if(!r.local)return null;
 await r.local.chain;
 return {name:downloadName(localDay()),bytes:xlsx(trackerWorkbook(r.local.tracker,await r.local.store.snapshots(),r.local.cells))};
}
/** Signs in with the button's intent: Register registers a new account after the sign-in; Log in only opens one, and
 *  says when there is none (UI model page 14). Without an intent, as at a reload, the page offers both. */
export async function login(email:string,password:string,trusted:boolean,intent?:'register'|'login'){
 await exclusive(async()=>{
  if(blocked())throw Error('Persistence cleanup is pending. Retry cleanup first.');
  if(runtime){await dispose()}
  if(trusted)localStorage.setItem(TRUST,'yes');else{localStorage.removeItem(TRUST);clearTrackers(localStorage)}
  try{
   await createRuntime(trusted);
   if(!runtime)throw Error('Session unavailable');
   runtime.intent=intent;
   if(config.signIn==='google')await signInWithPopup(runtime.auth,new GoogleAuthProvider(),browserPopupRedirectResolver);
   else await signInWithEmailAndPassword(runtime.auth,email,password);
  }catch(e){await dispose();localStorage.removeItem(TRUST);emit({phase:'signed-out',trusted:false});throw e}
 });
}
// Call immediately before an Assistant request; never persist or expose the token in UI.
export async function getChatToken():Promise<string>{
 const r=runtime,user=r?.auth.currentUser,epoch=generation;
 if(!r||!user||state.uid!==user.uid||blocked()||state.phase!=='ready')throw Error('Sign in to use Assistant.');
 // D8: the assistant works once the tracker is in Google Drive; the ask route refuses a local member too.
 if(r.local)throw Error('The assistant works once your tracker is in Google Drive.');
 const token=await user.getIdToken();
 if(runtime!==r||generation!==epoch||r.auth.currentUser!==user||state.uid!==user.uid||blocked()||r.epoch!==localStorage.getItem(EPOCH))
  throw Error('Your session changed. Sign in again.');
 return token;
}
/** The signed-in account's ID token, or null when no one is signed in, whatever the phase: the hidden proof page sends it
 *  as `Authorization: Bearer` (SPRINT-013 phase 1). It waits for Firebase to restore a remembered sign-in. */
export async function idToken():Promise<string|null>{
 const r=runtime;if(!r)return null;
 await r.auth.authStateReady();
 const user=r.auth.currentUser;
 return user&&runtime===r&&!blocked()?user.getIdToken():null;
}
/** Reads the tracker again, for Try again. The page then shows what is stored, so refused colors are let go. */
export async function reload():Promise<void>{
 const {r,user,token}=session();
 if(r.local){const t=await r.local.store.tracker();if(t)r.local.tracker=t;r.local.unsaved=[];emitLocal(r,user);return}
 r.sync?.clearRefusedMarks();await read(r,user,token);
}
/** For Close's check (S010-AC29): sends the queue and waits for it, then reads again, keeping the refusals. It answers
 *  the view now shown, or undefined if the queue could not be saved or the read could not show a view. */
export async function refresh():Promise<MapView|undefined>{
 const {r,user,token}=session();
 if(r.local){await r.local.chain;emitLocal(r,user);return state.view}
 if(r.sync&&(await r.sync.drain())!=='saved')return undefined;
 await read(r,user,token);
 return state.phase==='ready'&&!state.offline?state.view:undefined;
}
/** Links the pasted spreadsheet, then reads it. A refusal keeps the earlier link and is thrown as the server's message. */
export async function linkTracker(link:string):Promise<void>{
 const {r,user,token}=session();
 const answer=await api(user,'/api/tracker/link',{link:link.trim()});
 if(!live(r,user,token))throw Error(SESSION_CHANGED);
 if(answer==='offline')throw Error(UNREACHABLE);
 if(!answer.ok)throw Error(answer.body.error);
 r.sync?.clearRefusedMarks();await read(r,user,token);
}
/** Where a mark or a reflection may be made: on the map as shown, online, or offline on a trusted device only. */
function changeable(){
 const {r,user}=session(),view=state.view;
 if(state.phase!=='ready'||!view||(!r.local&&(!r.base||!r.sync)))throw new ActionError(NOT_SAVED+' Reload and try again.','not_ready');
 if(state.connecting)throw new ActionError('Connecting your folder… changes pause for a moment.','connecting');
 if(!r.local&&!r.trusted&&(state.offline||!navigator.onLine))throw new ActionError(NOT_SAVED+' Reconnect and try again.','offline');
 return {r,user,view};
}
/** Whether the caller saw another color than the row shows now, queued changes included (Codex's review, finding C):
 *  a change is checked against what its caller saw, apart from the value the queue started from, which it keeps. */
export function expectedMismatch(row:{status:string;actionStatus:string},field:ColorField,expected:string):boolean{
 return (field==='status'?row.status:row.actionStatus)!==expected;
}
/** A row as the screens show it, queued changes included. */
export function shownRow(view:MapView,itemId:string):MapRow|undefined{
 for(const g of view.groups){if(g.category.itemId===itemId)return g.category;for(const b of g.buckets){if(b.itemId===itemId)return b;const s=b.subBuckets.find(x=>x.itemId===itemId);if(s)return s}}
}
/** The value a change starts from, in tap order (UI model page 20): the item's newest entry when it is for this field
 *  and day, which the change merges into; otherwise the value shown, which earlier queued changes already reached. */
export function fromFor(entries:readonly Entry[],itemId:string,field:ChangeField,openDay:string|undefined,shown:string|null):string|null{
 for(let i=entries.length-1;i>=0;i--){
  const e=entries[i];if(e.itemId!==itemId)continue;
  return e.field===field&&e.openDay===openDay?e.from:shown;
 }
 return shown;
}
/** A change goes to the local rules and store in local mode, or to the queue when linked. */
function submit(r:Runtime,user:User,change:Change):Promise<void>{
 if(r.local)return applyLocal(r,user,change);
 r.sync!.add(change);return Promise.resolve();
}
const STORAGE_FULL='This browser’s storage is full, so this change wasn’t kept. Download your tracker to keep your work.';
/** One local change (UI model page 15): the local rules, then the store; it shows as saved only once written. Writes
 *  run one after another. A refusal or a full store keeps the row's "Not saved" mark. */
function applyLocal(r:Runtime,user:User,change:Change):Promise<void>{
 const side=r.local!;
 const cell:Unsaved|null=change.field==='status'||change.field==='day'?{itemId:change.itemId,field:fieldOf(change.field)}:null;
 const keep=(on:boolean)=>{side.unsaved=side.unsaved.filter(u=>!cell||u.itemId!==cell.itemId||u.field!==cell.field);if(on&&cell)side.unsaved.push(cell)};
 const run=side.chain.then(async()=>{
  const out=applyChanges(side.tracker,[change]);
  if(out.results[0].outcome==='refused'){keep(true);emitLocal(r,user);throw new ActionError(NOT_SAVED,'changed')}
  try{await side.store.save(out.tracker)}
  catch(e){keep(true);emitLocal(r,user,{storageFull:e instanceof StoreFull});throw new ActionError(e instanceof StoreFull?STORAGE_FULL:NOT_SAVED,e instanceof StoreFull?'storage_full':'storage')}
  side.tracker=out.tracker;keep(false);emitLocal(r,user,{storageFull:false});
 });
 side.chain=run.catch(()=>{});
 return run;
}
/** A color choice (S010-AC06, AC27): shown at once; queued and sent in a batch when linked, or kept by the local store. */
export async function setColor(edit:ColorEdit):Promise<void>{
 const {r,user,view}=changeable();
 const field:ChangeField=edit.field==='actionStatusDay'?'day':'status';
 if(field==='day'&&!view.openDay)throw new ActionError('Open a day first.','no_day');
 const row=shownRow(view,edit.itemId);
 if(!row)throw new ActionError(NOT_SAVED,'unknown_item');
 // A tap or a command made between the caller's look and this change wins: nothing is overwritten (finding C).
 if(expectedMismatch(row,edit.field,edit.expected))throw new ActionError('This color changed meanwhile. Nothing changed.','changed');
 const openDay=field==='day'?view.openDay!:undefined;
 const from=fromFor(r.sync?.entries()??[],edit.itemId,field,openDay,field==='day'?row.actionStatus:row.status);
 if(from==='unknown')throw new ActionError('This color can be changed only in your tracker.','unknown');
 await submit(r,user,{itemId:edit.itemId,field,from,to:edit.color,...(openDay?{openDay}:{})});
}
/** Not today (UI model page 20, D5): the square turns white and the outcome is kept, with the color before it. */
export async function notToday(itemId:string):Promise<void>{
 const {r,user,view}=changeable(),row=shownRow(view,itemId);
 if(!view.openDay)throw new ActionError('Open a day first.','no_day');
 if(!row||row.actionStatus==='white'||row.actionStatus==='unknown'||row.outcome)return;
 const from=fromFor(r.sync?.entries()??[],itemId,'outcome',view.openDay,row.outcome);
 await submit(r,user,{itemId,field:'outcome',from,to:NOT_TODAY,day:row.actionStatus as Color,openDay:view.openDay});
}
/** Still to do today (page 20): from Not today, the color before it when red or yellow, else yellow; from Done, the
 *  color before Done while the queue still holds it, else yellow. Anything else changes nothing. */
export async function stillToDo(itemId:string):Promise<void>{
 const {r,user,view}=changeable(),row=shownRow(view,itemId);
 if(!view.openDay||!row)return;
 const entries=r.sync?.entries()??[];
 if(row.outcome){
  await submit(r,user,{itemId,field:'outcome',from:fromFor(entries,itemId,'outcome',view.openDay,row.outcome),to:null,day:'white',openDay:view.openDay});
 }else if(row.actionStatus==='blue')await setColor({itemId,field:'actionStatusDay',expected:'blue',color:beforeDone(entries,itemId)});
}
/** The color before a queued Done, when the queue still holds it; otherwise yellow. */
export function beforeDone(entries:readonly Entry[],itemId:string):Color{
 const done=[...entries].reverse().find(e=>e.itemId===itemId&&e.field==='day'&&e.to==='blue');
 return done&&done.from&&done.from!=='blue'&&done.from!=='white'?done.from as Color:'yellow';
}
/** A tap on a mark: asks for the next color (GUI page 02). Blue and unknown values queue nothing and answer false. */
export async function stepColor(itemId:string,field:ColorField,shown:CellColor):Promise<boolean>{
 const color=nextColor(shown);
 if(color===null||shown==='unknown')return false;
 await setColor({itemId,field,expected:shown,color});
 return true;
}
/** A reflection's text for the open day (S010-AC24): queued at every change, like a mark, and never a color. Empty text
 *  clears it. A refused reflection stays on the device until it is kept, by setting it again, or discarded. */
export function setReflection(itemId:string,text:string):void{
 const {r,user,view}=changeable();
 if(!view.openDay)throw new ActionError('Open a day first.','no_day');
 if(text.length>MAX_REFLECTION)throw new ActionError('A reflection holds up to '+MAX_REFLECTION+' characters.','too_long');
 if(!shownRow(view,itemId))throw new ActionError(NOT_SAVED,'unknown_item');
 const entries=r.sync?.entries()??[],tracker=r.local?.tracker??r.base!;
 const lastText=[...entries].reverse().find(e=>e.itemId===itemId&&e.field==='reflection'&&e.openDay===view.openDay)?.to;
 const from=fromFor(entries,itemId,'reflection',view.openDay,lastText??tracker.reflections[itemId]??'');
 void submit(r,user,{itemId,field:'reflection',from,to:text,openDay:view.openDay}).catch(()=>{});
}
/** Keeps a refused reflection's text: queues it again against the tracker's current text. */
export function keepReflection(itemId:string):void{
 const kept=state.sync?.notSaved.find(n=>n.itemId===itemId&&n.field==='reflection');
 if(kept)setReflection(itemId,kept.to??'');
}
/** Discards a refused reflection's text; the tracker's text shows again. */
export function discardReflection(itemId:string):void{session().r.sync?.forget(itemId,'reflection')}
/** "Sign in again" after a 401 paused the queue (GUI page 24): Google sign-in asks again for the same account, then a
 *  fresh token is taken and the queue resumes. A refusal is thrown, and the queue stays paused. */
export async function signInAgain():Promise<void>{
 const {r,user,token}=session();
 if(config.signIn==='google')await reauthenticateWithPopup(user,new GoogleAuthProvider(),browserPopupRedirectResolver);
 await freshToken(user,true);
 if(live(r,user,token))r.sync?.syncNow();
}
/** Sync now (GUI page 24): resumes a paused queue and sends at once, waiting out a 429 like any send. */
export function syncNow():void{session().r.sync?.syncNow()}
/** The sync panel was opened: the chip stops counting the refusals it lists. */
export function acknowledgeNotSaved():void{session().r.sync?.acknowledge()}
/** Sends the queue and waits for it, as asking the assistant does first (05's page 23). */
export async function saveNow(timeoutMs?:number):Promise<DrainResult>{
 const r=runtime;
 return r?.sync?r.sync.drain(timeoutMs):'saved';
}
/** The one cycle action (UI model page 10). It sends the event with the day, phase and revision the page shows, then
 *  reads again, so a new phase shows only once the tracker holds it. Phase events need a connection and never queue.
 *  Each first starts sending any queued changes; Close day waits for them and stops on a refused one (S010-AC29).
 *  A 409 `changed` shows the stored phase with CHANGED_ELSEWHERE. Every failure ends in a read, is thrown as an
 *  ActionError, and is never retried. */
export async function moveDay(move:CycleMove):Promise<void>{
 const {r,user,token}=session();
 if(r.local)return moveLocal(r,user,move);
 if(state.phase!=='ready'||state.offline||!state.view||!navigator.onLine)throw new ActionError(NEEDS_CONNECTION,'offline');
 if(move.event==='next'&&move.checkIn!==undefined&&!validCheckIn(move.checkIn,state.view.cycle.checkIn?.note??null))
  throw new ActionError('Something went wrong. Reload and try again.','invalid_request');
 if(move.event==='close'&&r.sync){
  const result=await sending(r,()=>r.sync!.drain());
  if(!live(r,user,token))throw new ActionError(SESSION_CHANGED);
  if(result!=='saved')throw new ActionError(NOT_DRAINED[result],result);
  // A refusal the user hasn't seen stops this attempt at Not saved, and is then shown; the next attempt runs the checks
  // on the fresh rows, where the tracker's value already won (UI model page 13).
  if(r.sync.status().notSaved.some(n=>!n.seen)){r.sync.acknowledge();throw new ActionError(CLOSE_NOT_SAVED,'not_saved')}
 }else r.sync?.kick();
 const view=state.view;
 if(state.phase!=='ready'||state.offline||!view)throw new ActionError(NEEDS_CONNECTION,'offline');
 const shown={openDay:view.openDay,phase:view.cycle.phase,revision:view.cycle.revision};
 if(move.event==='open')state={...state,closedCopy:null};
 const answer=await sending(r,()=>api(user,'/api/tracker/cycle',{...move,shown}));
 if(!live(r,user,token))throw new ActionError(SESSION_CHANGED);
 if(answer!=='offline'&&answer.ok){
  // Close day answers once its verified copy is saved (UI model page 17; no 202, no polling route). A close the page
  // never heard back from reads as unconfirmed: the next tap sends it again, and it resumes without a second copy.
  if(move.event==='close')state={...state,closedCopy:copyOf(answer.body.copy)};
  r.sync?.clearRefusedMarks();await read(r,user,token);return;
 }
 const code=answer==='offline'?'offline':String(answer.body.code);
 const message=answer==='offline'?UNREACHABLE:code==='changed'?CHANGED_ELSEWHERE:answer.body.error||NOT_SAVED;
 await read(r,user,token,code==='changed'?CHANGED_ELSEWHERE:undefined);
 // T4's close codes keep their extra fields, such as copy_failed's `kept`, for the Close screen's recovery.
 throw new ActionError(message,code,answer==='offline'?undefined:answer.body);
}
/** Signs out and clears the device. Changes the tracker does not have go first; if some cannot, it throws
 *  UnsavedChanges, and only `logout({discard: true})` signs out without them (GUI page 24). */
export async function logout(options:{discard?:boolean}={}){
 const sync=runtime?.sync;
 if(!options.discard&&sync){
  if(sync.entries().length)await sync.drain(SIGN_OUT_WAIT_MS);
  const left=sync.entries().length+sync.status().notSaved.filter(n=>n.field==='reflection').length;
  if(left)throw new UnsavedChanges(left);
 }
 // Persistent epoch invalidates suspended tabs even after the cleanup marker is removed.
 localStorage.setItem(CLEANUP,'pending');localStorage.setItem(EPOCH,crypto.randomUUID());
 emit({phase:'cleanup',trusted:false,message:'Clearing personal data from this device…'});
 await exclusive(cleanup);
}
export function boot():Promise<void>{
 if(bootPromise)return bootPromise;
 // In the consent pop-up the callback opened, this page only tells its opener the outcome, then closes.
 if(typeof window!=='undefined'&&relayConsentOutcome())return bootPromise=Promise.resolve();
 bootPromise=(async()=>{
  const invalidate=()=>{
   if(blocked()||(runtime&&runtime.epoch!==localStorage.getItem(EPOCH))){
    emit({phase:blocked()?'cleanup':'signed-out',trusted:false,message:blocked()?'Device cleanup is in progress. Close other tabs if it cannot finish.':undefined});
    void dispose().catch(()=>emit({phase:'cleanup',trusted:false,message:'Close this tab to finish device cleanup.'}));
   }
  };
  window.addEventListener('storage',e=>{if(e.key===CLEANUP||e.key===EPOCH){invalidate();if(!blocked()&&!runtime)emit({phase:'signed-out',trusted:false})}});
  window.addEventListener('focus',invalidate);
  document.addEventListener('visibilitychange',invalidate);
  await exclusive(async()=>{
   if(blocked()){await cleanup();return}
   if(localStorage.getItem(TRUST)==='yes'){
    try{await createRuntime(true)}catch(e){emit({phase:'error',trusted:false,message:e instanceof Error?e.message:'Persistent data is unavailable.'})}
   }else clearTrackers(localStorage);
  });
 })();
 return bootPromise;
}

function withTimeout<T>(work:Promise<T>,milliseconds:number):Promise<T>{
 return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Storage operation timed out')),milliseconds);work.then(value=>{clearTimeout(timer);resolve(value)},error=>{clearTimeout(timer);reject(error)})});
}
async function probeStorage(){
 const storage=window.indexedDB;
 if(!storage)throw Error('IndexedDB unavailable');
 const name='lifebuckets-storage-probe-'+crypto.randomUUID();
 await withTimeout(new Promise<void>((resolve,reject)=>{
  const request=storage.open(name,1);
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(Error('Storage blocked'));
  request.onsuccess=()=>{request.result.close();const remove=storage.deleteDatabase(name);remove.onsuccess=()=>resolve();remove.onerror=()=>reject(remove.error)};
 }),2000);
}
