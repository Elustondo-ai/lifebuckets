import {useState} from 'react';
import type {ConsentOutcome,ConsentPurpose,Folder,FolderTarget,SetupAnswer} from '../../data/drive';
import FolderBrowser from './FolderBrowser';
import {NOT_OPEN} from './DriveApproval';
import './account.css';

/** What Connect Google Drive needs from the client (client.ts in the app, stubs in tests). */
export interface DriveActions {
 connectDrive:(purpose:ConsentPurpose)=>Promise<ConsentOutcome>;continueConsentHere:(purpose:ConsentPurpose,link?:string)=>Promise<void>;
 driveFolders:(parent?:string)=>Promise<{parent:Folder|null;folders:Folder[]}>;connectFolder:(folder:FolderTarget,choice?:string)=>Promise<SetupAnswer>;
 /** SPRINT-013's shared folder (ConnectFolder.tsx): the link's check, the link kept across Google's page, and Continue. */
 checkFolder:(link:string)=>Promise<void>;takeFolderLink:()=>string;finishConnect:()=>Promise<void>;
}
type Stage='explain'|'approving'|'picking'|'connecting'|'choose'|'connected'|'failed';
/** Approval outcomes, as GUI page 28 words them. */
export const OUTCOME_TEXT:Partial<Record<ConsentOutcome|'popup_blocked',string>>={
 popup_blocked:'Your browser blocked Google’s window. Allow pop-ups for LifeBuckets, then try again.',
 not_invited:NOT_OPEN,denied:'Google Drive wasn’t connected. Nothing changed.',closed:'Google Drive wasn’t connected. Nothing changed.',
 scope_missing:'Google Drive wasn’t connected: the permission LifeBuckets needs wasn’t given. Nothing changed.',
 consent_needed:'Google asked for your approval again. Connect Google Drive once more.',
 state_invalid:'That approval expired. Nothing changed. Try again.',google_unavailable:'Google Drive could not be reached. Nothing changed. Try again.',
 scope_refused:'Google still has an older approval that covers your whole Drive, so nothing was connected. Remove LifeBuckets at myaccount.google.com/connections, then approve again.',
 membership_changed:'This account changed on another device, so this tab signed out.'};
const STEPS=['Creating the History folder in {folder}','Creating the LifeBuckets spreadsheet','Copying your tracker, today included','Checking the copy','Switching to Google Drive'];

/** Connect Google Drive (GUI page 28), or D3's folder step at Close day (page 29, `purpose: "folder"`): explain who can
 *  see what and what approving allows, run Google's approval, pick the root folder, then set up, asking first when the
 *  folder already holds a tracker. Nothing moves before the user agrees, and nothing in the browser is deleted. */
