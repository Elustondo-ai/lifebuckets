import {useState} from 'react';
import {MAX_REFLECTION,choiceOf,type Choice,type Color,type MapRow} from '../../data/model';
import ColorPicker from '../life-map/ColorPicker';
import {PlainMark} from '../life-map/LifeMap';
import {ActionBar,Heading,PHASE_NAMES,useCycle,useShown,useVoiceSetter,useWaiting} from './DailyCycle';
import DictationField from './DictationField';
import {NotSavedLines,findRow,meaningWord,placeOf,rowName} from './Plan';
import {GuidedRow} from './PlanAtoG';

const NOT_YET='You can change today\'s plan once planning starts.';
/** Reflection and intentions, or today's engagement (GUI pages 20, 21 and 25): each change queues like a mark and writes
 *  no color. The line under it says where the text is; a refused text stays with Keep mine and Discard. */
export function ReflectionField({row,label,question,autoFocus}:{row:MapRow;label:string;question?:string;autoFocus?:boolean}){
 const {reflections,actions,canMark,offline,sync,view,queued,assistant,address}=useCycle();
 const refused=sync?.notSaved.find(n=>n.itemId===row.itemId&&n.field==='reflection');
 const waiting=queued.some(q=>q.itemId===row.itemId&&q.field==='reflection');
 const [error,setError]=useState('');
 const locked=!canMark||!view.openDay;
 const kept=offline?'Kept on this device; saves when you\'re back online':waiting?'Waiting to save · kept on this device':'Saved in your tracker';
 function change(text:string){
  setError('');
  try{actions.setReflection(row.itemId,text)}catch(e){setError(e instanceof Error?e.message:'Not saved.')}
 }
 // Voice (SPRINT-015, catalog page 05): `reflection:{itemId}`, set as typing would set it, through the same queue.
 useVoiceSetter('reflection:'+row.itemId,text=>change(text as string));
 // Keep mine and Discard are named on a bucket's page, the screen the catalog gives them.
 const own=address.screen==='workspace';
 return <div className="reflection" data-control={'reflection:'+row.itemId} data-value={reflections[row.itemId]??''}
  data-label={'Reflection for '+rowName(row)} data-disabled={locked||undefined}>
  {question&&<p className="question">{question}</p>}
  <DictationField label={label} value={reflections[row.itemId]??''} maxLength={MAX_REFLECTION} rows={4} disabled={locked}
   autoFocus={autoFocus} help={view.openDay?kept:NOT_YET} recordingAllowed={assistant} onChange={change}/>
  {refused&&<div className="refused" role="alert"><p>Not saved: your tracker no longer takes this reflection.</p>
   <div className="refused-actions">
    <button type="button" className="plain-button" data-control={own?'workspace.keep-mine':undefined} onClick={()=>actions.keepReflection(row.itemId)}>Keep mine</button>
    <button type="button" className="plain-button" data-control={own?'workspace.discard':undefined} onClick={()=>actions.discardReflection(row.itemId)}>Discard</button></div></div>}
  {error&&<p className="row-error" role="alert">{error}</p>}
 </div>;
}
/** For today (GUI pages 02, 20 and 21): one choice, read from the square and its outcome, as a radio group. Done for
 *  today writes blue; Not today writes white with the outcome (D5), offered in detailed thinking, and shown in the
 *  workspace only when it is the stored choice; Still to do today reopens Done or Not today, and is hidden on an
 *  unplanned white square. Each change queues like a tap. */
