import {useState} from 'react';
import Confirm from './Confirm';
import {saveFile} from './LocalNotice';
import './account.css';

/** What Close account needs from the client. */
export interface CloseActions {
 closeAccountStart:()=>Promise<{challenge:string;expiresIn:number}>;
 closeAccountConfirm:(challenge:string,text:string)=>Promise<{revoked:boolean;hadGrant:boolean;sharedTracker:boolean;deleteFailed:boolean}>;
 localDownload:()=>Promise<{name:string;bytes:Uint8Array}|null>;signInAgain:()=>Promise<void>;
}
export interface ClosedAccount {local:boolean;sharedTracker:boolean;deleteFailed:boolean;trackerName?:string}
/** Close account (GUI page 30): two deliberate confirmations, the second with a typed CLOSE, then the server revokes
 *  Google access and ends the membership. It changes nothing in Drive and never closes the day. */
export default function CloseAccount({account,local,trackerName,folder,savedDays=0,waiting=0,actions,onSyncNow,onCancel,onClosed}:{
 account:string;local:boolean;trackerName?:string;folder?:string;savedDays?:number;waiting?:number;actions:CloseActions;
 onSyncNow:()=>void;onCancel:()=>void;onClosed:(closed:ClosedAccount)=>void;
}){
 const [step,setStep]=useState<'first'|'second'>('first'),[challenge,setChallenge]=useState(''),[text,setText]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[needsSignIn,setNeedsSignIn]=useState(false);
 const matches=text.trim().toUpperCase()==='CLOSE';
 async function start(){
  setBusy(true);setError('');setNeedsSignIn(false);
  try{setChallenge((await actions.closeAccountStart()).challenge);setStep('second')}
  catch(e){const code=(e as {code?:string}).code;
   if(code==='recent_sign_in_needed'){setNeedsSignIn(true);setError('For your safety, sign in to Google again to close your account.')}
   else setError(e instanceof Error?e.message:'Your account wasn’t closed. Nothing changed. Try again.')}
  finally{setBusy(false)}
 }
 async function confirm(){
  if(!matches)return;
  setBusy(true);setError('');
  try{const r=await actions.closeAccountConfirm(challenge,text.trim().toUpperCase());onClosed({local,sharedTracker:r.sharedTracker,deleteFailed:r.deleteFailed,trackerName})}
  catch(e){const code=(e as {code?:string}).code;
   if(code==='challenge_expired'||code==='challenge_invalid'){setStep('first');setText('');
    setError(code==='challenge_expired'?'This took too long, so your account wasn’t closed. Start again.':'Your account wasn’t closed. Start again.')}
   else if(code==='revoke_failed')setError('LifeBuckets couldn’t remove its Google access, so your account is still open. Try again.');
   else if(code==='confirmation_invalid')setError('Type CLOSE to close your account.');
   else setError('Your account wasn’t closed. Nothing changed. Try again.')}
  finally{setBusy(false)}
 }
 async function download(){const file=await actions.localDownload();if(file)saveFile(file.name,file.bytes)}
 if(step==='second')return <Confirm title="Close your LifeBuckets account?" danger busy={busy} onCancel={onCancel}
  confirm={{label:'Close account',busyLabel:'Closing your account…',onClick:()=>void confirm(),disabled:!matches}}>
  <label className="close-field">Type CLOSE to close your account.
   <input type="text" aria-label="Type CLOSE" autoCapitalize="characters" autoComplete="off" value={text} onChange={e=>setText(e.target.value)}/></label>
  {error&&<p className="account-error" role="alert">{error}</p>}
 </Confirm>;
 return <Confirm title="Close your LifeBuckets account?" busy={busy} onCancel={onCancel}
  confirm={{label:'Continue',onClick:()=>void start(),disabled:waiting>0}}>
  {account&&<p>Account: {account}</p>}
  <p>Your LifeBuckets registration, and LifeBuckets' access to your Google Drive, and to Calendar and Tasks once they're built. You'll be signed out, and other devices signed in to this account can't save changes any more.</p>
  {local?<p>Your buckets and {savedDays} saved day{savedDays===1?'':'s'} are only in this browser, and they will be deleted when your account closes. Download them first to keep a file.
   {' '}<button type="button" className="link-button" onClick={()=>void download()}>Download my data</button></p>:
   <p>Your tracker{trackerName?' "'+trackerName+'"':''}, your open day, the folder{folder?' "'+folder+'"':''} and every saved day stay in your Google Drive, unchanged. Their sharing stays as it is.</p>}
  <p>Your open day isn't closed.</p>
  {waiting>0&&<p>{waiting} change{waiting===1?' hasn’t':'s haven’t'} reached your tracker yet. Save them before closing. <button type="button" className="link-button" onClick={onSyncNow}>Sync now</button></p>}
  {error&&<p className="account-error" role="alert">{error}</p>}
  {needsSignIn&&<button type="button" className="plain-button" onClick={()=>void actions.signInAgain().then(()=>start(),()=>{})}>Sign in again</button>}
 </Confirm>;
}
/** After closing (GUI page 30): what stays, and how to stop sharing a tracker shared with LifeBuckets. */
export function AccountClosed({closed,serviceAccount}:{closed:ClosedAccount;serviceAccount?:string}){
 return <section className="state-panel" aria-label="Your account is closed">
  <h1>LifeBuckets</h1>
  <p><strong>Your account is closed.</strong></p>
  {closed.local?<p>{closed.deleteFailed?'Your account is closed, but this browser’s copy couldn’t be deleted. You can remove it in your browser’s settings for this site.':
   'Its data in this browser is deleted, and LifeBuckets no longer has access to your Google account.'}</p>:
   <p>Your files in Google Drive are untouched, and nothing was deleted or unshared. Closing your account doesn't change who your files are shared with. LifeBuckets no longer has access to your Google account; you can check this in your Google Account, under Security, then "Third-party apps with account access".</p>}
  {closed.sharedTracker&&<ol>
   <li>Open "{closed.trackerName??'your tracker'}" in Google Sheets.</li><li>Tap Share.</li>
   <li>Next to {serviceAccount??'the LifeBuckets address'}, choose Remove access, then Save.</li>
   <li>Remove anyone else you no longer want to share it with the same way.</li></ol>}
 </section>;
}
