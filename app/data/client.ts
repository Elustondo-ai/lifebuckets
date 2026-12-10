import {initializeApp,deleteApp,type FirebaseApp} from 'firebase/app';
import {initializeAuth,inMemoryPersistence,browserLocalPersistence,connectAuthEmulator,signInWithEmailAndPassword,signInWithPopup,reauthenticateWithPopup,GoogleAuthProvider,browserPopupRedirectResolver,onAuthStateChanged,signOut,type Auth,type User} from 'firebase/auth';
import {getFirestore,clearIndexedDbPersistence,terminate} from 'firebase/firestore';
import {makeMapView,parseTracker,initialOf,nextColor,validCheckIn,MAX_REFLECTION,type MapView,type ColorEdit,type ColorField,
 type CellColor,type CheckIn,type Phase,type TrackerData} from './model';
import {config} from './config';
import {clearLocalColors} from './local-colors';
import {saveTracker,loadTracker,saveQueue,loadQueue,clearTrackers} from './tracker-cache';
import {createSync,overlayRows,overlayReflections,type Sync,type SyncStatus,type Change,type ChangeField,type Result,
 type BatchAnswer,type DrainResult,type SavedQueue} from './queue';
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
 *  sync: the sync chip's state (GUI page 24). queued: the changes not yet saved. */
export interface State {
 phase:'signed-out'|'loading'|'link'|'ready'|'error'|'cleanup';
 view?:MapView;uid?:string;message?:string;code?:string;shareWith?:string;notice?:string;offline?:string;trusted:boolean;
 initial?:string;assistant?:boolean;pending?:number;unsaved?:Unsaved[];reflections?:Record<string,string>;
 sync?:SyncStatus;queued?:Queued[];
}
/** One cycle event (UI model page 01). The controller adds the day, phase and revision the page showed. */
export type CycleMove={event:'open';date:string}|{event:'next';checkIn?:CheckIn}|{event:'back';to:Phase}|
 {event:'cancel'}|{event:'review'}|{event:'close'};
/** A refused or unconfirmed write: the message to show, and the server's code when there is one. */
export class ActionError extends Error{constructor(message:string,readonly code?:string){super(message)}}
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
/** base: the tracker as last read, or offline the saved copy; the queue is laid over it. sync: this account's queue. */
interface Runtime {app:FirebaseApp;auth:Auth;stops:(()=>void)[];trusted:boolean;epoch:string|null;reads:number;readAt:number;
 pending:number;base?:TrackerData;sync?:Sync}
