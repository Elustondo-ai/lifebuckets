import type {UploadProgress} from '../../data/drive';
import './account.css';

/** "Drive needs approval" (GUI page 32): a band under the header on every screen when the stored Google approval is
 *  gone, with one way back, Reconnect. A member off the allowlist gets no Reconnect. */
export const APPROVAL_TEXT={disconnected:'Google is disconnected, so LifeBuckets can’t open or save your tracker.',
 ended:'Google Drive needs your approval again, so LifeBuckets can’t open or save your tracker.'};
export const NOT_OPEN='Google Drive isn’t open to your account yet. LifeBuckets keeps working in this browser, and your work stays here.';
export function DriveApprovalBand({reason,notInvited=false,offline=false,onReconnect}:{reason:'disconnected'|'ended';notInvited?:boolean;offline?:boolean;onReconnect:()=>void}){
 return <section className="approval-band" role="region" aria-label="Google Drive needs approval">
  <p><strong>{notInvited?NOT_OPEN:APPROVAL_TEXT[reason]}</strong></p>
  {!notInvited&&!offline&&<button type="button" className="dark" onClick={onReconnect}>Reconnect Google</button>}
 </section>;
}
/** An untrusted device under "Drive needs approval" shows only this: the band, Reconnect and Sign out. */
export function DriveApprovalScreen({reason,onReconnect,onSignOut}:{reason:'disconnected'|'ended';onReconnect:()=>void;onSignOut:()=>void}){
 return <section className="state-panel" aria-label="Google Drive needs approval">
  <h1>LifeBuckets</h1>
  <p><strong>{APPROVAL_TEXT[reason]}</strong></p>
  <button type="button" className="dark wide" onClick={onReconnect}>Reconnect Google</button>
  <button type="button" className="outline wide" onClick={onSignOut}>Sign out</button>
 </section>;
}
/** The earlier days' upload (GUI page 28): "3 of 7 earlier days uploaded", tapping lists each day. */
export function UploadBand({upload,paused=false,onRetry}:{upload:UploadProgress;paused?:boolean;onRetry:()=>void}){
 const all=upload.done===upload.total;
 return <details className="upload-band">
  <summary>{paused?'Earlier days wait until you reconnect.':all?'All earlier days are in Drive. Their copies stay in this browser too.':
   upload.done+' of '+upload.total+' earlier days uploaded'}</summary>
  <ul>{upload.items.map(i=><li key={i.id}>{i.day}: {i.state==='failed'?'will retry':i.state}</li>)}</ul>
  {upload.error&&!paused&&<button type="button" className="plain-button" onClick={onRetry}>Try again</button>}
 </details>;
}
