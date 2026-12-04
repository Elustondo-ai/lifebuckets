import {useEffect,useId,useRef,useState} from 'react';
import {colors,type Color,type ColorEdit,type CellColor} from '../../data/model';

export type IndicatorKind='Status'|'Action';
export function meaningOf(value:CellColor,available=true){return !available?'no day open':value==='unknown'?'unknown value':value}

/** The circle (Status) or square (Action Status - Day) of one row, and the palette that writes it to the tracker. */
export default function ColorPicker({itemId,name,kind,value,available=true,readOnly,onEdit}: {
 itemId:string;name:string;kind:IndicatorKind;value:CellColor;available?:boolean;readOnly?:boolean;
 onEdit:(edit:ColorEdit)=>Promise<void>;
}){
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const id=useId();
 const meaning=meaningOf(value,available);
 const label=kind+': '+meaning;
 const unknown=value==='unknown',noDay=kind==='Action'&&!available;
 const title=readOnly?'Offline · read-only':unknown?'Change this value in the tracker.':noDay?'No day is open. A new day opens on your next visit.':label;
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
 function close(){if(busy)return;dialog.current?.close();setOpen(false);trigger.current?.focus()}
 async function select(color:Color){
  if(value==='unknown')return;
  setBusy(true);setError('');
  try{await onEdit({itemId,field:kind==='Status'?'status':'actionStatusDay',expected:value,color});dialog.current?.close();setOpen(false);trigger.current?.focus()}
  catch(e){setError(e instanceof Error&&e.message?e.message:'Your change was not saved.')}
  finally{setBusy(false)}
 }
 return <>
  <button ref={trigger} className="color-trigger" disabled={readOnly||unknown||noDay}
   aria-label={'Edit '+kind.toLowerCase()+' for '+name+': '+meaning} aria-haspopup="dialog" aria-expanded={open}
   title={title} onClick={()=>{setError('');setOpen(true)}}>
   <span role="img" aria-label={label} className={'indicator '+(kind==='Status'?'circle ':'square ')+(available?value:'unset')}/>
  </button>
  {open&&<dialog ref={dialog} className="color-palette" aria-labelledby={id} aria-busy={busy}
   onCancel={e=>{e.preventDefault();close()}}
   onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}}>
   <h2 id={id}>{kind==='Status'?'Status':'Action today'} · {name}</h2>
   <div className="color-choices" role="group" aria-label="Choose a color">
    {colors.map(color=><button key={color} type="button" disabled={busy} aria-pressed={value===color}
     onClick={()=>void select(color)}><span aria-hidden="true" className={'swatch '+color+(kind==='Status'?' circle':'')}/>
     <span>{color[0].toUpperCase()+color.slice(1)}</span><span aria-hidden="true">{value===color?'✓':''}</span></button>)}
   </div>
   <p className="palette-note" role="status">{busy?'Saving to your tracker…':'Your choice is written to your tracker.'}</p>
   {error&&<p className="palette-error" role="alert">{error} The tracker shows {meaning}.</p>}
   <button className="palette-cancel" disabled={busy} onClick={close}>Cancel</button>
  </dialog>}
 </>;
}
