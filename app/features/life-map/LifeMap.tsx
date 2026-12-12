import {useEffect,useId,useRef,useState} from 'react';
import {type Bucket,type CellColor,type ColorEdit,type ColorField,type MapRow,type MapView} from '../../data/model';
import './map.css';
import ColorPicker,{ACTION_MEANINGS,meaningOf,type IndicatorKind,type Step} from './ColorPicker';

type Edit=(edit:ColorEdit)=>Promise<void>;
/** A queued change and a refused one, as client.ts lists them: `day` is the Action square, `status` the circle. */
interface Cell {itemId:string;field:string}
interface Marks {onStep:Step;onEdit:Edit;readOnly:boolean;plain?:boolean;queued:Cell[];unsaved:{itemId:string;field:ColorField}[];onOpenRow?:(itemId:string)=>void}
/** A mark that is not a button: on Awareness, the overview's pairs and the category strip. `waiting` adds the dot. */
export function StatusIndicator({value,kind,available=true,waiting=false,notToday=false}:{value:CellColor;kind:IndicatorKind;available?:boolean;waiting?:boolean;notToday?:boolean}) {
 const label=kind+': '+(notToday?'not today':meaningOf(value,available));
 return <span role="img" aria-label={label} title={label} data-waiting={waiting||undefined}
   className={'indicator '+(kind==='Status'?'circle ':'square ')+(available?value:'unset')+(notToday?' not-today':'')}/>;
}
/** A row's mark where the phase makes it read-only: a mark in the 44 px slot, not a button, named like the button
 *  without its tap ("Action for Mind: yellow, warning."), with the waiting dot (GUI pages 05 and 23). */
