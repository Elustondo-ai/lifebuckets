import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import '../features/assistant/assistant.css';
import OfflineShell from '../shell/OfflineShell';
import {LinkTracker,loadedAt} from '../features/life-map/LifeMap';
import DailyCycle from '../features/daily-cycle/DailyCycle';
import {RegisterChoice,NoAccount,ALREADY_REGISTERED,REGISTRATION_TEXT} from '../features/account/Register';
import {LocalMissing,LocalUnreadable} from '../features/account/LocalNotice';
import {DriveApprovalScreen} from '../features/account/DriveApproval';
import CloseAccount,{AccountClosed,type ClosedAccount} from '../features/account/CloseAccount';
import {UnsavedChanges,type State} from '../data/client';
type Client=typeof import('../data/client');
const initial:State={phase:'loading',trusted:false};
/** navigator.onLine, kept current by the online and offline events. */
function useOnline(){
 const [online,setOnline]=useState(()=>typeof navigator==='undefined'||navigator.onLine);
 useEffect(()=>{
  const update=()=>setOnline(navigator.onLine);update();
  window.addEventListener('online',update);window.addEventListener('offline',update);
  return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update)};
 },[]);
 return online;
}
function Connected({client}:{client:Client}) {
 const state=useSyncExternalStore(client.subscribe,client.snapshot,()=>initial);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false),[relink,setRelink]=useState(false);
 const [shareWith,setShareWith]=useState<string|undefined>();
 const online=useOnline(),[unsent,setUnsent]=useState(0);
 const form=useRef<HTMLFormElement>(null),[choosing,setChoosing]=useState<null|'register'|'login'>(null);
 const [closed,setClosed]=useState<ClosedAccount|null>(null),[moving,setMoving]=useState(false),[signedOutNote,setSignedOutNote]=useState('');
 // The consent callback's outcome, when Google's approval ran in this window: read once and cleared from the address.
 const [driveOutcome]=useState(()=>client.consumeDriveOutcome());
 // Page 27, fix 4: only the server's yes, on the live map, while the browser is online. In v2.1 it is the round
 // microphone in the action bar, and the full page moves into the menu (GUI pages 02 and 12).
 const assistant=state.phase==='ready'&&state.assistant===true&&!state.offline&&online;
 useEffect(()=>{if(state.shareWith)setShareWith(state.shareWith)},[state.shareWith]);
 useEffect(()=>{if(state.phase!=='error')setRelink(false)},[state.phase]);
 /** Signing out sends waiting changes first; if some cannot go, it asks before discarding them (GUI page 24). */
 async function signOut(discard=false){
  setError('');setUnsent(0);
  try{await client.logout({discard})}
  catch(e){if(e instanceof UnsavedChanges)setUnsent(e.count);else setError('Device cleanup could not finish. Close other LifeBuckets tabs, then retry.')}
 }
 async function retry(){setError('');try{await client.reload()}catch(e){setError(e instanceof Error?e.message:'Try again.')}}
 /** Register or Log in (GUI page 26): both sign in with Google first; only Register creates an account. */
 async function choose(intent:'register'|'login'){
  const values=new FormData(form.current??undefined),email=String(values.get('email')??''),password=String(values.get('password')??'');
  if(client.signInMethod==='email'&&(!email||!password)){setError('Enter your email and password.');return}
  setChoosing(intent);setError('');
  try{await client.login(email,password,values.get('trusted')==='on',intent)}
  catch(e){setError(e instanceof Error&&e.message.startsWith('Persistence')?e.message:REGISTRATION_TEXT.sign_in_failed)}
  finally{setChoosing(null)}
 }
 /** Reconnect from a device that keeps nothing. An account connected the old way can't: it says so and offers to close. */
 async function reconnect(){
  setError('');setMoving(false);
  try{await client.connectDrive('reconnect')}
  catch(e){setError(e instanceof Error?e.message:'Try again.');setMoving((e as {code?:string}).code==='move_needed')}
 }
 async function registerHere(){setChoosing('register');setError('');try{await client.registerAccount()}catch(e){setError(e instanceof Error?e.message:'Try again.')}finally{setChoosing(null)}}
 async function leave(){
  const local=state.mode==='local';await signOut();
  if(local)setError('');setSignedOutNote(local?'Signed out. Your buckets stay in this browser; log in here to continue.':'');
 }
 const signedIn=!!state.uid&&['ready','link','error'].includes(state.phase);
 const account=state.uid?client.accountName():'';
 if(closed)return <main className="app-frame"><AccountClosed closed={closed} serviceAccount={shareWith}/></main>;
 return <main className="app-frame">
  {state.phase==='signed-out'?<RegisterChoice onChoose={i=>void choose(i)} busy={choosing} offline={!online} message={state.message||signedOutNote||undefined}>
   <form ref={form} className="signin-fields" onSubmit={e=>{e.preventDefault();void choose('login')}}>
    {client.signInMethod==='email'&&<><label>Email<input name="email" type="email" autoComplete="username"/></label>
    <label>Password<input name="password" type="password" autoComplete="current-password"/></label></>}
    <label className="trust"><input type="checkbox" name="trusted"/>Remember data on this trusted device</label>
    {!client.hosted&&<p className="fine">Local review · synthetic accounts only</p>}
   </form>
  </RegisterChoice>:
  state.phase==='registration'?<NoAccount account={account} formerLink={state.registration?.formerLink===true} busy={choosing==='register'}
   message={state.message} onRegister={()=>void registerHere()} onOther={()=>void signOut()} onCancel={()=>void signOut()}/>:
  state.phase==='local-missing'?<LocalMissing onSignOut={()=>void signOut()}/>:
  state.phase==='drive-approval'&&state.driveApproval?<DriveApprovalScreen reason={state.driveApproval}
   onReconnect={()=>void reconnect()} onSignOut={()=>void signOut()}/>:
  state.phase==='error'&&state.code==='storage'?<LocalUnreadable onSignOut={()=>void signOut()}/>:
  state.phase==='ready'&&state.view?<DailyCycle key={state.uid} view={state.view} offline={state.offline} online={online}
    notice={state.notice??(state.already?ALREADY_REGISTERED:undefined)} pending={state.pending} unsaved={state.unsaved} queued={state.queued} sync={state.sync}
    reflections={state.reflections} trusted={state.trusted} assistant={assistant} shareWith={shareWith} initial={state.initial}
    onSignOut={()=>void leave()} onLink={client.linkTracker} actions={client}
    mode={state.mode} registration={state.registration} driveApproval={state.driveApproval} upload={state.upload} closedCopy={state.closedCopy}
    localClosed={state.localClosed} connecting={state.connecting} storageFull={state.storageFull} accountName={account}
    account={client} onAccountClosed={setClosed} driveOutcome={driveOutcome}/>:
  state.phase==='link'?<section className="state-panel"><h1>LifeBuckets</h1>
   <LinkTracker key={state.code} shareWith={state.shareWith} message={state.message} onLink={client.linkTracker}/>
   <button className="plain-button" onClick={()=>void signOut()}>Sign out</button></section>:
  <section className="state-panel"><h1>LifeBuckets</h1><p role="status">{state.code==='tracker_too_new'?REGISTRATION_TEXT.tracker_too_new:
    state.message||(state.phase==='loading'?'Loading your life map…':'Unable to load your map.')}</p>
   {state.code==='tracker_too_new'&&<button className="plain-button" onClick={()=>location.reload()}>Reload</button>}
   {state.phase==='error'&&state.uid&&state.code!=='tracker_too_new'&&<div className="account-panel"><button className="plain-button" onClick={()=>void retry()}>Try again</button>
    {state.code!=='offline'&&state.mode!=='local'&&<button className="plain-button" onClick={()=>setRelink(true)}>Link a different tracker</button>}</div>}
   {relink&&<LinkTracker shareWith={state.shareWith||shareWith} onLink={client.linkTracker} onCancel={()=>setRelink(false)}/>}
   {state.phase==='error'&&<button className="plain-button" onClick={()=>void signOut()}>Sign out and retry</button>}
   {state.phase==='cleanup'&&<button className="plain-button" onClick={()=>void signOut()}>Retry device cleanup</button>}</section>}
  {unsent>0&&<div className="notice unsent" role="alertdialog" aria-label="Changes not saved">
   <p>{unsent===1?"1 change hasn't reached your tracker. Sign out and lose it?":unsent+" changes haven't reached your tracker. Sign out and lose them?"}</p>
   <button className="primary" onClick={()=>setUnsent(0)}>Stay signed in</button>
   <button className="plain-button" onClick={()=>void signOut(true)}>Sign out and lose {unsent===1?'it':'them'}</button></div>}
  <OfflineShell/>
  {moving&&state.phase==='drive-approval'&&<CloseAccount account={account} local={false} waiting={state.queued?.length??0} actions={client}
   onSyncNow={()=>{}} onCancel={()=>setMoving(false)} onClosed={c=>{setMoving(false);setClosed(c)}}/>}
  {error&&<p className="notice error" role="alert">{error}</p>}
  {signedIn&&state.phase==='ready'&&<footer className="connection-note" aria-live="polite">
    <span>{state.offline?'Offline · loaded '+loadedAt(state.offline):'Tracker loaded '+(state.view?loadedAt(state.view.readAt):'')}</span>
    <span>{state.mode==='local'?'Saved only in this browser':state.trusted?'Remembered on this trusted device':'Session only · the tracker stays in your Google Drive'}</span>
  </footer>}
 </main>;
}
export default function Home(){
 const [client,setClient]=useState<Client|null>(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;import('../data/client').then(async c=>{await c.boot();if(active)setClient(c)}).catch(()=>setError('Unable to initialize the application. Reload to retry.'));return()=>{active=false}},[]);
 return client?<Connected client={client}/>:<main className="app-frame"><p role="status">{error||'Opening LifeBuckets…'}</p></main>;
}
