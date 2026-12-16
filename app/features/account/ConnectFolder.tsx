import {useEffect,useRef,useState,type FormEvent} from 'react';
import type {ConsentOutcome,Folder,SetupAnswer} from '../../data/drive';
import {CopyAddress} from '../life-map/LifeMap';
import type {DriveActions} from './ConnectDrive';
import {OUTCOME_TEXT} from './ConnectDrive';
import {NOT_OPEN} from './DriveApproval';
import './account.css';

type Stage='steps'|'approving'|'connecting'|'choose'|'connected';
/** The refusals that are about the folder or its sharing: the link step opens again, and the approval already given stays. */
const FOLDER_CODES=new Set(['folder_link_invalid','folder_unreachable','not_a_folder','folder_not_editable','folder_not_owned','owner_unverified',
 'folder_claimed','folder_nested','folder_contains_other','folder_too_large']);
const codeOf=(e:unknown)=>(e as {code?:string}).code??'';
const textOf=(e:unknown)=>e instanceof Error?e.message:'Something went wrong. Nothing changed. Try again.';

/** Connect a shared folder (SPRINT-013; GUI pages 34 and 35 on one screen): share a folder you own with LifeBuckets'
 *  address, paste its link, approve Google. The link is checked before Google opens, so a wrong share shows at once; the
 *  server checks whose folder it is after the approval. Nothing moves before that, and nothing in the browser is deleted. */
