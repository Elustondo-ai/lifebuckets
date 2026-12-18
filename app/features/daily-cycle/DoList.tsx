import {useState} from 'react';
import type {Color,MapRow} from '../../data/model';
import ColorPicker from '../life-map/ColorPicker';
import {PlainMark} from '../life-map/LifeMap';
import {ActionBar,DayHeading,NEEDS_CONNECTION,counts,doRows,useCycle,useShown,useWaiting} from './DailyCycle';
import {NotSavedLines,rowName} from './Plan';

/** One button that asks for a color on a row's square, as Do's Done and Close's Done and Not today do. The change
 *  queues and shows at once; a refusal shows under the row as "Not saved". */
export function useOutcome(row:MapRow){
 const {editable,actions}=useCycle(),[error,setError]=useState('');
 async function ask(color:Color){
  const shown=row.actionStatus;
  if(!editable||shown==='unknown'||shown===color)return;
  setError('');
  try{await actions.setColor({itemId:row.itemId,field:'actionStatusDay',expected:shown,color})}
  catch(e){setError(e instanceof Error?e.message:'Your change was not saved.')}
 }
 const line=error?<p className="row-error" role="alert">{error}</p>:null;
 return {ask,error:line,locked:!editable};
}

function DoRow({row}:{row:MapRow}){
 const {editable,plainMarks,actions,open}=useCycle(),waiting=useWaiting(),{ask,error,locked}=useOutcome(row);
 const done=row.actionStatus==='blue',name=rowName(row);
 return <li className={'lucket-row do-card'+(done?' done':'')+(row.level==='sub-bucket'?' sub-bucket':'')} data-code={row.itemId}>
  {plainMarks?<PlainMark kind="Action" name={name} value={row.actionStatus} waiting={waiting(row.itemId,'day')}/>:
   <ColorPicker itemId={row.itemId} name={name} kind="Action" value={row.actionStatus} readOnly={!editable}
   waiting={waiting(row.itemId,'day')} onStep={actions.stepColor} onEdit={actions.setColor}/>}
  <span className="do-name">
   <button type="button" className="name-link" aria-label={'Open '+row.itemId+' '+name+"'s page"} data-control={'name:'+row.itemId}
    data-label={'Open '+name+"'s page"} onClick={()=>open({screen:'workspace',item:row.itemId})}><span className="row-code">{row.itemId}</span> <span className="row-name">{name}</span></button>
   {row.currentFocus&&<span className="row-focus">{row.currentFocus}</span>}</span>
  {done?<span className="done-mark" aria-label="Done"><span aria-hidden="true">✓ </span>Done</span>:
   <button type="button" className="done-button" aria-label={'Mark '+row.itemId+' '+name+' done'}
    aria-disabled={locked||undefined} data-control={'do.done:'+row.itemId} data-label={name+' done'} onClick={()=>void ask('blue')}>Done</button>}
  <NotSavedLines row={row}/>{error}
 </li>;
}

/** Do (GUI page 08): only the planned luckets, in map order, with Current Focus and how many are done. A name opens its
 *  workspace as a view; Return comes back to the same place in the list. */
export default function DoList(){
 const {view,send,offline}=useCycle(),rows=doRows(view),n=rows.length,done=rows.filter(r=>r.actionStatus==='blue').length;
 // A Not today item, white with its outcome, leaves Do and is counted apart, so Do agrees with Close (GUI page 08, R6).
 const notToday=counts(view).notToday;
 useShown(rows.map(r=>r.itemId));
 return <>
  <DayHeading/>
  {n===0?<div className="cycle-card"><p>Nothing is planned for today.</p><p>Go back to Plan to choose.</p>
   {notToday>0&&<p className="not-today-line">{notToday} not today</p>}</div>:<>
   <div className="progress">
    <p>{done} of {n} done{done===n?' · everything planned is done':''}</p>
    {notToday>0&&<p className="not-today-line">{notToday} not today</p>}
    <div className="progress-bar" role="progressbar" aria-label="Done today" aria-valuemin={0} aria-valuemax={n} aria-valuenow={done}
     aria-valuetext={done+' of '+n+' done'}><span style={{width:Math.round(done/n*100)+'%'}}/></div>
   </div>
   <ul className="do-list">{rows.map(row=><DoRow key={row.id} row={row}/>)}</ul>
  </>}
  <ActionBar reason={offline?NEEDS_CONNECTION:undefined}
   back={{label:'‹ Back to Plan',name:'Back to Plan',dark:true,disabled:offline,control:'do.back-to-plan',
    onClick:()=>void send({event:'back',to:'plan'},{screen:'thinking',list:'end'})}}
   next={{label:'Go to Close',name:'Go to Close',dark:true,disabled:offline,control:'do.go-to-close',onClick:()=>void send({event:'next'},{screen:'close'})}}/>
 </>;
}