export function TodayChoices({row,notToday}:{row:MapRow;notToday?:boolean}){
 const {actions,editable,phase}=useCycle(),[error,setError]=useState('');
 const name=rowName(row),choice=choiceOf(row),notYet=!phase||phase==='feel';
 const locked=!editable||!row.actionAvailable||row.actionStatus==='unknown';
 async function pick(next:Choice){
  if(locked||next===choice)return;
  setError('');
  try{
   if(next==='done')await actions.setColor({itemId:row.itemId,field:'actionStatusDay',expected:row.actionStatus as Color,color:'blue'});
   else if(next==='not-today')await actions.notToday(row.itemId);
   else await actions.stillToDo(row.itemId);
  }catch(e){setError(e instanceof Error?e.message:'Not saved.')}
 }
 // Voice (SPRINT-015, catalog page 05): `today:{itemId}`, each option by the command's word for it.
 const word:Record<Choice,string>={'done':'done','still-to-do':'still','not-today':'not-today'};
 const option=(value:Choice,label:string)=><button key={value} type="button" role="radio" aria-checked={choice===value}
  aria-disabled={locked||undefined} data-option={word[value]} onClick={()=>void pick(value)}>{label}</button>;
 return <div className="today-choices">
  <div role="radiogroup" aria-label={'For today, '+name} className="choice-buttons" data-control={'today:'+row.itemId} data-label={name}
   data-disabled={locked||undefined}>
   {option('done','Done for today')}
   {choice!==null&&option('still-to-do','Still to do today')}
   {(notToday||choice==='not-today')&&option('not-today','Not today')}
  </div>
  {notYet?<p className="help">{NOT_YET}</p>:notToday&&<p className="help">{choice==='done'
   ?'Done for today made the square blue. Status stays '+row.status+': today\'s work never changes how '+name+' is.'
   :'Writing here saves the text and changes no color. Done for today writes blue.'}</p>}
  {error&&<p className="row-error" role="alert">{error}</p>}
 </div>;
}
/** The bucket workspace (GUI page 20): one page at every level, opened as a view with Return. Its place, its own marks,
 *  Current Focus, the reflection, For today, then its children, each edited on its own. No color rolls up. */
export default function Workspace(){
 const {view,address,editable,plainMarks,actions,open,phase,returnLabel}=useCycle(),waiting=useWaiting();
 const row=address.item?findRow(view,address.item):undefined,place=row&&placeOf(view,row.itemId);
 useShown(row?[row.itemId,...(place?.bucket?.subBuckets.map(s=>s.itemId)??[])]:[]);
 if(!row||row.level==='category')return <><Heading>{address.item??'Bucket'}</Heading>
  <p className="empty">{address.item} isn't in your tracker any more.</p><ActionBar/></>;
 const name=rowName(row),subs=place?.bucket?.subBuckets??[];
 const crumb=[place?.category.name,...(place?.parent?[place.parent.itemId+' '+rowName(place.parent)]:[]),row.itemId+' '+name].filter(Boolean).join(' › ');
 return <>
  <Heading>{row.itemId} {name}</Heading>
  <p className="crumb">{crumb} · opened from {returnLabel} · day: {phase?PHASE_NAMES[phase]:'none open'}</p>
  <section className="condition" aria-label={'How '+name+' is, and today'} data-code={row.itemId}>
   <div className="condition-mark">{plainMarks?<PlainMark kind="Status" name={name} value={row.status} waiting={waiting(row.itemId,'status')}/>:
    <ColorPicker itemId={row.itemId} name={name} kind="Status" value={row.status} readOnly={!editable}
    waiting={waiting(row.itemId,'status')} onStep={actions.stepColor} onEdit={actions.setColor}/>}
    <span><span className="condition-label">Status</span> how {name} is · {row.status}</span></div>
   <div className="condition-mark">{plainMarks?<PlainMark kind="Action" name={name} value={row.actionStatus} available={row.actionAvailable}
    waiting={waiting(row.itemId,'day')}/>:<ColorPicker itemId={row.itemId} name={name} kind="Action" value={row.actionStatus}
    available={row.actionAvailable} readOnly={!editable} waiting={waiting(row.itemId,'day')} onStep={actions.stepColor} onEdit={actions.setColor}/>}
    <span><span className="condition-label">Today</span> {row.actionAvailable?meaningWord(row.actionStatus)+' · '+row.actionStatus:'no day open'}</span></div>
   <NotSavedLines row={row}/>
  </section>
  {row.actionStatus==='blue'&&(row.status==='red'||row.status==='yellow')&&
   <p className="done-still">Done today. {name}'s condition is still {row.status}: today's work doesn't change it.</p>}
  <section className="focus" aria-label="Current Focus"><h3>Current Focus</h3><p>{row.currentFocus||'Nothing recorded.'}</p></section>
  <ReflectionField row={row} label={'Reflection and intentions for '+name} autoFocus={address.focus==='reflection'}/>
  <TodayChoices row={row}/>
  {subs.length>0&&<section className="children"><h3>Within {name}</h3>
   <div className="plan-rows">{subs.map(s=><GuidedRow key={s.id} row={s} onOpen={()=>open({screen:'workspace',item:s.itemId})}/>)}</div></section>}
  <ActionBar/>
 </>;
}
