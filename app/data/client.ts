import {initializeApp,deleteApp,type FirebaseApp} from 'firebase/app';
import {initializeAuth,inMemoryPersistence,browserLocalPersistence,connectAuthEmulator,signInWithEmailAndPassword,signInWithPopup,GoogleAuthProvider,browserPopupRedirectResolver,onAuthStateChanged,signOut,type Auth,type User} from 'firebase/auth';
import {getFirestore,clearIndexedDbPersistence,terminate} from 'firebase/firestore';
import {makeMapView,parseTracker,localDay,initialOf,type MapView,type ColorEdit} from './model';
import {config} from './config';
import {clearLocalColors} from './local-colors';
import {saveTracker,loadTracker,clearTrackers} from './tracker-cache';
export const hosted=config.hosted;
export const signInMethod=config.signIn;

/** link: the server says there is no usable link yet; offline: the time of the saved copy being shown, read-only.
 *  initial: the avatar's letter only, never the name or email. assistant: the server's yes or no, from its latest answer. */
export interface State {
 phase:'signed-out'|'loading'|'link'|'ready'|'error'|'cleanup';
 view?:MapView;uid?:string;message?:string;code?:string;shareWith?:string;notice?:string;offline?:string;trusted:boolean;
 initial?:string;assistant?:boolean;
}
const TRUST='lifebuckets.trusted',CLEANUP='lifebuckets.cleanup',EPOCH='lifebuckets.epoch';
const UNREACHABLE='LifeBuckets cannot reach the server. Check your connection and try again.';
const NOT_SAVED='Your change was not saved.';
const LINK_CODES=['not_linked','link_ended','tab_missing'];
let state:State={phase:'signed-out',trusted:false};
const listeners=new Set<()=>void>();
export const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
export const snapshot=()=>state;
function emit(next:State){state=next;listeners.forEach(fn=>fn())}
interface Runtime {app:FirebaseApp;auth:Auth;stops:(()=>void)[];trusted:boolean;epoch:string|null;opened:boolean;reads:number}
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
/** Reads the tracker and shows it. Only the newest read of the current session may change the page. */
async function read(r:Runtime,user:User,token:number,notice?:string):Promise<void>{
 const sequence=++r.reads;
 const current=()=>live(r,user,token)&&r.reads===sequence;
 const answer=await api(user,'/api/tracker');
 if(!current())return;
 const base={uid:user.uid,trusted:r.trusted,initial:initialFor(user)};
 if(answer==='offline'){
  // Only an unreachable server falls back to the saved copy; a server answer never does. The copy holds no assistant flag.
  const saved=r.trusted?loadTracker(localStorage,user.uid):null;
  if(saved){try{emit({...base,phase:'ready',view:makeMapView(saved.data),offline:saved.savedAt});return}catch{}}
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
  if(data.openDay===null&&!r.opened){
   r.opened=true;
   const opened=await api(user,'/api/tracker/day/open',{date:localDay()});
   if(!current())return;
   return read(r,user,token,opened!=='offline'&&!opened.ok?opened.body.error:undefined);
  }
 }catch{emit({...base,phase:'error',code:'invalid_answer',message:'Something went wrong. Reload and try again.'});return}
 r.opened=true;
 emit({...base,phase:'ready',view,notice,assistant:answer.body.assistant===true});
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
 const r:Runtime={app,auth,stops:[],trusted,epoch:localStorage.getItem(EPOCH),opened:false,reads:0};
 runtime=r;
 await auth.authStateReady();
 if(blocked()){await dispose();return}
 r.stops.push(onAuthStateChanged(auth,user=>{
  if(runtime!==r)return;
  // Keep the auth listener, replace only this account's listeners.
  r.stops.splice(1).forEach(fn=>fn());const token=++generation;r.opened=false;
  if(!user){emit({phase:'signed-out',trusted:r.trusted});return}
  if(blocked()||r.epoch!==localStorage.getItem(EPOCH)){void dispose();return}
  emit({phase:'loading',uid:user.uid,trusted:r.trusted,initial:initialFor(user)});
  void read(r,user,token);
  const online=()=>{if(live(r,user,token))void read(r,user,token)};
  window.addEventListener('online',online);
  r.stops.push(()=>window.removeEventListener('online',online));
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
/** Reads the tracker again, for Try again. */
export async function reload():Promise<void>{const {r,user,token}=session();await read(r,user,token)}
/** Links the pasted spreadsheet, then reads it. A refusal keeps the earlier link and is thrown as the server's message. */
export async function linkTracker(link:string):Promise<void>{
 const {r,user,token}=session();
 const answer=await api(user,'/api/tracker/link',{link:link.trim()});
 if(!live(r,user,token))throw Error('Your session changed. Sign in again.');
 if(answer==='offline')throw Error(UNREACHABLE);
 if(!answer.ok)throw Error(answer.body.error);
 r.opened=false;await read(r,user,token);
}
/** Writes one color, then reads again. Any failure shows the sheet's value and is never retried. */
export async function setColor(edit:ColorEdit):Promise<void>{
 const {r,user,token}=session(),view=state.view;
 if(state.phase!=='ready'||state.offline||!view)throw Error(NOT_SAVED+' Reconnect and try again.');
 const body={...edit,...(edit.field==='actionStatusDay'?{openDay:view.openDay}:{})};
 const answer=await api(user,'/api/tracker/status',body);
 if(!live(r,user,token))throw Error('Your session changed. Sign in again.');
 await read(r,user,token);
 if(answer==='offline')throw Error(NOT_SAVED);
 if(!answer.ok)throw Error(answer.body.error||NOT_SAVED);
}
/** Ends the open day the map shows; the server blanks the Day column first. */
export async function closeDay():Promise<void>{
 const {r,user,token}=session(),day=state.view?.openDay;
 if(state.phase!=='ready'||state.offline||!day)throw Error('Close day needs a connection and an open day.');
 const answer=await api(user,'/api/tracker/day/close',{openDay:day});
 if(!live(r,user,token))throw Error('Your session changed. Sign in again.');
 const failure=answer==='offline'?UNREACHABLE:answer.ok?undefined:answer.body.error;
 await read(r,user,token,failure);
 if(failure)throw Error(failure);
}
export async function logout(){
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
