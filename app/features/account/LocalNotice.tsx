import './account.css';

/** Local mode (GUI page 27): where the work is saved, said on every screen, and what to do when the browser's copy is
 *  missing, unreadable or full. The page never starts again from the starter ("Explain only"). */
const SAVED_HERE='Saved only in this browser. Clearing browser data or losing this device can erase your work.';
export function LocalNotice({driveAllowed,offline,onConnect}:{driveAllowed:boolean;offline:boolean;onConnect:()=>void}){
 return <section className="local-notice" role="region" aria-label="Where your work is saved">
  <p>{SAVED_HERE}{driveAllowed?' Connect Google Drive to save your tracker there.':''}</p>
  {driveAllowed&&!offline&&<button type="button" className="link-button" onClick={onConnect}>Connect Google Drive</button>}
 </section>;
}
/** `local-missing`: the membership says this browser should hold a tracker it doesn't. Sign out is the only button. */
export function LocalMissing({onSignOut}:{onSignOut:()=>void}){
 return <section className="state-panel" aria-label="Your tracker isn't in this browser">
  <h1>LifeBuckets</h1>
  <p><strong>Your LifeBuckets tracker isn't in this browser.</strong> It's in the browser where you made it, unless that browser's data was cleared. To use it on more than one device, open LifeBuckets in that browser and connect Google Drive there.</p>
  <button type="button" className="dark wide" onClick={onSignOut}>Sign out</button>
 </section>;
}
/** The copy can't be opened, such as an IndexedDB error. */
export function LocalUnreadable({onSignOut}:{onSignOut:()=>void}){
 return <section className="state-panel" aria-label="LifeBuckets can't read its data">
  <h1>LifeBuckets</h1>
  <p><strong>LifeBuckets can't read its data in this browser.</strong> Nothing was changed. Try reloading; if it keeps happening, open LifeBuckets in the browser you used before.</p>
  <button type="button" className="dark wide" onClick={()=>location.reload()}>Reload</button>
  <button type="button" className="outline wide" onClick={onSignOut}>Sign out</button>
 </section>;
}
/** The browser is full: the last change wasn't kept, and the day stays as it was. */
export function StorageFull({driveAllowed,onDownload,onConnect}:{driveAllowed:boolean;onDownload:()=>void;onConnect:()=>void}){
 return <div className="notice storage-full" role="alert">
  <p>This browser is out of space for LifeBuckets, so your last change wasn't kept. Free some space, download your data, or connect Google Drive. The open day stays as it was.</p>
  <button type="button" className="plain-button" onClick={onDownload}>Download my data</button>
  {driveAllowed&&<button type="button" className="plain-button" onClick={onConnect}>Connect Google Drive</button>}
 </div>;
}
/** Saves a download in the browser: the bytes as a file with its name, through a temporary link. */
export function saveFile(name:string,bytes:Uint8Array){
 const url=URL.createObjectURL(new Blob([bytes as BlobPart],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
