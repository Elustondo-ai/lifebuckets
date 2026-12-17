import {useEffect,useRef} from 'react';
import {MAX_NOTE,measures,type CheckIn,type Measure} from '../../data/model';
import {ActionBar,Heading,useCycle,useShown,useVoiceSetter} from './DailyCycle';
import DictationField from './DictationField';

const NO_ANSWERS:CheckIn={energy:null,mood:null,stress:null,motivation:null,note:null};
/** The four measures in order, with their ends (GUI page 06). */
export const MEASURES:Record<Measure,{name:string;low:string;high:string}>={energy:{name:'Energy',low:'Exhausted',high:'Energized'},
 mood:{name:'Mood',low:'Sad',high:'Happy'},stress:{name:'Stress',low:'Calm',high:'Very stressed'},
 motivation:{name:'Motivation',low:'None',high:'Very motivated'}};

/** One optional measure: Not set until touched, then a 0 to 10 slider with a clear button. A tap, Enter or an arrow
 *  sets it to 5 and focuses the slider; clearing unsets it and focuses its button again. Voice names it
 *  `check-in.{measure}` and sets its value as the slider or the clear button would (SPRINT-015, catalog page 02). */
function Slider({measure,value,disabled,onChange}:{measure:Measure;value:number|null;disabled:boolean;onChange:(v:number|null)=>void}){
 const {name,low,high}=MEASURES[measure],range=useRef<HTMLInputElement>(null),button=useRef<HTMLButtonElement>(null);
 const was=useRef(value),control='check-in.'+measure;
 useVoiceSetter(control,v=>onChange(v as number|null));
 const hook={'data-control':control,'data-value':value??'','data-label':name,'data-disabled':disabled||undefined};
 useEffect(()=>{
  if(was.current===null&&value!==null)range.current?.focus();
  if(was.current!==null&&value===null)button.current?.focus();
  was.current=value;
 },[value]);
 if(value===null)return <button ref={button} type="button" className="measure-unset" aria-label={name+', not set'} aria-disabled={disabled||undefined} {...hook}
  onClick={()=>{if(!disabled)onChange(5)}}
  onKeyDown={e=>{if(!disabled&&e.key.startsWith('Arrow')){e.preventDefault();onChange(5)}}}>
  <span>{name} · Not set</span><span className="tap-to-set">Tap to set</span></button>;
 return <div className="measure-set" {...hook}>
  <div className="measure-head"><span>{name}</span><output>{value} of 10</output></div>
  <div className="measure-row">
   <input ref={range} type="range" min={0} max={10} step={1} value={value} disabled={disabled} aria-label={name}
    aria-valuetext={value+' of 10'} onChange={e=>onChange(Number(e.target.value))}/>
   <button type="button" className="measure-clear" aria-label={'Clear '+name} disabled={disabled} onClick={()=>onChange(null)}>×</button>
  </div>
  <div className="measure-ends" aria-hidden="true"><span>{low}</span><span>{high}</span></div>
 </div>;
}
/** Feel (GUI page 06): how the user arrives today. Four optional sliders and a note, typed or dictated; nothing has to
 *  be answered. Start planning sends them with `next`, into the tracker's rows 8 to 12. */
export default function CheckInScreen(){
 const {view,draft,setDraft,send,busy,offline,go,assistant}=useCycle();
 const answers=draft??view.cycle.checkIn??NO_ANSWERS;
 const stored=view.cycle.checkIn??NO_ANSWERS;
 // From the draft as it is when the change lands, so several voice steps in a row each keep the others (SPRINT-015).
 const change=(next:Partial<CheckIn>)=>setDraft(d=>({...(d??stored),...next}));
 useShown([]);
 useVoiceSetter('check-in.note',text=>change({note:(text as string)||null}));
 function start(){
  const note=answers.note?.trim()?answers.note:null;
  void send({event:'next',checkIn:{...answers,note}},{screen:'overview'},()=>'Your check-in was not saved. Try again.');
 }
 return <>
  <Heading>How am I arriving today?</Heading>
  <p className="intro">Set only what fits; words or voice alone are enough. Not set means not answered.</p>
  <div className="check-in">
   {measures.map(m=><Slider key={m} measure={m} value={answers[m]} disabled={busy} onChange={v=>change({[m]:v})}/>)}
   <div className="voice-field" data-control="check-in.note" data-value={answers.note??''} data-label="Note" data-disabled={busy||undefined}>
    <DictationField label="In your own words" value={answers.note??''} maxLength={MAX_NOTE} rows={3} disabled={busy}
     counterFrom={250} recordingAllowed={assistant} help="The small microphone types into this field. It is saved with your check-in."
     onChange={text=>change({note:text||null})}/></div>
  </div>
  <ActionBar reason={offline?'Saving a check-in needs a connection.':undefined}
   back={{label:'‹ Awareness',name:'Back to Awareness',control:'check-in.back',onClick:()=>go({screen:'awareness'})}}
   next={{label:busy?'Saving…':'Start planning',name:'Start planning',dark:true,disabled:offline,control:'check-in.start-planning',onClick:start}}/>
 </>;
}