let runtime:Runtime|undefined,generation=0,bootPromise:Promise<void>|undefined,disposePromise:Promise<void>|undefined;
function stopReads(){++generation;runtime?.stops.splice(0).forEach(fn=>fn());runtime?.sync?.stop();tokenCache=undefined}
function blocked(){return localStorage.getItem(CLEANUP)!==null}
async function exclusive<T>(fn:()=>Promise<T>):Promise<T>{
 if(!navigator.locks)throw Error('Persistence coordination is unavailable. Use a supported browser.');
 return navigator.locks.request('lifebuckets-session',fn);
}
function live(r:Runtime,user:User,token:number){
 return runtime===r&&generation===token&&r.auth.currentUser===user&&!blocked()&&r.epoch===localStorage.getItem(EPOCH);
}
const initialFor=(user:User)=>initialOf(user.displayName,user.email);
type Answer={ok:boolean;status:number;body:Record<string,any>}|'offline';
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
   headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},
   body:body===undefined?undefined:JSON.stringify(body)});
 }catch{return 'offline'}
 let parsed:unknown;
 try{parsed=await response.json()}catch{parsed=undefined}
 const value=parsed&&typeof parsed==='object'?parsed as Record<string,any>:undefined;
 if(response.ok&&value)return {ok:true,status:response.status,body:value};
 if(!value||typeof value.code!=='string')return 'offline';
 return {ok:false,status:response.status,body:value};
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
  const {code,error:message,shareWith}=answer.body;
  emit({...base,phase:LINK_CODES.includes(code)?'link':'error',code,message,shareWith,...queueFields(r)});return;
 }
 try{
  const data=parseTracker(answer.body);makeMapView(data);
  r.base=data;
  if(r.trusted)try{saveTracker(localStorage,user.uid,data)}catch{}
 }catch{emit({...base,phase:'error',code:'invalid_answer',message:'Something went wrong. Reload and try again.',...queueFields(r)});return}
 emit({...base,phase:'ready',...drawn(r,r.base),notice,assistant:answer.body.assistant===true,...queueFields(r)});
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
 return {view:makeMapView({...data,rows:overlayRows(data.rows,entries)}),
  reflections:overlayReflections(data.reflections,entries,notSaved)};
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
  // A trusted device shows its saved copy, with the queue laid over it, while the first read is on its way.
  const copy=r.trusted?loadTracker(localStorage,user.uid):null;
  let early:Pick<State,'view'|'reflections'|'offline'>={};
  if(copy)try{early={...drawn(r,copy.data),offline:copy.savedAt};r.base=copy.data}catch{}
  emit({phase:'loading',uid:user.uid,trusted:r.trusted,initial:initialFor(user),...early,...queueFields(r)});
  // Opening the app sends a saved queue at once, after the first read (05's page 21).
  void read(r,user,token).then(()=>{if(live(r,user,token)&&state.phase==='ready'&&!state.offline)r.sync?.syncNow()});
  // Nothing pushes changes: the page reads again when it is back online, and when it is shown again (UI model page 05).
  // Back online, a waiting queue goes at once instead, and its answer is the fresh read.
  // If the batch can't save (it fails, or is refused whole and pauses), a read still shows what the tracker holds and
  // ends the offline copy (S010-AC11).
  const online=()=>{
   if(!live(r,user,token))return;
   const sync=r.sync;
   if(!sync?.entries().length){void read(r,user,token);return}
   sync.syncNow();
   void sync.drain(BACK_ONLINE_WAIT_MS).then(result=>{if(live(r,user,token)&&(result!=='saved'||state.offline))void read(r,user,token)});
  };
  const offline=()=>{if(live(r,user,token))update(r)};
  const shown=()=>{
   if(!live(r,user,token))return;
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
export async function login(email:string,password:string,trusted:boolean){
 await exclusive(async()=>{
  if(blocked())throw Error('Persistence cleanup is pending. Retry cleanup first.');
  if(runtime){await dispose()}
  if(trusted)localStorage.setItem(TRUST,'yes');else{localStorage.removeItem(TRUST);clearTrackers(localStorage)}
  try{
   await createRuntime(trusted);
   if(!runtime)throw Error('Session unavailable');
   if(config.signIn==='google')await signInWithPopup(runtime.auth,new GoogleAuthProvider(),browserPopupRedirectResolver);
   else await signInWithEmailAndPassword(runtime.auth,email,password);
  }catch(e){await dispose();localStorage.removeItem(TRUST);emit({phase:'signed-out',trusted:false});throw e}
 });
}
// Call immediately before an Assistant request; never persist or expose the token in UI.
export async function getChatToken():Promise<string>{
 const r=runtime,user=r?.auth.currentUser,epoch=generation;
 if(!r||!user||state.uid!==user.uid||blocked()||state.phase!=='ready')throw Error('Sign in to use Assistant.');
 const token=await user.getIdToken();
 if(runtime!==r||generation!==epoch||r.auth.currentUser!==user||state.uid!==user.uid||blocked()||r.epoch!==localStorage.getItem(EPOCH))
  throw Error('Your session changed. Sign in again.');
 return token;
}
/** Reads the tracker again, for Try again. The page then shows what is stored, so refused colors are let go. */
export async function reload():Promise<void>{const {r,user,token}=session();r.sync?.clearRefusedMarks();await read(r,user,token)}
/** For Close's check (S010-AC29): sends the queue and waits for it, then reads again, keeping the refusals. It answers
 *  the view now shown, or undefined if the queue could not be saved or the read could not show a view. */
export async function refresh():Promise<MapView|undefined>{
 const {r,user,token}=session();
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
 const {r}=session(),view=state.view;
 if(state.phase!=='ready'||!view||!r.base||!r.sync)throw new ActionError(NOT_SAVED+' Reload and try again.','not_ready');
 if(!r.trusted&&(state.offline||!navigator.onLine))throw new ActionError(NOT_SAVED+' Reconnect and try again.','offline');
 return {r,view,base:r.base,sync:r.sync};
}
/** A color choice (S010-AC06, AC27): queued and shown at once, sent in a batch. `from` is the color the tracker held as
 *  last read, or the queued entry's when that cell already waits. The batch's answer settles it as saved or Not saved. */
export async function setColor(edit:ColorEdit):Promise<void>{
 const {view,base,sync}=changeable();
 const field:ChangeField=edit.field==='actionStatusDay'?'day':'status';
 if(field==='day'&&!view.openDay)throw new ActionError('Open a day first.','no_day');
 const row=base.rows.find(x=>x.itemId===edit.itemId);
 if(!row)throw new ActionError(NOT_SAVED,'unknown_item');
 const openDay=field==='day'?view.openDay!:undefined;
 const queued=sync.entries().find(e=>e.itemId===edit.itemId&&e.field===field&&e.openDay===openDay);
 const from=queued?.from??(field==='day'?row.actionStatusDay:row.status);
 if(from==='unknown')throw new ActionError('This color can be changed only in your tracker.','unknown');
 sync.add({itemId:edit.itemId,field,from,to:edit.color,...(openDay?{openDay}:{})});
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
 const {view,base,sync}=changeable();
 if(!view.openDay)throw new ActionError('Open a day first.','no_day');
 if(text.length>MAX_REFLECTION)throw new ActionError('A reflection holds up to '+MAX_REFLECTION+' characters.','too_long');
 if(!base.rows.some(x=>x.itemId===itemId))throw new ActionError(NOT_SAVED,'unknown_item');
 const queued=sync.entries().find(e=>e.itemId===itemId&&e.field==='reflection'&&e.openDay===view.openDay);
 sync.add({itemId,field:'reflection',from:queued?.from??base.reflections[itemId]??'',to:text,openDay:view.openDay});
}
/** Keeps a refused reflection's text: queues it again against the tracker's current text. */
export function keepReflection(itemId:string):void{
 const kept=state.sync?.notSaved.find(n=>n.itemId===itemId&&n.field==='reflection');
 if(kept)setReflection(itemId,kept.to);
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
 const answer=await sending(r,()=>api(user,'/api/tracker/cycle',{...move,shown}));
 if(!live(r,user,token))throw new ActionError(SESSION_CHANGED);
 if(answer!=='offline'&&answer.ok){r.sync?.clearRefusedMarks();await read(r,user,token);return}
 const code=answer==='offline'?'offline':String(answer.body.code);
 const message=answer==='offline'?UNREACHABLE:code==='changed'?CHANGED_ELSEWHERE:answer.body.error||NOT_SAVED;
 await read(r,user,token,code==='changed'?CHANGED_ELSEWHERE:undefined);
 throw new ActionError(message,code);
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
