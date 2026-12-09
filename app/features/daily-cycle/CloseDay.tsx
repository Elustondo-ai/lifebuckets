import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {displayDay,type MapRow} from '../../data/model';
import {ActionBar,DayHeading,Heading,HISTORY_IN_THE_WAY,closeRows,closedTime,counts,useCycle,weekday,type Wording} from './DailyCycle';
import {useOutcome} from './DoList';
import {openWording} from './NewDay';

const closeWording:Wording=(code,message)=>
 code==='close_incomplete'?'Close day did not finish. Nothing changed, and the day is still open. Try again.':
 code==='history_layout'?HISTORY_IN_THE_WAY+'close the day.':
 code==='still_open'?'A planned lucket is still red or yellow. Resolve it, then close.':message||undefined;
type Fresh='checking'|'match'|'changed';
const tiles=(n:ReturnType<typeof counts>)=>n.planned+'/'+n.done+'/'+n.open;

function OpenRow({row,onSaved}:{row:MapRow;onSaved:()=>void}){
 const {busy,ask,error,locked}=useOutcome(row);
 const choose=async(color:'blue'|'green')=>{await ask(color);onSaved()};
 return <li className="lucket-row close-row" data-code={row.itemId}>
  <span className="row-code">{row.itemId}</span><span className="row-name">{row.name}</span>
  <span className="close-actions">
   <button type="button" className={busy?'busy':undefined} aria-label={'Mark '+row.itemId+' '+row.name+' done'} aria-busy={busy||undefined}
    aria-disabled={locked||undefined} onClick={()=>void choose('blue')}>Done</button>
   <button type="button" aria-label={row.itemId+' '+row.name+': not today'} aria-disabled={locked||undefined}
    onClick={()=>void choose('green')}>Not today</button>
  </span>
  {error}
 </li>;
}

/** Close (GUI page 09): planned, done and still-open counts, three checks, then Close day, which saves the day in the
 *  History tab and ends it in one request. Close day is enabled only when every check passes (S009-AC09). */
export function CloseScreen(){
 const {view,send,offline,busy,pending,unsaved,actions}=useCycle();
 const n=counts(view),open=closeRows(view),day=view.openDay!;
 const [fresh,setFresh]=useState<Fresh>('checking');
 const shown=useRef(tiles(n));shown.current=tiles(n);
 const reasonId=useId(),historyId=useId();
 /** A fresh read must give the counts this screen showed before it. */
 async function check(){
  const before=shown.current;
  setFresh('checking');
  try{const read=await actions.refresh();setFresh(read&&tiles(counts(read))===before?'match':'changed')}catch{setFresh('changed')}
 }
 useEffect(()=>{if(!offline)void check()},[offline]);   // on arrival, and on coming back online
 async function tryAgain(){try{await actions.reload()}finally{setFresh('match')}}
 // A write is followed by its own read, so the counts on screen are fresh again once it is answered.
 const saved=()=>setFresh('match');
 const failedCount=unsaved.length;
 const checks:{ok:boolean;checking:boolean;label:string;problem:ReactNode;reason:string}[]=[
  {ok:pending===0&&failedCount===0,checking:pending>0,label:'Your tracker has every change made today.',
   reason:(failedCount===1?'1 change was':failedCount+' changes were')+' not saved. Try again.',
   problem:<>{(failedCount===1?'1 change was':failedCount+' changes were')+' not saved. '}<button type="button" className="link-button" onClick={()=>void tryAgain()}>Try again</button></>},
  {ok:fresh==='match',checking:fresh==='checking',label:'The numbers match the Daily tab.',
   reason:'Your tracker changed elsewhere. Reload to see it.',
   problem:<>{'Your tracker changed elsewhere. Reload to see it. '}<button type="button" className="link-button" onClick={()=>void check()}>Reload</button></>},
  {ok:n.unresolved===0,checking:false,label:'Every planned lucket has an outcome.',
   reason:'Resolve the '+n.unresolved+' open lucket'+(n.unresolved===1?'':'s')+' to close the day.',problem:null},
 ];
 const failing=checks.find(c=>!c.ok);
 const reason=offline?'Closing needs a connection.':failing?(failing.checking?'Checking…':failing.reason):undefined;
 return <>
  <DayHeading prefix="Review "/>
  <dl className="tiles" aria-label={'Planned '+n.planned+', done '+n.done+', still open '+n.open}>
   <div><dt>planned</dt><dd>{n.planned}</dd></div><div><dt>done</dt><dd>{n.done}</dd></div><div><dt>still open</dt><dd>{n.open}</dd></div>
  </dl>
  {n.planned===0&&<p className="empty">Nothing was planned today.</p>}
  <section className="cycle-card checks" aria-labelledby={reasonId+'-checks'}>
   <h3 id={reasonId+'-checks'}>Ready to close?</h3>
   <ul>{checks.map(c=><li key={c.label} className={c.ok?'passed':c.checking?'checking':'not-yet'}>
    <span aria-hidden="true">{c.ok?'✓':c.checking?'…':'✕'}</span>
    <span>{c.ok?'Passed: ':c.checking?'Checking… ':'Not yet: '}{c.label}{!c.ok&&!c.checking&&c.problem&&<span className="check-problem"> {c.problem}</span>}</span>
   </li>)}</ul>
   {open.length>0&&<ul className="close-list">{open.map(row=><OpenRow key={row.id} row={row} onSaved={saved}/>)}</ul>}
  </section>
  <ActionBar reason={reason}
   back={{label:'← Back',name:'Back to Do',disabled:offline,onClick:()=>void send({event:'back',to:'do'})}}
   next={{label:busy?'Saving to History and closing…':'Close '+displayDay(day),disabled:offline||!!failing,describedBy:historyId,
    onClick:()=>void send({event:'close'},closeWording)}}
   note={<p className="bar-note" id={historyId}>Close day saves today in your tracker's History tab, then clears today's Action squares.</p>}/>
 </>;
}

/** Closed (GUI page 10): when the day closed, and the offer to plan tomorrow now. Close is final, so today is never
 *  offered again. */
export function Closed({closedAt,tomorrow}:{closedAt:string|null;tomorrow:string}){
 const {today,send,busy,offline}=useCycle(),restId=useId(),name=weekday(tomorrow);
 return <>
  <Heading className="big-day"><time dateTime={today}>{displayDay(today)}</time></Heading>
  <p className="chip closed">{closedAt?'Closed at '+closedTime(closedAt):'Closed'}</p>
  <p className="history-line">This day is saved in your tracker's History tab.</p>
  <ActionBar reason={offline?'Opening a day needs a connection.':undefined}
   next={{label:busy?'Opening…':'Plan '+displayDay(tomorrow)+' now',outline:true,disabled:offline,describedBy:restId,
    onClick:()=>void send({event:'open',date:tomorrow},openWording(name))}}
   note={<p className="bar-note" id={restId}>Or rest. After midnight this page shows {name} as a new day.</p>}/>
 </>;
}
