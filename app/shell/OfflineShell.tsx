import {useEffect,useState} from 'react';
const UPDATE_EVERY=10*60_000;
/** Asks a worker for its release version over a MessageChannel; '' if it does not answer within 3 seconds. */
function versionOf(worker:ServiceWorker|null):Promise<string>{
 return new Promise(resolve=>{
  if(!worker){resolve('');return}
  const channel=new MessageChannel(),timer=setTimeout(()=>resolve(''),3000);
  channel.port1.onmessage=event=>{clearTimeout(timer);resolve(typeof event.data?.version==='string'?event.data.version:'')};
  worker.postMessage({type:'version'},[channel.port2]);
 });
}
/** Registers the offline shell and offers a reload when a new release takes over this tab (page 27, fix 5).
 *  It never reloads by itself and never asks to close tabs. */
export default function OfflineShell(){
 const [message,setMessage]=useState(''),[update,setUpdate]=useState(false);
 useEffect(()=>{
  if(!('serviceWorker' in navigator)){setMessage('Offline app reopening is unavailable in this browser.');return}
  const sw=navigator.serviceWorker;
  const own=document.querySelector('meta[name="lifebuckets-shell"]')?.getAttribute('content')||'';
  let alive=true,controlled=!!sw.controller,registration:ServiceWorkerRegistration|undefined,checked=Date.now();
  async function changed(){
   // The first install in a fresh tab is not an update; only a tab that already had a worker compares versions.
   const had=controlled;controlled=true;
   if(!had)return;
   const version=await versionOf(sw.controller);
   if(alive&&version&&version!==own)setUpdate(true);
  }
  function check(){
   if(!registration||document.visibilityState!=='visible'||Date.now()-checked<UPDATE_EVERY)return;
   checked=Date.now();registration.update().catch(()=>{});
  }
  sw.addEventListener('controllerchange',changed);
  document.addEventListener('visibilitychange',check);
  const timer=setInterval(check,60_000);
  sw.register('/sw.js').then(reg=>{registration=reg;checked=Date.now()})
   .catch(()=>{if(alive)setMessage('The app shell could not be saved. Offline reopening may be unavailable.')});
  return()=>{alive=false;sw.removeEventListener('controllerchange',changed);document.removeEventListener('visibilitychange',check);clearInterval(timer)};
 },[]);
 return <>
  {update&&<p className="connection-note update-note" role="status">A new version of LifeBuckets is ready. <button type="button" className="plain-button" onClick={()=>location.reload()}>Reload</button></p>}
  {message&&<p className="connection-note" role="status">{message}</p>}
 </>;
}
