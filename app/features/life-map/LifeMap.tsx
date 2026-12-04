import {useEffect,useId,useRef,useState} from 'react';
import {displayDay,type Bucket,type CellColor,type ColorEdit,type MapRow,type MapView} from '../../data/model';
import './map.css';
import ColorPicker,{meaningOf,type IndicatorKind} from './ColorPicker';

type Edit=(edit:ColorEdit)=>Promise<void>;
export function StatusIndicator({value,kind,available=true}:{value:CellColor;kind:IndicatorKind;available?:boolean}) {
 const label=kind+': '+meaningOf(value,available);
 return <span role="img" aria-label={label} title={label}
   className={'indicator '+(kind==='Status'?'circle ':'square ')+(available?value:'unset')}/>;
}
export function loadedAt(value:string){
 return new Intl.DateTimeFormat('en',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
}
/** Copies the share address. Shown only where the browser has a clipboard; never reads the clipboard back. */
export function CopyAddress({address}:{address:string}){
 const [canCopy,setCanCopy]=useState(false),[label,setLabel]=useState('Copy');
 const timer=useRef<ReturnType<typeof setTimeout>>(undefined);
 useEffect(()=>{setCanCopy(typeof navigator!=='undefined'&&!!navigator.clipboard);return()=>clearTimeout(timer.current)},[]);
 if(!canCopy)return null;
 async function copy(){
  clearTimeout(timer.current);
  try{await navigator.clipboard.writeText(address);setLabel('Copied');timer.current=setTimeout(()=>setLabel('Copy'),2000)}
  catch{setLabel('Select the address to copy it')}
 }
 return <button type="button" className="copy-address" aria-live="polite" onClick={()=>void copy()}>{label}</button>;
}
/** How to link a tracker: share it as Editor with the server's address, then paste its link. The address shows only in step 1. */
export function LinkTracker({shareWith,message,onLink,onCancel}:{shareWith?:string;message?:string;onLink:(link:string)=>Promise<void>;onCancel?:()=>void}){
 const [link,setLink]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const id=useId();
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError('');
  try{await onLink(link)}catch(e){setError(e instanceof Error&&e.message?e.message:'LifeBuckets could not link that spreadsheet.')}finally{setBusy(false)}
 }
 return <form className="link-tracker" aria-labelledby={id} onSubmit={submit}>
  <h2 id={id}>Link your tracker</h2>
  {message&&<p role="status">{message}</p>}
  <ol>
   <li>In Google Sheets, share your tracker as <strong>Editor</strong> with {shareWith?<><code className="share-with">{shareWith}</code> <CopyAddress address={shareWith}/></>:'the LifeBuckets address'}. Sharing gives LifeBuckets edit access to that spreadsheet.</li>
   <li>Paste the spreadsheet's link below. It must have a tab named Daily; LifeBuckets adds a LifeBuckets tab for your open day if it is missing.</li>
  </ol>
  <label>Paste your tracker's link<input name="link" type="text" inputMode="url" autoComplete="off" required value={link} onChange={e=>setLink(e.target.value)}/></label>
  <div className="link-actions"><button className="primary" disabled={busy}>{busy?'Linking…':'Link'}</button>{onCancel&&<button type="button" className="plain-button" onClick={onCancel}>Cancel</button>}</div>
  {error&&<p role="alert" className="link-error">{error}</p>}
 </form>;
}
function RowLine({row,onEdit,readOnly,toggle}:{row:MapRow;onEdit:Edit;readOnly:boolean;toggle?:{open:boolean;controls:string;onToggle:()=>void}}) {
 return <div className={'lucket-row'+(row.level==='sub-bucket'?' sub-bucket':'')} data-code={row.itemId} data-level={row.level}>
  <ColorPicker itemId={row.itemId} name={row.name} kind="Status" value={row.status} readOnly={readOnly} onEdit={onEdit}/>
  <ColorPicker itemId={row.itemId} name={row.name} kind="Action" value={row.actionStatus} available={row.actionAvailable} readOnly={readOnly} onEdit={onEdit}/>
  <span className="row-code">{row.itemId}</span>
  {toggle?<button className="row-name bucket-toggle" aria-expanded={toggle.open} aria-controls={toggle.controls} onClick={toggle.onToggle}>
    {row.name}<span className="chevron" aria-hidden="true">{toggle.open?' ▾':' ▸'}</span></button>:<span className="row-name">{row.name}</span>}
  <span className="row-focus">{row.currentFocus}</span>
 </div>;
}
function BucketItem({bucket,onEdit,readOnly}:{bucket:Bucket;onEdit:Edit;readOnly:boolean}){
 const [open,setOpen]=useState(false),id=useId();
 const subs=bucket.subBuckets;
 return <li className="bucket-item">
  <RowLine row={bucket} onEdit={onEdit} readOnly={readOnly} toggle={subs.length?{open,controls:id,onToggle:()=>setOpen(!open)}:undefined}/>
  {subs.length>0&&<ul className="sub-rows" id={id} hidden={!open}>{subs.map(row=><li key={row.id}><RowLine row={row} onEdit={onEdit} readOnly={readOnly}/></li>)}</ul>}
 </li>;
}
function summary(row:MapRow){return row.itemId+' '+row.name+': status '+meaningOf(row.status)+'; action '+meaningOf(row.actionStatus,row.actionAvailable)+'.'}
/** The account button: the user's own initial, or a plain circle when there is none. Always labelled "Account". */
export function Avatar({initial,className,...props}:{initial?:string}&React.ButtonHTMLAttributes<HTMLButtonElement>){
 return <button className={'avatar'+(className?' '+className:'')} aria-label="Account" {...props}>{initial||''}</button>;
}
export default function LifeMap({view,offline,notice,shareWith,initial,onSignOut,onEdit,onCloseDay,onLink}:{
 view:MapView;offline?:string;notice?:string;shareWith?:string;initial?:string;onSignOut:()=>void;onEdit:Edit;
 onCloseDay:()=>Promise<void>;onLink:(link:string)=>Promise<void>;
}) {
 const [expanded,setExpanded]=useState<Set<string>>(new Set());
 const [menu,setMenu]=useState(false),[linking,setLinking]=useState(false),[closing,setClosing]=useState(false),[error,setError]=useState('');
 const readOnly=!!offline;
 function toggle(id:string){setExpanded(old=>{const next=new Set(old);if(next.has(id))next.delete(id);else next.add(id);return next})}
 async function closeDay(){
  if(!view.openDay||!window.confirm('Close '+displayDay(view.openDay)+'? This erases today\'s action colors, the Day column in your tracker, and they are not saved. A new day opens on your next visit.'))return;
  setClosing(true);setError('');
  try{await onCloseDay();setMenu(false)}catch(e){setError(e instanceof Error?e.message:'Close day did not finish.')}finally{setClosing(false)}
 }
 return <section className="life-map" aria-label="Life map">
  <header className="compact-header">
   <h1>LifeBuckets</h1>
   <Avatar initial={initial} aria-expanded={menu} aria-controls="account-panel" onClick={()=>setMenu(!menu)}/>
   {view.openDay&&<time dateTime={view.openDay}>{displayDay(view.openDay)}</time>}
  </header>
  {menu&&<div className="account-panel" id="account-panel">
   <button className="plain-button" disabled={readOnly} onClick={()=>setLinking(true)}>Link a different tracker</button>
   {view.openDay&&<button className="plain-button" disabled={readOnly||closing} onClick={()=>void closeDay()}>{closing?'Closing day…':'Close day'}</button>}
   <button className="plain-button" onClick={onSignOut}>Sign out and clear this device</button>
  </div>}
  {linking&&!readOnly&&<LinkTracker shareWith={shareWith} onLink={async link=>{await onLink(link);setLinking(false)}} onCancel={()=>setLinking(false)}/>}
  {offline&&<p className="notice" role="status">Offline · loaded {loadedAt(offline)} · read-only</p>}
  {error&&<p className="notice error" role="alert">{error}</p>}
  {notice&&notice!==error&&<p className="notice error" role="alert">{notice}</p>}
  {!view.openDay&&<p className="notice">No day is open. A new day opens on your next visit.</p>}
  {view.groups.length===0?<p className="notice">Your tracker's Daily tab has no rows yet.</p>:<div className="category-list">
   {view.groups.map(({category,buckets})=>{
    const open=expanded.has(category.id);
    return <section className={'category-group '+(open?'expanded':'')} key={category.id}>
      <button className="category-row" data-code={category.itemId} aria-label={category.name} aria-expanded={open} aria-describedby={'summary-'+category.id} aria-controls={'rows-'+category.id} onClick={()=>toggle(category.id)}>
       <span>{category.itemId}</span><span>{category.name}</span>
       {buckets.length>10?<span className="matrix-overflow">More than 10 buckets · expand to view all</span>:
        <span className="category-matrix" aria-hidden="true">{buckets.map(row=><span className="matrix-column" key={row.id} data-lucket={row.itemId}>
         <StatusIndicator kind="Status" value={row.status}/>
         <StatusIndicator kind="Action" value={row.actionStatus} available={row.actionAvailable}/>
        </span>)}</span>}
      </button>
      <span className="matrix-description" id={'summary-'+category.id}>{buckets.length===0?'No buckets.':buckets.map(summary).join(' ')}</span>
      <ul id={'rows-'+category.id} hidden={!open}>{buckets.map(bucket=><BucketItem key={bucket.id} bucket={bucket} onEdit={onEdit} readOnly={readOnly}/>)}</ul>
    </section>
   })}
  </div>}
 </section>;
}