export default function ConnectFolder({address,earlierDays=0,openDay=false,offline=false,resumed=false,initialLink='',actions,onDone,onCancel}:{
 address?:string;earlierDays?:number;openDay?:boolean;offline?:boolean;actions:DriveActions;
 /** Google's approval already came back through this window's address, with the link kept from before it. */
 resumed?:boolean;initialLink?:string;onDone:(answer:SetupAnswer)=>void;onCancel:()=>void;
}){
 const [stage,setStage]=useState<Stage>(resumed&&initialLink?'connecting':'steps'),[link,setLink]=useState(initialLink);
 const [checked,setChecked]=useState(resumed&&!!initialLink),[approved,setApproved]=useState(resumed),[busy,setBusy]=useState(false);
 const [linkError,setLinkError]=useState(''),[error,setError]=useState(''),[blocked,setBlocked]=useState(false),[barred,setBarred]=useState(false);
 const [found,setFound]=useState<Folder[]>([]),[done,setDone]=useState<SetupAnswer|null>(null);
 const started=useRef(false);
 function refuse(e:unknown){
  const code=codeOf(e);
  if(code==='not_invited'){setBarred(true);setStage('steps');return}
  if(FOLDER_CODES.has(code)){setChecked(false);setLinkError(textOf(e))}
  else{if(code==='grant_ended')setApproved(false);setError(code==='grant_ended'?'Google needs your approval again. Approve once more.':textOf(e))}
  setStage('steps');
 }
 async function check(e:FormEvent){
  e.preventDefault();if(busy||offline||!link.trim())return;
  setBusy(true);setLinkError('');setError('');
  try{await actions.checkFolder(link.trim());setChecked(true)}catch(e){setChecked(false);refuse(e)}finally{setBusy(false)}
 }
 async function finish(choice?:string){
  setStage('connecting');setError('');setLinkError('');
  try{
   const answer=await actions.connectFolder({link:link.trim()},choice);
   if(answer.kind==='choose'){setFound(answer.trackers);setStage('choose');return}
   setDone(answer);setStage('connected');
  }catch(e){refuse(e)}
 }
 async function approve(){
  if(offline||!checked)return;
  if(approved){void finish();return}
  setStage('approving');setError('');setBlocked(false);
  let outcome:ConsentOutcome;
  try{outcome=await actions.connectDrive('connect')}
  catch(e){if(codeOf(e)==='popup_blocked'){setBlocked(true);setError(OUTCOME_TEXT.popup_blocked!);setStage('steps')}else refuse(e);return}
  if(outcome==='connected'){setApproved(true);void finish();return}
  if(outcome==='not_invited'){setBarred(true);setStage('steps');return}
  setError(outcome==='account_mismatch'?'You approved as a different Google account. Approve again with the account you signed in with.':
   outcome==='scope_missing'?'Google didn’t give the permission LifeBuckets needs. Approve again, and tick the Google Drive box if Google shows one.':
   OUTCOME_TEXT[outcome]??OUTCOME_TEXT.denied!);
  setStage('steps');
 }
 // Back from Google in this window: the approval is stored and the link was kept, so the connection just finishes, once.
 useEffect(()=>{if(resumed&&initialLink&&!started.current){started.current=true;void finish()}},[]);

 if(barred)return <section className="connect-drive" aria-label="Connect your LifeBuckets folder">
  <h2>Connect your LifeBuckets folder</h2><p>{NOT_OPEN}</p>
  <div className="dialog-buttons"><button type="button" className="dark" onClick={onCancel}>Back to my day</button></div>
 </section>;
 if(stage==='connecting')return <section className="connect-drive" aria-label="Connecting your folder">
  <h2>Connect your LifeBuckets folder</h2><p role="status">Checking your folder and putting your tracker in it…</p>
 </section>;
 if(stage==='choose')return <section className="connect-drive" aria-label="A tracker is already in this folder">
  <h2>Connect your LifeBuckets folder</h2>
  {found.map(t=><div key={t.id} className="found-tracker">
   <p>This folder already has a LifeBuckets tracker, "{t.name}".</p>
   <button type="button" className="dark wide" aria-label={'Use this tracker, '+t.name} onClick={()=>void finish(t.id)}>Use this tracker</button>
   <p className="note">Your buckets in this browser stay here, unused.</p>
  </div>)}
  <button type="button" className="outline wide" onClick={()=>void finish('new')}>Create a new tracker from this browser</button>
  <button type="button" className="plain-button" onClick={onCancel}>Cancel</button>
 </section>;
 if(stage==='connected'&&done?.kind==='linked')return <section className="connect-drive" aria-label="Connected">
  <h2>Your folder is connected.</h2>
  <p>Your tracker is in your folder in Google Drive, and it belongs to you.</p>
  <a className="link-button" href={'https://docs.google.com/spreadsheets/d/'+encodeURIComponent(done.linked.trackerId)} target="_blank" rel="noopener">Open in Google Sheets ↗</a>
  <button type="button" className="dark wide" onClick={()=>onDone(done)}>Continue</button>
 </section>;
 return <section className="connect-drive" aria-label="Connect your LifeBuckets folder">
  <h2>Connect your LifeBuckets folder</h2>
  <p>Your information stays in your own Google Drive. LifeBuckets can open only the folder you share and the files it makes for you.</p>
  <p>Anyone who can see that folder can see your tracker and every saved day.</p>
  <ol className="connect-steps">
   <li><h3>Share a folder</h3>
    <p>In My Drive, use a folder you own, best a new one only for LifeBuckets. Share it as <strong>Editor</strong> with this address:</p>
    {address?<p className="share-address"><code className="share-with">{address}</code> <CopyAddress address={address}/></p>:
     <p className="account-error" role="alert">LifeBuckets can’t show the address right now. Reload and try again.</p>}
    <p className="note">Keep the folder’s general access restricted. LifeBuckets can read and change everything you put in it.</p>
    <a className="link-button" href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener">Open Google Drive ↗</a></li>
   <li><h3>Enter its link {checked&&<span className="step-done">✓ LifeBuckets can open it</span>}</h3>
    <form onSubmit={e=>void check(e)}>
     <label className="close-field">Folder link<input name="folder" type="text" inputMode="url" autoComplete="off" value={link} aria-invalid={!!linkError||undefined}
      aria-describedby={linkError?'folder-link-error':undefined} onChange={e=>{setLink(e.target.value);setChecked(false);setLinkError('')}}/></label>
     {linkError&&<p className="account-error" role="alert" id="folder-link-error">{linkError}</p>}
     {!checked&&<button type="submit" className="outline wide" aria-disabled={offline||busy||!link.trim()||undefined}>{busy?'Checking…':'Check link'}</button>}
    </form></li>
   <li><h3>Approve Google</h3>
    <p>Google asks you to let LifeBuckets use only the files it makes or you open with it, not the rest of your Drive. The files it makes belong to you.</p>
    <p className="note">Your current buckets{openDay?', today’s open day':''}{earlierDays?' and the '+earlierDays+' earlier day'+(earlierDays===1?'':'s')+' saved in this browser':''} go to that folder.</p>
    {error&&<p className="account-error" role="alert">{error}</p>}
    <button type="button" className="dark wide" aria-disabled={!checked||offline||stage==='approving'||undefined}
     onClick={()=>{if(stage!=='approving')void approve()}}>{stage==='approving'?'Waiting for Google…':approved?'Connect this folder':'Approve with Google'}</button>
    {blocked&&<button type="button" className="outline wide" onClick={()=>void actions.continueConsentHere('connect',link.trim()).catch(refuse)}>Continue in this window</button>}</li>
  </ol>
  {offline&&<p className="note">Connecting needs a connection.</p>}
  <button type="button" className="plain-button" onClick={onCancel}>Not now</button>
 </section>;
}