export function PlainMark({kind,name,value,available=true,waiting=false}:{kind:IndicatorKind;name:string;value:CellColor;available?:boolean;waiting?:boolean}){
 const what=kind+' for '+name+': ';
 const label=!available?what+'no day open.':value==='unknown'?what+'unknown value.':
  what+value+(kind==='Action'?', '+ACTION_MEANINGS[value]:value==='blue'?', best condition':'')+'.';
 return <span className="plain-mark"><span role="img" aria-label={label} title={label} data-waiting={waiting||undefined}
  className={'indicator '+(kind==='Status'?'circle ':'square ')+(available?value:'unset')}/></span>;
}
/** A name without its repeated code, on screen only (GUI page 02): "A1-Mind" in row A1 shows as "Mind". */
export function shownName(row:{itemId:string;name:string}){
 const prefix=row.itemId+'-';
 return row.name.startsWith(prefix)&&row.name.length>prefix.length?row.name.slice(prefix.length):row.name;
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
/** One row of the tree (GUI pages 13 and 23): two 44 px marks, the code, the name, which opens the bucket's page, and on a
 *  parent the children toggle. A refused change names the color the tracker holds, under the row. */
function RowLine({row,marks,toggle}:{row:MapRow;marks:Marks;toggle?:{open:boolean;controls:string;count:number;onToggle:()=>void}}) {
 const name=shownName(row),waits=(field:string)=>marks.queued.some(q=>q.itemId===row.itemId&&q.field===field);
 return <div className={'lucket-row'+(row.level==='sub-bucket'?' sub-bucket':'')} data-code={row.itemId} data-level={row.level}>
  {marks.plain?<><PlainMark kind="Status" name={name} value={row.status} waiting={waits('status')}/>
   <PlainMark kind="Action" name={name} value={row.actionStatus} available={row.actionAvailable} waiting={waits('day')}/></>:<>
  <ColorPicker itemId={row.itemId} name={name} kind="Status" value={row.status} readOnly={marks.readOnly} waiting={waits('status')}
   onStep={marks.onStep} onEdit={marks.onEdit}/>
  <ColorPicker itemId={row.itemId} name={name} kind="Action" value={row.actionStatus} available={row.actionAvailable}
   readOnly={marks.readOnly} waiting={waits('day')} onStep={marks.onStep} onEdit={marks.onEdit}/></>}
  <span className="row-code">{row.itemId}</span>
  {marks.onOpenRow?<button type="button" className="row-name name-button" aria-label={'Open '+row.itemId+' '+name+"'s page"}
    onClick={()=>marks.onOpenRow!(row.itemId)}>{name}</button>:<span className="row-name">{name}</span>}
  {toggle?<button type="button" className="children-toggle" aria-expanded={toggle.open} aria-controls={toggle.controls}
    aria-label={(toggle.open?'Hide ':'Show ')+row.itemId+' '+name+"'s "+toggle.count+' sub-bucket'+(toggle.count===1?'':'s')}
    onClick={toggle.onToggle}>{toggle.open?'▾':'▸ '+toggle.count}</button>:<span aria-hidden="true"/>}
  <span className="row-focus">{row.outcome&&<span className="not-today-label">Not today </span>}{row.currentFocus}</span>
  {marks.unsaved.filter(u=>u.itemId===row.itemId).map(u=><p key={u.field} className="row-error" role="alert">
   Not saved. Your tracker shows {meaningOf(u.field==='status'?row.status:row.actionStatus)}.</p>)}
 </div>;
}
function BucketItem({bucket,marks}:{bucket:Bucket;marks:Marks}){
 const [open,setOpen]=useState(false),id=useId();
 const subs=bucket.subBuckets;
 return <li className="bucket-item">
  <RowLine row={bucket} marks={marks} toggle={subs.length?{open,controls:id,count:subs.length,onToggle:()=>setOpen(!open)}:undefined}/>
  {subs.length>0&&<ul className="sub-rows" id={id} hidden={!open}>{subs.map(row=><li key={row.id}><RowLine row={row} marks={marks}/></li>)}</ul>}
 </li>;
}
function summary(row:MapRow){return row.itemId+' '+shownName(row)+': status '+meaningOf(row.status)+'; action '+meaningOf(row.actionStatus,row.actionAvailable)+'.'}
/** The account button: the user's own initial, or a plain circle when there is none. Always labelled "Account". */
export function Avatar({initial,className,...props}:{initial?:string}&React.ButtonHTMLAttributes<HTMLButtonElement>){
 return <button className={'avatar'+(className?' '+className:'')} aria-label="Account" {...props}>{initial||''}</button>;
}
/** The tree (GUI page 23): every category, bucket and sub-bucket with its circle and square, collapsed at first except
 *  the category the user came from. Marks are buttons only where `readOnly` is false, in Plan; names open each page. */
export default function LifeMap({view,readOnly,plain=false,onStep,onEdit,queued=[],unsaved=[],openCategory,onOpenRow}:{view:MapView;readOnly:boolean;plain?:boolean;
 onStep:Step;onEdit:Edit;queued?:Cell[];unsaved?:{itemId:string;field:ColorField}[];openCategory?:string;onOpenRow?:(itemId:string)=>void}) {
 const [expanded,setExpanded]=useState<Set<string>>(()=>new Set(view.groups.filter(g=>g.category.itemId.toLowerCase()===openCategory).map(g=>g.category.id)));
 const marks={onStep,onEdit,readOnly,plain,queued,unsaved,onOpenRow};
 function toggle(id:string){setExpanded(old=>{const next=new Set(old);if(next.has(id))next.delete(id);else next.add(id);return next})}
 if(view.groups.length===0)return <p className="notice">Your tracker's Daily tab has no rows yet.</p>;
 const waits=(itemId:string,field:string)=>queued.some(q=>q.itemId===itemId&&q.field===field);
 return <div className="category-list life-map" aria-label="Life map">
  {view.groups.map(({category,buckets})=>{
   const open=expanded.has(category.id);
   return <section className={'category-group '+(open?'expanded':'')} key={category.id}>
     <button className="category-row" data-code={category.itemId} aria-label={category.name} aria-expanded={open} aria-describedby={'summary-'+category.id} aria-controls={'rows-'+category.id} onClick={()=>toggle(category.id)}>
      <span>{category.itemId}</span><span>{shownName(category)}</span>
      {buckets.length>10?<span className="matrix-overflow">More than 10 buckets · expand to view all</span>:
       <span className="category-matrix" aria-hidden="true">{buckets.map(row=><span className="matrix-column pair" key={row.id} data-lucket={row.itemId}>
        <StatusIndicator kind="Status" value={row.status} waiting={waits(row.itemId,'status')}/>
        <StatusIndicator kind="Action" value={row.actionStatus} available={row.actionAvailable} waiting={waits(row.itemId,'day')} notToday={!!row.outcome}/>
       </span>)}</span>}
     </button>
     <span className="matrix-description" id={'summary-'+category.id}>{buckets.length===0?'No buckets.':buckets.map(summary).join(' ')}</span>
     <ul id={'rows-'+category.id} hidden={!open}>{buckets.map(bucket=><BucketItem key={bucket.id} bucket={bucket} marks={marks}/>)}</ul>
   </section>
  })}
 </div>;
}