export default function ConnectDrive({purpose='connect',account,earlierDays=0,openDay=false,offline=false,startPicking=false,actions,onDone,onCancel}:{
 purpose?:'connect'|'folder';account:string;earlierDays?:number;openDay?:boolean;offline?:boolean;actions:DriveActions;
 /** Google's approval already came back through this window's address (`/?drive=connected`): pick the folder. */
 startPicking?:boolean;onDone:(answer:SetupAnswer)=>void;onCancel:()=>void;
}){
 const [stage,setStage]=useState<Stage>(startPicking?'picking':'explain'),[message,setMessage]=useState(''),[code,setCode]=useState<string>('');
 const [folder,setFolder]=useState<Folder|null>(null),[found,setFound]=useState<Folder[]>([]),[done,setDone]=useState<SetupAnswer|null>(null);
 async function approve(){
  setMessage('');setCode('');setStage('approving');
  try{
   const outcome=await actions.connectDrive(purpose);
   if(outcome==='connected'){setStage('picking');return}
   setCode(outcome);setMessage(outcome==='account_mismatch'?'You approved Google Drive as a different Google account. '+(account?'LifeBuckets is signed in as '+account+'; approve again with that account.':'Approve again with the account you signed in with.'):OUTCOME_TEXT[outcome]??OUTCOME_TEXT.denied!);
  }catch(e){const c=(e as {code?:string}).code??'';setCode(c);setMessage(OUTCOME_TEXT[c as 'popup_blocked']??(e instanceof Error?e.message:OUTCOME_TEXT.denied!))}
  setStage('explain');
 }
 async function setup(target:Folder,choice?:string){
  setFolder(target);setStage('connecting');setMessage('');
  try{
   const answer=await actions.connectFolder(target.id,choice);
   if(answer.kind==='choose'){setFound(answer.trackers);setStage('choose');return}
   setDone(answer);setStage('connected');
  }catch(e){
   const c=(e as {code?:string}).code??'';setCode(c);
   setMessage(c==='not_invited'?NOT_OPEN:c==='folder_invalid'?'LifeBuckets needs access to that folder to save your tracker.':
    c==='verify_failed'?'Google Drive didn’t create the spreadsheet. Nothing moved; your buckets are still in this browser.':
    e instanceof Error?e.message:'Your folder was not connected. Nothing changed. Try again.');
   setStage(c==='folder_invalid'?'picking':'failed');
  }
 }
 if(stage==='picking')return <FolderBrowser list={actions.driveFolders} onChoose={f=>void setup(f,purpose==='folder'?undefined:found.length?'new':undefined)} onCancel={onCancel}/>;
 if(stage==='connecting'||stage==='failed')return <section className="connect-drive" aria-label="Connecting to Google Drive">
  <h2>Save your tracker in Google Drive</h2>
  <ol className="progress-steps" aria-live="polite">{(purpose==='folder'?STEPS.slice(0,1):STEPS).map(s=><li key={s}>
   <span aria-hidden="true">{stage==='failed'?'✕':'◷'}</span> {s.replace('{folder}',folder?.name??'your folder')}</li>)}</ol>
  {stage==='connecting'&&<p role="status">Connecting…</p>}
  {message&&<p className="account-error" role="alert">{message}</p>}
  {stage==='failed'&&<div className="dialog-buttons">
   {code!=='not_invited'&&<button type="button" className="dark" onClick={()=>folder&&void setup(folder)}>Try again</button>}
   <button type="button" className="outline" onClick={onCancel}>{code==='not_invited'?'Back to my day':'Not now'}</button></div>}
 </section>;
 if(stage==='choose')return <section className="connect-drive" aria-label="A tracker is already in this folder">
  <h2>Save your tracker in Google Drive</h2>
  {found.map(t=><div key={t.id} className="found-tracker">
   <p>This folder already has a LifeBuckets tracker, "{t.name}".</p>
   <button type="button" className="dark wide" aria-label={'Use this tracker, '+t.name} onClick={()=>folder&&void setup(folder,t.id)}>Use this tracker</button>
   <p className="note">Your buckets in this browser stay here, unused.</p>
  </div>)}
  <button type="button" className="outline wide" onClick={()=>folder&&void setup(folder,'new')}>Create a new tracker from this browser</button>
  <button type="button" className="plain-button" onClick={onCancel}>Cancel</button>
 </section>;
 if(stage==='connected'&&done?.kind==='linked')return <section className="connect-drive" aria-label="Connected">
  <h2>{purpose==='folder'?'Saved days now go to your folder.':'Your tracker is in Google Drive.'}</h2>
  <a className="link-button" href={'https://docs.google.com/spreadsheets/d/'+encodeURIComponent(done.linked.trackerId)} target="_blank" rel="noopener">Open in Google Sheets ↗</a>
  <button type="button" className="dark wide" onClick={()=>onDone(done)}>Continue</button>
 </section>;
 if(purpose==='folder')return <section className="connect-drive" aria-label="Choose where saved days go">
  <h2>Choose where saved days go.</h2>
  <p>From now on, Close day saves a copy of your whole tracker in a History folder inside the folder you choose. Your tracker stays where it is, and your old History tabs stay as they are.</p>
  {message&&<p className="account-error" role="alert">{message}</p>}
  <div className="dialog-buttons">
   <button type="button" className="dark" aria-disabled={offline||stage==='approving'||undefined} onClick={()=>{if(!offline&&stage!=='approving')void approve()}}>Choose a folder</button>
   <button type="button" className="outline" onClick={onCancel}>Cancel</button></div>
 </section>;
 const blocked=code==='popup_blocked',barred=code==='not_invited';
 return <section className="connect-drive" aria-label="Save your tracker in Google Drive">
  <h2>Save your tracker in Google Drive</h2>
  <p>You choose one folder in your own Google Drive as LifeBuckets' folder. LifeBuckets creates a spreadsheet named LifeBuckets and a folder named History inside it, and works only inside that folder.</p>
  <p>Anyone who can see that folder can see your tracker and every saved day. If the folder is shared, they are shared too.</p>
  <p>Google will ask you to let LifeBuckets see, edit, create and delete all of your Google Drive files: that is Google's wording for the permission. LifeBuckets itself works only inside the folder you choose, including files you add there later, and leaves everything else alone.</p>
  <p className="note">Until Google finishes checking LifeBuckets, Google will warn that it hasn't verified the app. That's expected for now. If you're unsure, stop there: nothing changes until you approve.</p>
  <p>Your current buckets{openDay?', today’s open day':''}{earlierDays?' and the '+earlierDays+' earlier day'+(earlierDays===1?'':'s')+' saved in this browser':''} go to that folder.</p>
  {message&&<p className="account-error" role="alert">{message}</p>}
  {offline&&<p className="note">Connecting needs a connection.</p>}
  <div className="dialog-buttons">
   {barred?<button type="button" className="dark" onClick={onCancel}>Back to my day</button>:<>
    <button type="button" className="dark" aria-disabled={offline||stage==='approving'||undefined}
     onClick={()=>{if(!offline&&stage!=='approving')void approve()}}>{code==='account_mismatch'?'Try again':'Connect Google Drive'}</button>
    {blocked&&<button type="button" className="outline" onClick={()=>void actions.continueConsentHere(purpose)}>Continue in this window</button>}
    <button type="button" className="outline" onClick={onCancel}>Not now</button></>}
  </div>
 </section>;
}
