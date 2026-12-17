import {useEffect,useId,useRef,useState} from 'react';
import type {ChangeField} from '../../data/queue';
import {useCycle} from './DailyCycle';
import {findRow,rowName} from './Plan';

const FIELD_WORD:Record<ChangeField,string>={day:'today',status:'status',reflection:'reflection',outcome:'choice'};
const time=(ms:number)=>new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(ms));
const many=(n:number)=>n===1?'1 change':n+' changes';
/** Seconds left until a retry or the 429 wait ends, counting down once a second. */
function useCountdown(until:number|null){
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{if(until===null)return;const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[until]);
 return until===null?null:Math.max(0,Math.ceil((until-now)/1000));
}
/** The sync chip (GUI page 24), in the header of every screen: where the changes are. Tapped, it lists them and offers
 *  Sync now. It always shows; with changes the tracker doesn't have, it shows their count. */
export default function SyncChip(){
 const {sync,queued,offline,view,actions}=useCycle(),[open,setOpen]=useState(false),panelId=useId(),[signIn,setSignIn]=useState('');
 const n=queued.length,unseen=sync?.notSaved.filter(x=>!x.seen).length??0;
 const seconds=useCountdown(sync?.state==='waiting'?sync.retryAt:null);
 const {mode}=useCycle(),local=mode==='local';
 const state=sync?.state??(offline?'offline':n?'waiting':'saved');
 let text:string,name:string,dot:string;
 if(state==='syncing'){text='Syncing '+n+'…';name='saving '+many(n);dot='amber'}
 else if(state==='paused'){text='Paused · '+n;name='paused, '+many(n)+' kept on this device';dot='red'}
 else if(state==='offline'){text=n?'Offline · '+n:'Offline';name='offline, '+many(n)+' kept on this device';dot='grey'}
 else if(state==='waiting'&&seconds!==null){text=n+' · retry in '+seconds+' s';name=many(n)+' waiting, retrying in '+seconds+' seconds';dot='amber'}
 else if(n){text=n+' waiting';name=many(n)+' waiting';dot='amber'}
 else{text='Saved';name='everything is saved';dot='green'}
 // A refusal not yet seen comes first, and the waiting count stays beside it (10's R1, L3).
 if(unseen){text=unseen+' not saved'+(text==='Saved'?'':' · '+text);name=many(unseen)+' not saved'+(n||state!=='saved'?', '+name:'');dot='red'}
 name=(state==='paused'&&!unseen?'Sync is ':'Sync: ')+name+'. Show details';
 // Local mode has no queue: a change shows as saved once the browser has written it (GUI page 27).
 if(local){text='Saved in this browser';name='Saved in this browser. Show details';dot='grey'}
 // A polite live region reads a change of state, at most once every 10 s.
 const [spoken,setSpoken]=useState(''),lastSpoken=useRef(0);
 useEffect(()=>{const now=Date.now();if(now-lastSpoken.current>=10_000){lastSpoken.current=now;setSpoken(text)}},[state,unseen]);
 const describe=(itemId:string,field:ChangeField)=>{const row=findRow(view,itemId);return (row?row.itemId+' '+rowName(row):itemId)+' '+FIELD_WORD[field]};
 function toggle(){if(!open&&unseen)actions.acknowledgeNotSaved();setOpen(!open)}
 const last=sync?.lastSavedAt?' Last saved '+time(sync.lastSavedAt)+'.':'';
 const refused=sync?.notSaved??[];
 return <div className="sync-wrap">
  <button type="button" className={'sync-chip '+dot} data-state={state} aria-label={name} aria-expanded={open} aria-controls={panelId}
   data-control={open?undefined:'frame.sync'} data-label="Sync" onClick={toggle}><span className="sync-dot" aria-hidden="true"/>{text}</button>
  <span className="sr-only" aria-live="polite">{spoken}</span>
  {open&&<div className="sync-panel" id={panelId} role="dialog" aria-label="Sync"
   onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}>
   {local&&<p>Your tracker is saved in this browser. Connect Google Drive to save it there too.</p>}
   <p hidden={local}>{n?many(n)+' waiting: '+queued.map(q=>describe(q.itemId,q.field)).join(', ')+'.'+last:
    'Everything is in your tracker.'+last}</p>
   {refused.length>0&&<p>{many(refused.length)} didn't apply: {refused.map(x=>describe(x.itemId,x.field)).join(', ')}.
    Your tracker had changed, so its color is shown and the row says "Not saved".</p>}
   {sync?.state==='paused'&&<p>Sync is paused. Your changes are kept on this device.{sync.pause?.reason!=='sign-in'&&sync.pause?.message?' '+sync.pause.message:''}</p>}
   {sync?.state==='paused'&&sync.pause?.reason==='sign-in'&&<button type="button" className="sync-now"
    onClick={()=>{setSignIn('');actions.signInAgain().catch(()=>setSignIn('Sign-in did not finish. Try again.'))}}>Sign in again</button>}
   {signIn&&<p role="alert">{signIn}</p>}
   <button type="button" className="sync-now" data-control="frame.sync-now" onClick={()=>actions.syncNow()}>Sync now</button>
   <button type="button" className="plain-button" data-control="frame.sync-close" data-label="Close sync" onClick={()=>setOpen(false)}>Close</button>
  </div>}
 </div>;
}
/** The banners of GUI page 02: offline on a trusted device, offline on any other, and sync paused. */
export function SyncBanners(){
 const {offline,trusted,sync,actions}=useCycle();
 return <>
  {offline&&(trusted?<p className="notice offline-banner" role="status">You're offline. Your changes are kept on this device and go to your tracker when you're back. A dot marks each one.</p>:
   <p className="notice" role="status">LifeBuckets cannot reach the server. Check your connection and try again.</p>)}
  {sync?.state==='paused'&&<div className="notice paused-banner" role="alert">Sync is paused. Your changes are kept on this device.
   <button type="button" className="plain-button" data-control="frame.sync-now" onClick={()=>actions.syncNow()}>Sync now</button></div>}
 </>;
}
