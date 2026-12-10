import {useEffect,useId,useRef,useState} from 'react';
import {colors,nextColor,type Color,type ColorEdit,type ColorField,type CellColor} from '../../data/model';

export type IndicatorKind='Status'|'Action';
export type Step=(itemId:string,field:ColorField,shown:CellColor)=>Promise<unknown>;
export function meaningOf(value:CellColor,available=true){return !available?'no day open':value==='unknown'?'unknown value':value}
const LONG_PRESS_MS=500;

/** What an Action square's color means today (GUI page 02): the words A to G writes beside each square. */
export const ACTION_MEANINGS:Record<CellColor,string>={white:'not planned',yellow:'warning',green:'under control',blue:'done',
 red:'bad if missed',unknown:'unknown value'};
/** A mark's accessible name (GUI page 02): the color now, a square's meaning, and the color a tap asks for. A blue
 *  circle is the best condition, never done (02's A-DCY1). A mark still in the queue adds ", not yet saved". */
export function markLabel(kind:IndicatorKind,name:string,value:CellColor,available=true,waiting=false){
 const what=kind+' for '+name;
 if(!available)return what+': no day open.';
 if(value==='unknown')return what+': unknown value.';
 const next=nextColor(value),later=waiting?', not yet saved':'';
 const meaning=kind==='Action'?', '+ACTION_MEANINGS[value]:value==='blue'?', best condition':'';
 return what+': '+value+meaning+later+(next===null?'.':'. Tap for '+next+'.');
}

/** One row's circle (Status) or square (Action Status - Day). A tap asks for the next color; a long press, Shift+Enter
 *  or the hidden "More colors" button opens the palette, the backup that sets any color. In v2.1 the change is queued, so
 *  the mark shows the new color at once; `waiting` adds the unsaved dot (`data-waiting`) until its batch is saved. */
export default function ColorPicker({itemId,name,kind,value,available=true,readOnly,waiting=false,onStep,onEdit,onFailure}:{
 itemId:string;name:string;kind:IndicatorKind;value:CellColor;available?:boolean;readOnly?:boolean;waiting?:boolean;
 onStep:Step;onEdit:(edit:ColorEdit)=>Promise<void>;onFailure?:(failed:boolean)=>void;
}){
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const timer=useRef<ReturnType<typeof setTimeout>>(undefined),pressed=useRef(false);
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState('');
 const id=useId();
 const field:ColorField=kind==='Status'?'status':'actionStatusDay';
 const meaning=meaningOf(value,available);
 const locked=!!readOnly||!available||value==='unknown';
 const title=readOnly?'Read-only here':value==='unknown'?'Change this value in the tracker.':!available?'No day is open.':undefined;
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 useEffect(()=>{
  if(!open)return;
  const node=dialog.current!,anchor=trigger.current!.getBoundingClientRect();
  const position=()=>{
   node.style.left=Math.max(12,Math.min(anchor.left,window.innerWidth-292))+'px';
   node.style.top=Math.max(12,Math.min(anchor.bottom+10,window.innerHeight-node.offsetHeight-12))+'px';
  };
  node.showModal();position();node.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  window.addEventListener('resize',position);
  return()=>{window.removeEventListener('resize',position);node.close()};
 },[open]);
 function palette(){if(locked||busy)return;setError('');setOpen(true)}
 async function tap(){
  if(pressed.current){pressed.current=false;return}   // a long press already opened the palette
  if(busy||locked||nextColor(value)===null)return;    // blue and unknown values send nothing
  setBusy(true);onFailure?.(false);
  try{await onStep(itemId,field,value)}catch{onFailure?.(true)}finally{setBusy(false)}
 }
 function press(){
  pressed.current=false;clearTimeout(timer.current);
  if(!locked&&!busy)timer.current=setTimeout(()=>{pressed.current=true;palette()},LONG_PRESS_MS);
 }
 const release=()=>clearTimeout(timer.current);
 function close(){if(saving)return;dialog.current?.close();setOpen(false);trigger.current?.focus()}
 async function select(color:Color){
  if(value==='unknown')return;
  setSaving(true);setError('');
  try{await onEdit({itemId,field,expected:value,color});onFailure?.(false);dialog.current?.close();setOpen(false);trigger.current?.focus()}
  catch(e){setError(e instanceof Error&&e.message?e.message:'Your change was not saved.')}
  finally{setSaving(false)}
 }
 return <>
  <button ref={trigger} type="button" className={'color-trigger'+(busy?' busy':'')} data-waiting={waiting||undefined}
   aria-label={markLabel(kind,name,value,available,waiting)}
   aria-busy={busy||undefined} aria-disabled={locked||undefined} title={title} onClick={()=>void tap()}
   onPointerDown={press} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}
   onContextMenu={e=>{if(!locked)e.preventDefault()}}
   onKeyDown={e=>{if(e.key==='Enter'&&e.shiftKey){e.preventDefault();palette()}}}>
   <span aria-hidden="true" className={'indicator '+(kind==='Status'?'circle ':'square ')+(available?value:'unset')}/>
  </button>
  <button type="button" className="more-colors" aria-label={'More colors, '+kind.toLowerCase()+' for '+name}
   aria-disabled={locked||busy||undefined} onClick={palette}>More colors</button>
  {open&&<dialog ref={dialog} className="color-palette" aria-labelledby={id} aria-busy={saving}
   onCancel={e=>{e.preventDefault();close()}}
   onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}}>
   <h2 id={id}>{kind==='Status'?'Status':'Action today'} · {name}</h2>
   <div className="color-choices" role="group" aria-label="Choose a color">
    {colors.map(color=><button key={color} type="button" disabled={saving} aria-pressed={value===color}
     onClick={()=>void select(color)}><span aria-hidden="true" className={'swatch '+color+(kind==='Status'?' circle':'')}/>
     <span>{color[0].toUpperCase()+color.slice(1)}</span><span aria-hidden="true">{value===color?'✓':''}</span></button>)}
   </div>
   <p className="palette-note" role="status">{saving?'Keeping your choice…':'Your choice shows at once and is saved to your tracker.'}</p>
   {error&&<p className="palette-error" role="alert">{error} The tracker shows {meaning}.</p>}
   <button className="palette-cancel" disabled={saving} onClick={close}>Cancel</button>
  </dialog>}
 </>;
}
