import type {Bucket,CellColor,MapRow,MapView} from '../../data/model';
import ColorPicker,{ACTION_MEANINGS} from '../life-map/ColorPicker';
import {PlainMark,shownName as rowName} from '../life-map/LifeMap';
import {counts,planned,useCycle,useWaiting} from './DailyCycle';

// The pieces Plan's three steps, the workspace and detailed thinking share (GUI pages 02, 07, 18 to 21).

/** A name without its repeated code, on screen only (GUI page 02): "A1-Mind" in row A1 shows as "Mind". */
export {shownName as rowName} from '../life-map/LifeMap';
/** A category as the overview and A to G name it: "A · Life". */
export const categoryLabel=(category:MapRow)=>category.itemId+' · '+rowName(category);
/** Every row, categories included, by Item ID. */
export function findRow(view:MapView,itemId:string):MapRow|undefined{
 for(const g of view.groups){
  if(g.category.itemId===itemId)return g.category;
  for(const b of g.buckets){if(b.itemId===itemId)return b;const s=b.subBuckets.find(x=>x.itemId===itemId);if(s)return s}
 }
}
/** A row's place: its category, its bucket when it is a sub-bucket, and its children when it is a bucket. */
export function placeOf(view:MapView,itemId:string){
 for(const g of view.groups)for(const b of g.buckets){
  if(b.itemId===itemId)return {category:g.category,parent:undefined as Bucket|undefined,bucket:b};
  if(b.subBuckets.some(s=>s.itemId===itemId))return {category:g.category,parent:b,bucket:undefined as Bucket|undefined};
 }
 return undefined;
}
/** "1 red · 3 yellow · 2 done": the planned squares by color, leaving zero parts out (GUI page 07). */
export function plannedParts(n:ReturnType<typeof counts>){
 return ([[n.red,'red'],[n.yellow,'yellow'],[n.green,'green'],[n.blue,'done']] as const).filter(([k])=>k>0).map(([k,w])=>k+' '+w).join(' · ');
}
/** Planned squares in one category, its buckets and sub-buckets alike; never its own row. */
export function categoryPlanned(buckets:Bucket[]){
 return buckets.reduce((n,b)=>n+[b,...b.subBuckets].filter(r=>planned(r.actionStatus)).length,0);
}
const capital=(text:string)=>text[0].toUpperCase()+text.slice(1);
export const meaningWord=(color:CellColor)=>capital(ACTION_MEANINGS[color]);
/** The color key (GUI page 02), one line that wraps, read as a list. */
export function ColorKey(){
 const today:[CellColor,string][]=[['white','not planned'],['yellow','warning'],['green','under control'],['blue','done'],['red','bad if missed']];
 return <ul className="color-key" aria-label="Color key">
  <li className="key-group">□ Today:</li>
  {today.map(([color,word])=><li key={color}><span aria-hidden="true" className={'indicator square key-mark '+color}/>{word}</li>)}
  <li className="key-group"><span aria-hidden="true" className="indicator circle key-mark white"/>Status: how the area is</li>
 </ul>;
}
/** "Not saved. Your tracker shows {color}." under a row whose change the tracker refused (GUI page 02). */
export function NotSavedLines({row}:{row:MapRow}){
 const {unsaved}=useCycle();
 return <>{unsaved.filter(u=>u.itemId===row.itemId).map(u=>
  <p key={u.field} className="row-error" role="alert">Not saved. Your tracker shows {u.field==='status'?row.status:row.actionStatus}.</p>)}</>;
}
/** One row as A to G draws it (GUI page 19): circle · code and name · meaning · square, and on a parent "p of c planned ›".
 *  The name and the children link open the workspace; marks change at once and queue where the phase allows. */
export function PlanRow({row,subs,onOpen}:{row:MapRow;subs?:MapRow[];onOpen:()=>void}){
 const {editable,plainMarks,actions}=useCycle(),waiting=useWaiting(),name=rowName(row);
 const done=subs?subs.filter(s=>planned(s.actionStatus)).length:0;
 return <div className={'lucket-row plan-row'+(row.level==='sub-bucket'?' sub-bucket':'')} data-code={row.itemId} data-level={row.level}>
  {plainMarks?<PlainMark kind="Status" name={name} value={row.status} waiting={waiting(row.itemId,'status')}/>:
   <ColorPicker itemId={row.itemId} name={name} kind="Status" value={row.status} readOnly={!editable}
   waiting={waiting(row.itemId,'status')} onStep={actions.stepColor} onEdit={actions.setColor}/>}
  <span className="plan-name">
   <button type="button" className="name-button" aria-label={'Open '+row.itemId+' '+name+"'s page"} onClick={onOpen}>
    <span className="row-code">{row.itemId}</span><span className="row-name">{name}</span></button>
   {subs&&subs.length>0&&<button type="button" className="children-link" onClick={onOpen}
    aria-label={name+': '+done+' of '+subs.length+' sub-buckets planned. Open '+name+"'s page"}>{done} of {subs.length} planned ›</button>}
  </span>
  <span className={'meaning '+row.actionStatus}>{row.actionAvailable?meaningWord(row.actionStatus):''}</span>
  {plainMarks?<PlainMark kind="Action" name={name} value={row.actionStatus} available={row.actionAvailable} waiting={waiting(row.itemId,'day')}/>:
   <ColorPicker itemId={row.itemId} name={name} kind="Action" value={row.actionStatus} available={row.actionAvailable}
   readOnly={!editable} waiting={waiting(row.itemId,'day')} onStep={actions.stepColor} onEdit={actions.setColor}/>}
  <NotSavedLines row={row}/>
 </div>;
}
