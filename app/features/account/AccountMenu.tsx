import {useId,useState} from 'react';
import Confirm from './Confirm';
import {NOT_OPEN} from './DriveApproval';
import './account.css';

/** The account menu (GUI page 32): three exits that look alike but do different things, each with its own line saying
 *  what it does. Close day is never here. */
export default function AccountMenu({account,mode,driveAllowed,folder,needsApproval,offline,waiting,trusted,onConnect,onReconnect,onDisconnect,onSignOut,onCloseAccount,onLink}:{
 account:string;mode:'local'|'linked';driveAllowed:boolean;folder?:string;needsApproval:boolean;offline:boolean;waiting:number;trusted:boolean;
 onConnect:()=>void;onReconnect:()=>void;onDisconnect:(leaveWaiting:boolean)=>Promise<void>;onSignOut:()=>void;onCloseAccount:()=>void;onLink?:()=>void;
}){
 const id=useId(),[ask,setAsk]=useState<null|'confirm'|'waiting'>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[note,setNote]=useState('');
 const item=(key:string,label:string,line:string,onClick:()=>void,extra:{danger?:boolean;disabled?:boolean}={})=>
  <li key={key}><button type="button" className={'menu-entry'+(extra.danger?' danger-text':'')} aria-describedby={id+key} aria-disabled={extra.disabled||undefined}
   onClick={()=>{if(!extra.disabled)onClick()}}>{label}</button><span className="menu-line" id={id+key}>{line}</span></li>;
 async function disconnect(leaveWaiting:boolean){
  setBusy(true);setError('');
  try{await onDisconnect(leaveWaiting);setAsk(null);setNote('Google is disconnected. Your files are still in Drive.')}
  catch(e){const code=(e as {code?:string}).code;
   if(code==='unsaved_changes')setAsk('waiting');
   else setError(code==='revoke_failed'?'LifeBuckets couldn’t remove its Google access, so nothing changed. Try again.':e instanceof Error?e.message:'Try again.')}
  finally{setBusy(false)}
 }
 return <div className="account-menu" id="account-panel">
  <p className="menu-who">{account||'Signed in with Google'}<span className="menu-line">{mode==='local'?'Saved only in this browser':'Saved in Google Drive'+(folder?' · '+folder:'')}</span></p>
  <ul>
   {mode==='local'&&item('connect','Connect Google Drive',driveAllowed?'Saves your tracker in a folder in your Google Drive.':NOT_OPEN,onConnect,{disabled:!driveAllowed||offline})}
   {mode==='linked'&&needsApproval&&item('reconnect','Reconnect Google','Lets LifeBuckets open and save your tracker again.',onReconnect,{disabled:offline})}
   {mode==='linked'&&!needsApproval&&item('disconnect','Disconnect Google','Ends LifeBuckets’ access to your Google Drive, and to Calendar and Tasks once they’re built. Your LifeBuckets account, your files in Drive and the work in this browser all stay.',()=>setAsk('confirm'),{disabled:offline})}
   {onLink&&item('link','Link a different tracker','Opens another spreadsheet you share with LifeBuckets.',onLink,{disabled:offline})}
   {item('signout','Sign out','Signs you out on this device. Nothing is revoked or deleted, so signing in again on any device needs no Google approval.',onSignOut)}
  </ul>
  <hr/>
  <ul>{item('close','Close account…','Ends your LifeBuckets account and removes its Google access. Your Drive files stay.',onCloseAccount,{danger:true,disabled:offline})}</ul>
  {offline&&<p className="note">Closing an account needs a connection.</p>}
  {note&&<p role="status">{note}</p>}
  {ask==='confirm'&&<Confirm title="Disconnect Google?" busy={busy} onCancel={()=>setAsk(null)} confirm={{label:'Disconnect',busyLabel:'Disconnecting…',onClick:()=>void disconnect(false)}}>
   <p>LifeBuckets will lose its access to your Google Drive, and to Calendar and Tasks once they're built. Your LifeBuckets account stays, and so do your tracker and saved days in Drive and the work in this browser. Until you reconnect, LifeBuckets can't open or save your tracker.</p>
   {error&&<p className="account-error" role="alert">{error}</p>}
  </Confirm>}
  {ask==='waiting'&&<Confirm title="Disconnect Google?" busy={busy} onCancel={()=>setAsk(null)} confirm={{label:'Disconnect anyway',onClick:()=>void disconnect(true)}}>
   <p>{waiting===1?'1 change hasn’t':waiting+' changes haven’t'} reached your tracker and can't be sent now. On this device they wait and go after you reconnect.{trusted?'':' They’re lost if you close this tab.'}</p>
   {error&&<p className="account-error" role="alert">{error}</p>}
  </Confirm>}
 </div>;
}
