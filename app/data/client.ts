import {initializeApp,deleteApp,type FirebaseApp} from 'firebase/app';
import {initializeAuth,inMemoryPersistence,browserLocalPersistence,connectAuthEmulator,signInWithEmailAndPassword,signInWithPopup,GoogleAuthProvider,browserPopupRedirectResolver,onAuthStateChanged,signOut,type Auth,type User} from 'firebase/auth';
import {getFirestore,clearIndexedDbPersistence,terminate} from 'firebase/firestore';
import {makeMapView,parseTracker,initialOf,nextColor,type MapView,type ColorEdit,type ColorField,type CellColor,
 type CheckIn,type Phase} from './model';
import {config} from './config';
import {clearLocalColors} from './local-colors';
import {saveTracker,loadTracker,clearTrackers} from './tracker-cache';
export const hosted=config.hosted;
export const signInMethod=config.signIn;

/** One cell whose latest color write was not saved. */
export interface Unsaved {itemId:string;field:ColorField}
/** link: the server says there is no usable link yet; offline: the time of the saved copy being shown, read-only.
 *  initial: the avatar's letter only, never the name or email. assistant: the server's yes or no, from its latest answer.
 *  pending: writes sent and not yet answered. unsaved: color writes that failed and were not saved since (S009-AC09). */
export interface State {
 phase:'signed-out'|'loading'|'link'|'ready'|'error'|'cleanup';
 view?:MapView;uid?:string;message?:string;code?:string;shareWith?:string;notice?:string;offline?:string;trusted:boolean;
 initial?:string;assistant?:boolean;pending?:number;unsaved?:Unsaved[];
}
/** One cycle event (UI model page 01). The controller adds the day, phase and revision the page showed. */
export type CycleMove={event:'open';date:string}|{event:'next';checkIn?:CheckIn}|{event:'back';to:Phase}|
 {event:'cancel'}|{event:'review'}|{event:'close'};
/** A refused or unconfirmed write: the message to show, and the server's code when there is one. */
export class ActionError extends Error{constructor(message:string,readonly code?:string){super(message)}}
const TRUST='lifebuckets.trusted',CLEANUP='lifebuckets.cleanup',EPOCH='lifebuckets.epoch';
const UNREACHABLE='LifeBuckets cannot reach the server. Check your connection and try again.';
const NOT_SAVED='Your change was not saved.';
const SESSION_CHANGED='Your session changed. Sign in again.';
export const CHANGED_ELSEWHERE='Your tracker changed elsewhere. This is where your day stands now.';
/** A page shown again reads the tracker, unless the last read began this recently (05: spare the read quota). */
const FRESH_MS=10_000;
const LINK_CODES=['not_linked','link_ended','tab_missing'];
let state:State={phase:'signed-out',trusted:false};
const listeners=new Set<()=>void>();
export const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
export const snapshot=()=>state;
function emit(next:State){state=next;listeners.forEach(fn=>fn())}
interface Runtime {app:FirebaseApp;auth:Auth;stops:(()=>void)[];trusted:boolean;epoch:string|null;reads:number;readAt:number;
 pending:number;unsaved:Unsaved[]}
