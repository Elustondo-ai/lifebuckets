import {displayDay,type Phase} from '../../data/model';
import {ActionBar,Heading,HISTORY_IN_THE_WAY,shortDay,useCycle,type Wording} from './DailyCycle';

/** A failed `open`, worded as GUI pages 03 and 10 say. `what` is "Today" or the weekday being opened. */
export const openWording=(what:string):Wording=>(code,message)=>
 code==='history_layout'?HISTORY_IN_THE_WAY+'open the day.':code==='already_closed'?'That day is already closed.':
 code==='unconfirmed'||code==='invalid_date'||code==='offline'?message:what+' did not open. Try again.';

/** New day (GUI page 03): today's date, its state, and Open today, the only way a day opens. No map. */
export function NewDay({day}:{day:string}){
 const {send,busy,offline}=useCycle();
 return <>
  <Heading className="big-day"><time dateTime={day}>{displayDay(day)}</time></Heading>
  <p className="chip">New day · not open yet</p>
  <ActionBar reason={offline?'Opening a day needs a connection.':undefined} next={{label:busy?'Opening…':'Open today →',
   name:'Open today, '+displayDay(day),disabled:offline,onClick:()=>void send({event:'open',date:day},openWording('Today'))}}/>
 </>;
}

/** New day while an older day is still open (GUI page 04). Today cannot open until that day is closed. */
export function OlderDayOpen({day,daysAgo,phase,onShown}:{day:string;daysAgo:number;phase:Phase;onShown:()=>void}){
 const {send,offline,today}=useCycle(),long=displayDay(day),short=shortDay(day);
 async function review(){
  if(phase==='close'){onShown();return}   // already at Close: only show it
  if(await send({event:'review'},()=>short+' did not move to Close. Try again.'))onShown();
 }
 return <>
  <Heading className="big-day"><time dateTime={today}>{displayDay(today)}</time></Heading>
  <p className="chip">New day · not open yet</p>
  <section className="cycle-card older-card" aria-label={long+' is still open'}>
   <p><strong>{long} is still open.</strong> {daysAgo===1?'That was yesterday.':'That was '+daysAgo+' days ago.'}</p>
   <p>Close it first, then open today.</p>
  </section>
  <ActionBar reason={offline?'Closing needs a connection.':undefined}
   back={{label:'← '+short,name:'Go back to '+long,onClick:onShown}}
   next={{label:'Review and close '+short+' →',name:'Review and close '+long,disabled:offline,onClick:()=>void review()}}/>
 </>;
}
