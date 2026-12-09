import {useId} from 'react';
import {moods,MAX_NOTE,type CheckIn,type Mood} from '../../data/model';
import {ActionBar,DayHeading,Heading,OFFLINE_MOVES,feelRows,hasMarks,useCycle} from './DailyCycle';

/** Feel (GUI page 05): every lucket with a red Status, read-only and never trimmed, before the check-in. */
export function Feel({onCheckIn}:{onCheckIn:()=>void}){
 const {view,send,offline}=useCycle(),rows=feelRows(view),id=useId();
 // Cancel undoes the opening, so it is offered only while no Day cell holds a color (UI model T6).
 const back=hasMarks(view)?'empty' as const:{label:'← Back',name:'Back to New day; today will not be open',disabled:offline,
  onClick:()=>void send({event:'cancel'},code=>code==='day_has_marks'?'This day already has marks. Close it instead.':undefined)};
 return <>
  <DayHeading/>
  <section className="cycle-card urgent" aria-labelledby={id}>
   <h3 id={id}>Urgent in your tracker</h3>
   {rows.length===0?<p className="empty">Nothing is red in your tracker.</p>:
    <ul className="cycle-list">{rows.map(row=><li key={row.id} className="lucket-row cycle-row" data-code={row.itemId}>
     <span aria-hidden="true" className="indicator circle red"/><span className="row-code">{row.itemId}</span>
     <span className="row-name">{row.name}<span className="sr-only">, Status red</span></span>
    </li>)}</ul>}
  </section>
  <ActionBar reason={offline?OFFLINE_MOVES:undefined} back={back}
   next={{label:'Next: Check in →',name:'Next: Check in',onClick:onCheckIn}}/>
 </>;
}

const NO_ANSWERS:CheckIn={energy:null,moods:[],note:null};
/** The check-in (GUI page 06), part of Feel. Choices stay on the screen until Next sends them with the move to Plan;
 *  the saved answers are what the tracker holds (LifeBuckets rows 8 to 10). */
export function CheckInScreen({onBack}:{onBack:()=>void}){
 const {view,send,offline,busy,draft,setDraft}=useCycle();
 const answers=draft??view.cycle.checkIn??NO_ANSWERS,locked=offline||busy;
 const change=(next:Partial<CheckIn>)=>{if(!locked)setDraft({...answers,...next})};
 const toggle=(mood:Mood)=>change({moods:answers.moods.includes(mood)?answers.moods.filter(m=>m!==mood):[...answers.moods,mood]});
 async function next(){
  const note=answers.note?.trim()||null;
  const checkIn={energy:answers.energy,moods:moods.filter(m=>answers.moods.includes(m)),note};
  if(await send({event:'next',checkIn},()=>'Your check-in was not saved. Try again.'))setDraft(null);
 }
 return <>
  <Heading>How are you today?</Heading>
  <div className="check-in">
   <div className="check-field">
    <span className="field-label" aria-hidden="true">Energy</span>
    <div className="energy-scale" role="radiogroup" aria-label="Energy, from 1 drained to 5 full of energy">
     {[1,2,3,4,5].map(n=><button key={n} type="button" role="radio" aria-checked={answers.energy===n}
      aria-label={n===1?'1, drained':n===5?'5, full of energy':String(n)} aria-disabled={locked||undefined}
      onClick={()=>change({energy:answers.energy===n?null:n})}>{n}</button>)}
    </div>
    <div className="energy-ends" aria-hidden="true"><span>Drained</span><span>Full of energy</span></div>
   </div>
   <div className="check-field" role="group" aria-label="Mood">
    <span className="field-label" aria-hidden="true">Mood · pick any</span>
    <div className="mood-chips">{moods.map(mood=><button key={mood} type="button" aria-pressed={answers.moods.includes(mood)}
     aria-disabled={locked||undefined} onClick={()=>toggle(mood)}>{mood}</button>)}</div>
   </div>
   <label className="check-field">Anything weighing on you? (optional)
    <textarea rows={3} maxLength={MAX_NOTE} placeholder="A few words…" value={answers.note??''} disabled={locked}
     onChange={e=>change({note:e.target.value})}/></label>
  </div>
  <ActionBar reason={offline?'Saving a check-in needs a connection.':undefined}
   back={{label:'← Back',name:'Back to Feel',onClick:onBack}}
   next={{label:busy?'Saving…':'Next: Plan →',name:'Next: Plan',disabled:offline,onClick:()=>void next()}}/>
 </>;
}