let runtime:Runtime|undefined,generation=0,bootPromise:Promise<void>|undefined,disposePromise:Promise<void>|undefined;
function stopReads(){++generation;runtime?.stops.splice(0).forEach(fn=>fn())}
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
/** One call to the tracker routes with a fresh ID token. A network failure, or an answer that is not the server's, is 'offline'. */
async function api(user:User,path:string,body?:unknown):Promise<Answer>{
 let response:Response;
 try{
  const token=await user.getIdToken();
  response=await fetch(path,{method:body===undefined?'GET':'POST',cache:'no-store',credentials:'same-origin',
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
 const base={uid:user.uid,trusted:r.trusted,initial:initialFor(user),pending:r.pending,unsaved:[...r.unsaved]};
 if(answer==='offline'){
  // Only an unreachable server falls back to the saved copy; a server answer never does. The copy holds no assistant flag.
  const saved=r.trusted?loadTracker(localStorage,user.uid):null;
  if(saved){try{emit({...base,phase:'ready',view:makeMapView(saved.data),offline:saved.savedAt,notice});return}catch{}}
  emit({...base,phase:'error',code:'offline',message:UNREACHABLE});return;
 }
 if(!answer.ok){
  const {code,error:message,shareWith}=answer.body;
  emit({...base,phase:LINK_CODES.includes(code)?'link':'error',code,message,shareWith});return;
 }
 let view:MapView;
 try{
  const data=parseTracker(answer.body);view=makeMapView(data);
  if(r.trusted)try{saveTracker(localStorage,user.uid,data)}catch{}
 }catch{emit({...base,phase:'error',code:'invalid_answer',message:'Something went wrong. Reload and try again.'});return}
 emit({...base,phase:'ready',view,notice,assistant:answer.body.assistant===true});
}
/** Counts one write while it is in flight, so the page can tell that a change is still being saved. */
async function sending<T>(r:Runtime,work:()=>Promise<T>):Promise<T>{
 const shown=()=>{if(runtime===r&&state.uid)emit({...state,pending:r.pending,unsaved:[...r.unsaved]})};
 r.pending++;shown();
 try{return await work()}finally{r.pending--;shown()}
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
 const r:Runtime={app,auth,stops:[],trusted,epoch:localStorage.getItem(EPOCH),reads:0,readAt:0,pending:0,unsaved:[]};
 runtime=r;
 await auth.authStateReady();
 if(blocked()){await dispose();return}
 r.stops.push(onAuthStateChanged(auth,user=>{
  if(runtime!==r)return;
  // Keep the auth listener, replace only this account's listeners.
  r.stops.splice(1).forEach(fn=>fn());const token=++generation;r.unsaved=[];
  if(!user){emit({phase:'signed-out',trusted:r.trusted});return}
  if(blocked()||r.epoch!==localStorage.getItem(EPOCH)){void dispose();return}
  emit({phase:'loading',uid:user.uid,trusted:r.trusted,initial:initialFor(user)});
  void read(r,user,token);
  // Nothing pushes changes: the page reads again when it is back online, and when it is shown again (UI model page 05).
  const online=()=>{if(live(r,user,token))void read(r,user,token)};
  const shown=()=>{
   if(document.visibilityState==='visible'&&live(r,user,token)&&Date.now()-r.readAt>=FRESH_MS)void read(r,user,token);
  };
  window.addEventListener('online',online);
  document.addEventListener('visibilitychange',shown);
  r.stops.push(()=>window.removeEventListener('online',online),()=>document.removeEventListener('visibilitychange',shown));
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
/** Reads the tracker again, for Try again. The page then shows what is stored, so earlier failed writes are let go. */
export async function reload():Promise<void>{const {r,user,token}=session();r.unsaved=[];await read(r,user,token)}
/** A fresh read that keeps the list of failed writes, for Close's check that the numbers match the tracker. It answers
 *  the view now shown, or undefined if the read could not show one. */
export async function refresh():Promise<MapView|undefined>{
 const {r,user,token}=session();await read(r,user,token);
 return state.phase==='ready'&&!state.offline?state.view:undefined;
}
/** Links the pasted spreadsheet, then reads it. A refusal keeps the earlier link and is thrown as the server's message. */
export async function linkTracker(link:string):Promise<void>{
 const {r,user,token}=session();
 const answer=await api(user,'/api/tracker/link',{link:link.trim()});
 if(!live(r,user,token))throw Error(SESSION_CHANGED);
 if(answer==='offline')throw Error(UNREACHABLE);
 if(!answer.ok)throw Error(answer.body.error);
 r.unsaved=[];await read(r,user,token);
}
/** Writes one color, then reads again. Any failure shows the sheet's value, is remembered as unsaved until that cell is
 *  saved or the page reloads, and is never retried. */
export async function setColor(edit:ColorEdit):Promise<void>{
 const {r,user,token}=session(),view=state.view;
 if(state.phase!=='ready'||state.offline||!view)throw new ActionError(NOT_SAVED+' Reconnect and try again.','offline');
 const body={...edit,...(edit.field==='actionStatusDay'?{openDay:view.openDay}:{})};
 const answer=await sending(r,()=>api(user,'/api/tracker/status',body));
 if(!live(r,user,token))throw new ActionError(SESSION_CHANGED);
 const same=(u:Unsaved)=>u.itemId===edit.itemId&&u.field===edit.field;
 r.unsaved=r.unsaved.filter(u=>!same(u));
 if(answer==='offline'||!answer.ok)r.unsaved.push({itemId:edit.itemId,field:edit.field});
 await read(r,user,token);
 if(answer==='offline')throw new ActionError(NOT_SAVED,'offline');
 if(!answer.ok)throw new ActionError(answer.body.error||NOT_SAVED,answer.body.code);
}
/** A tap on a mark: asks for the next color (GUI page 02). Blue and unknown values send nothing and answer false. */
export async function stepColor(itemId:string,field:ColorField,shown:CellColor):Promise<boolean>{
 const color=nextColor(shown);
 if(color===null||shown==='unknown')return false;
 await setColor({itemId,field,expected:shown,color});
 return true;
}
/** The one cycle action (UI model page 10). It sends the event with the day, phase and revision the page shows, then
 *  reads again, so a new phase shows only once the tracker holds it. A 409 `changed` shows the stored phase with
 *  CHANGED_ELSEWHERE. Every failure ends in a read, is thrown as an ActionError, and is never retried. */
export async function moveDay(move:CycleMove):Promise<void>{
 const {r,user,token}=session(),view=state.view;
 if(state.phase!=='ready'||state.offline||!view)throw new ActionError('This needs a connection.','offline');
 const shown={openDay:view.openDay,phase:view.cycle.phase,revision:view.cycle.revision};
 const answer=await sending(r,()=>api(user,'/api/tracker/cycle',{...move,shown}));
 if(!live(r,user,token))throw new ActionError(SESSION_CHANGED);
 if(answer!=='offline'&&answer.ok){r.unsaved=[];await read(r,user,token);return}
 const code=answer==='offline'?'offline':String(answer.body.code);
 const message=answer==='offline'?UNREACHABLE:code==='changed'?CHANGED_ELSEWHERE:answer.body.error||NOT_SAVED;
 await read(r,user,token,code==='changed'?CHANGED_ELSEWHERE:undefined);
 throw new ActionError(message,code);
}export async function logout(){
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
