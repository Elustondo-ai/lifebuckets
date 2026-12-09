import {useState} from 'react';
import type {Color,MapRow} from '../../data/model';
import ColorPicker,{meaningOf} from '../life-map/ColorPicker';
import {ActionBar,DayHeading,OFFLINE_MOVES,doRows,useCycle} from './DailyCycle';

/** One button that asks for a color on a row's square, as Do's Done and Close's Done and Not today do. It waits for
 *  the tracker, then names the color the tracker holds if the write failed. */
export function useOutcome(row:MapRow){
 const {offline,actions}=useCycle();
 const [busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
 async function ask(color:Color){
  const shown=row.actionStatus;
  if(busy||offline||shown==='unknown'||shown===color)return;
  setBusy(true);setFailed(false);
  try{await actions.setColor({itemId:row.itemId,field:'actionStatusDay',expected:shown,color})}catch{setFailed(true)}finally{setBusy(false)}
 }
 const error=failed?<p className="row-error" role="alert">Not saved. Your tracker shows {meaningOf(row.actionStatus)}. Try again.</p>:null;
 return {busy,ask,error,setFailed,locked:busy||offline};
}

function DoRow({row}:{row:MapRow}){
 const {offline,actions}=useCycle(),{busy,ask,error,setFailed,locked}=useOutcome(row);
 const done=row.actionStatus==='blue';
 return <li className={'lucket-row do-card'+(done?' done':'')} data-code={row.itemId}>
  <ColorPicker itemId={row.itemId} name={row.name} kind="Action" value={row.actionStatus} readOnly={offline}
   onStep={actions.stepColor} onEdit={actions.setColor} onFailure={setFailed}/>
  <span className="row-code">{row.itemId}</span>
  <span className="do-name"><span className="row-name">{row.name}</span>{row.currentFocus&&<span className="row-focus">{row.currentFocus}</span>}</span>
  {done?<span className="done-mark"><span aria-hidden="true">✓ </span>Done</span>:
   <button type="button" className={'done-button'+(busy?' busy':'')} aria-label={'Mark '+row.itemId+' '+row.name+' done'}
    aria-busy={busy||undefined} aria-disabled={locked||undefined} onClick={()=>void ask('blue')}>Done</button>}
  {error}
 </li>;
}

/** Do (GUI page 08): only the planned luckets, in map order, with Current Focus and how many are done. */
export default function DoList(){
 const {view,send,offline}=useCycle(),rows=doRows(view),n=rows.length,done=rows.filter(r=>r.actionStatus==='blue').length;
 return <>
  <DayHeading/>
  {n===0?<div className="cycle-card"><p>Nothing is planned for today.</p><p>Go back to Plan to choose.</p></div>:<>
   <div className="progress">
    <p>{done} of {n} done{done===n?' · everything planned is done':''}</p>
    <div className="progress-bar" role="progressbar" aria-label="Done today" aria-valuemin={0} aria-valuemax={n} aria-valuenow={done}
     aria-valuetext={done+' of '+n+' done'}><span style={{width:Math.round(done/n*100)+'%'}}/></div>
   </div>
   <ul className="do-list">{rows.map(row=><DoRow key={row.id} row={row}/>)}</ul>
  </>}
  <ActionBar reason={offline?OFFLINE_MOVES:undefined}
   back={{label:'← Back',name:'Back to Plan',disabled:offline,onClick:()=>void send({event:'back',to:'plan'})}}
   next={{label:'Next: Close →',name:'Next: Close',disabled:offline,onClick:()=>void send({event:'next'})}}/>
 </>;
}
