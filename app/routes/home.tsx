import {useEffect,useState,useSyncExternalStore} from 'react';
import '../features/assistant/assistant.css';
import OfflineShell from '../shell/OfflineShell';
import {LinkTracker,loadedAt} from '../features/life-map/LifeMap';
import DailyCycle from '../features/daily-cycle/DailyCycle';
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
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError('');
  const values=new FormData(event.currentTarget);
  try{await client.login(String(values.get('email')),String(values.get('password')),values.get('trusted')==='on')}
  catch(e){setError(e instanceof Error&&e.message.startsWith('Persistence')?e.message:(client.hosted?'Sign-in failed. Please check your account and try again.':'Sign-in failed. Check your details and the local services, then try again.'))}
  finally{setBusy(false)}
 }
 const signedIn=!!state.uid&&['ready','link','error'].includes(state.phase);
 return <main className="app-frame">
  {state.phase==='signed-out'?<section className="signin">
   <span className="eyebrow">A little space for your whole life</span><h1>LifeBuckets</h1>
   <p>Sign in to revisit your map, at your own pace.</p>
   <form onSubmit={submit}>{client.signInMethod==='email'&&<><label>Email<input required name="email" type="email" autoComplete="username"/></label>
   <label>Password<input required name="password" type="password" autoComplete="current-password"/></label></>}
   <label className="trust"><input type="checkbox" name="trusted"/>Remember data on this trusted device</label>
   <button className="primary" disabled={busy}>{busy?'Signing in…':client.signInMethod==='google'?'Sign in with Google':'Sign in'}</button></form>
   {!client.hosted&&<p className="fine">Local review · synthetic accounts only</p>}
  </section>:state.phase==='ready'&&state.view?<DailyCycle key={state.uid} view={state.view} offline={state.offline} online={online}
    notice={state.notice} pending={state.pending} unsaved={state.unsaved} queued={state.queued} sync={state.sync}
    reflections={state.reflections} trusted={state.trusted} assistant={assistant} shareWith={shareWith} initial={state.initial}
    onSignOut={()=>void signOut()} onLink={client.linkTracker} actions={client}/>:
  state.phase==='link'?<section className="state-panel"><h1>LifeBuckets</h1>
   <LinkTracker key={state.code} shareWith={state.shareWith} message={state.message} onLink={client.linkTracker}/>
   <button className="plain-button" onClick={()=>void signOut()}>Sign out and clear this device</button></section>:
  <section className="state-panel"><h1>LifeBuckets</h1><p role="status">{state.message||(state.phase==='loading'?'Loading your life map…':'Unable to load your map.')}</p>
   {state.phase==='error'&&state.uid&&<div className="account-panel"><button className="plain-button" onClick={()=>void retry()}>Try again</button>
    {state.code!=='offline'&&<button className="plain-button" onClick={()=>setRelink(true)}>Link a different tracker</button>}</div>}
   {relink&&<LinkTracker shareWith={state.shareWith||shareWith} onLink={client.linkTracker} onCancel={()=>setRelink(false)}/>}
   {state.phase==='error'&&<button className="plain-button" onClick={()=>void signOut()}>Sign out and retry</button>}
   {state.phase==='cleanup'&&<button className="plain-button" onClick={()=>void signOut()}>Retry device cleanup</button>}</section>}
  {unsent>0&&<div className="notice unsent" role="alertdialog" aria-label="Changes not saved">
   <p>{unsent===1?"1 change hasn't reached your tracker. Sign out and lose it?":unsent+" changes haven't reached your tracker. Sign out and lose them?"}</p>
   <button className="primary" onClick={()=>setUnsent(0)}>Stay signed in</button>
   <button className="plain-button" onClick={()=>void signOut(true)}>Sign out and lose {unsent===1?'it':'them'}</button></div>}
  <OfflineShell/>
  {error&&<p className="notice error" role="alert">{error}</p>}
  {signedIn&&state.phase==='ready'&&<footer className="connection-note" aria-live="polite">
    <span>{state.offline?'Offline · loaded '+loadedAt(state.offline):'Tracker loaded '+(state.view?loadedAt(state.view.readAt):'')}</span>
    <span>{state.trusted?'Remembered on this trusted device':'Session only · nothing kept on this device'}</span>
    <span>Colors and the open day are saved in your tracker spreadsheet</span>
  </footer>}
 </main>;
}
export default function Home(){
 const [client,setClient]=useState<Client|null>(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;import('../data/client').then(async c=>{await c.boot();if(active)setClient(c)}).catch(()=>setError('Unable to initialize the application. Reload to retry.'));return()=>{active=false}},[]);
 return client?<Connected client={client}/>:<main className="app-frame"><p role="status">{error||'Opening LifeBuckets…'}</p></main>;
}
