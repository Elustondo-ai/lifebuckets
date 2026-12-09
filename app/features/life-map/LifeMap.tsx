import {useEffect,useId,useRef,useState} from 'react';
import {type Bucket,type CellColor,type ColorEdit,type MapRow,type MapView} from '../../data/model';
import './map.css';
import ColorPicker,{meaningOf,type IndicatorKind,type Step} from './ColorPicker';

type Edit=(edit:ColorEdit)=>Promise<void>;
interface Marks {onStep:Step;onEdit:Edit;readOnly:boolean}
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
/** One lucket row of the Plan tree (GUI page 13): two 44 px tap areas, the code, the name and Current Focus. A failed
 *  tap names the color the tracker still holds, under the row. */
function RowLine({row,marks,toggle}:{row:MapRow;marks:Marks;toggle?:{open:boolean;controls:string;onToggle:()=>void}}) {
 const [failed,setFailed]=useState<{status?:boolean;action?:boolean}>({});
 const notSaved=(value:CellColor)=><p className="row-error" role="alert">Not saved. Your tracker shows {meaningOf(value)}. Try again.</p>;
 return <div className={'lucket-row'+(row.level==='sub-bucket'?' sub-bucket':'')} data-code={row.itemId} data-level={row.level}>
  <ColorPicker itemId={row.itemId} name={row.name} kind="Status" value={row.status} readOnly={marks.readOnly}
   onStep={marks.onStep} onEdit={marks.onEdit} onFailure={f=>setFailed(old=>({...old,status:f}))}/>
  <ColorPicker itemId={row.itemId} name={row.name} kind="Action" value={row.actionStatus} available={row.actionAvailable}
   readOnly={marks.readOnly} onStep={marks.onStep} onEdit={marks.onEdit} onFailure={f=>setFailed(old=>({...old,action:f}))}/>
  <span className="row-code">{row.itemId}</span>
  {toggle?<button className="row-name bucket-toggle" aria-expanded={toggle.open} aria-controls={toggle.controls} onClick={toggle.onToggle}>
    {row.name}<span className="chevron" aria-hidden="true">{toggle.open?' ▾':' ▸'}</span></button>:<span className="row-name">{row.name}</span>}
  <span className="row-focus">{row.currentFocus}</span>
  {failed.status&&notSaved(row.status)}{failed.action&&notSaved(row.actionStatus)}
 </div>;
}
function BucketItem({bucket,marks}:{bucket:Bucket;marks:Marks}){
 const [open,setOpen]=useState(false),id=useId();
 const subs=bucket.subBuckets;
 return <li className="bucket-item">
  <RowLine row={bucket} marks={marks} toggle={subs.length?{open,controls:id,onToggle:()=>setOpen(!open)}:undefined}/>
  {subs.length>0&&<ul className="sub-rows" id={id} hidden={!open}>{subs.map(row=><li key={row.id}><RowLine row={row} marks={marks}/></li>)}</ul>}
 </li>;
}
function summary(row:MapRow){return row.itemId+' '+row.name+': status '+meaningOf(row.status)+'; action '+meaningOf(row.actionStatus,row.actionAvailable)+'.'}
/** The account button: the user's own initial, or a plain circle when there is none. Always labelled "Account". */
export function Avatar({initial,className,...props}:{initial?:string}&React.ButtonHTMLAttributes<HTMLButtonElement>){
 return <button className={'avatar'+(className?' '+className:'')} aria-label="Account" {...props}>{initial||''}</button>;
}
/** The whole map, which only Plan shows (S009-AC18): categories with their bucket strip, collapsed at first, then
 *  buckets and their sub-buckets. Every mark asks for the next color on a tap, and opens the palette on a long press. */
export default function LifeMap({view,readOnly,onStep,onEdit}:{view:MapView;readOnly:boolean;onStep:Step;onEdit:Edit}) {
 const [expanded,setExpanded]=useState<Set<string>>(new Set());
 const marks={onStep,onEdit,readOnly};
 function toggle(id:string){setExpanded(old=>{const next=new Set(old);if(next.has(id))next.delete(id);else next.add(id);return next})}
 if(view.groups.length===0)return <p className="notice">Your tracker's Daily tab has no rows yet.</p>;
 return <div className="category-list life-map" aria-label="Life map">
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
     <ul id={'rows-'+category.id} hidden={!open}>{buckets.map(bucket=><BucketItem key={bucket.id} bucket={bucket} marks={marks}/>)}</ul>
   </section>
  })}
 </div>;
}
