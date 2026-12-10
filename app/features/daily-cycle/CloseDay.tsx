import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {displayDay,type MapRow,type MapView} from '../../data/model';
import {ActionBar,DayHeading,Heading,HISTORY_IN_THE_WAY,closeRows,closedTime,counts,useCycle,useShown,weekday,type Wording} from './DailyCycle';
import {useOutcome} from './DoList';
import {openWording} from './NewDay';
import {NotSavedLines,rowName} from './Plan';

const closeWording:Wording=(code,message)=>
 code==='close_incomplete'?'Close day did not finish. Nothing changed, and the day is still open. Try again.':
 code==='history_layout'?HISTORY_IN_THE_WAY+'close the day.':
 code==='still_open'?'A planned lucket is still red or yellow. Resolve it, then close.':message||undefined;
type Fresh='checking'|'match'|'changed';
const tiles=(n:ReturnType<typeof counts>)=>n.planned+'/'+n.done+'/'+n.open;
const REFUSED='A change was not saved. Check it, then close the day.';
const MOVED='Your tracker changed elsewhere. Check the new numbers, then close the day.';
type Snapshot=ReturnType<ReturnType<typeof useCycle>['actions']['snapshot']>;
/** What Close day does after sending the queue and reading again: `close` only when nothing waits, no refusal is
 *  unseen, the read worked and its counts equal those shown at the tap (`before`, waiting changes included). */
export function closeDecision(before:string,read:MapView|undefined,now:Snapshot):'paused'|'waiting'|'refused'|'unread'|'moved'|'close'{
 if(now.sync?.state==='paused')return 'paused';
 if((now.queued?.length??0)>0)return 'waiting';
 if(now.sync?.notSaved.some(n=>!n.seen))return 'refused';
 if(!read)return 'unread';
 return tiles(counts(read))===before?'close':'moved';
}
const changes=(n:number)=>n===1?'1 change':n+' changes';

function OpenRow({row}:{row:MapRow}){
 const {ask,error,locked}=useOutcome(row),name=rowName(row);
 return <li className="lucket-row close-row" data-code={row.itemId}>
  <span className="row-code">{row.itemId}</span><span className="row-name">{name}</span>
  <span className="close-actions">
   <button type="button" aria-label={'Mark '+row.itemId+' '+name+' done'} aria-disabled={locked||undefined} onClick={()=>void ask('blue')}>Done</button>
   <button type="button" aria-label={row.itemId+' '+name+': not today'} aria-disabled={locked||undefined} onClick={()=>void ask('green')}>Not today</button>
  </span>
  <NotSavedLines row={row}/>{error}
 </li>;
}

/** Close (GUI page 09): planned, done and still-open counts, three checks, then Close day. One tap sends any waiting
 *  changes, checks the fresh rows, then saves the day in History and ends it (S010-AC29). */
export function CloseScreen(){
 const {view,send,offline,busy,unsaved,queued,sync,actions}=useCycle();
 const n=counts(view),open=closeRows(view),day=view.openDay!;
 const [fresh,setFresh]=useState<Fresh>('checking'),[stage,setStage]=useState<{saving?:number;checking?:boolean}>({});
 const [stopped,setStopped]=useState('');
 const shown=useRef(tiles(n));shown.current=tiles(n);
 const reasonId=useId(),historyId=useId();
 useShown(open.map(r=>r.itemId));
 /** A fresh read, after any waiting changes are sent, must give the counts this screen showed before it. */
 async function check(){
  const before=shown.current;
  setFresh('checking');
  try{const read=await actions.refresh();setFresh(read&&tiles(counts(read))===before?'match':'changed')}catch{setFresh('changed')}
 }
 useEffect(()=>{if(!offline)void check()},[offline]);   // on arrival, and on coming back online
 async function reload(){try{await actions.reload()}finally{void check()}}
 // Only refusals not yet shown stop Close: once seen, by Close day itself or in the sync panel, the tracker's value has
 // won and the next attempt checks the fresh rows (S010-AC29).
 const paused=sync?.state==='paused',waiting=queued.length,failed=sync?sync.notSaved.filter(n=>!n.seen).length:unsaved.length;
 const checks:{ok:boolean;waits:boolean;label:string;problem:ReactNode;reason:string}[]=[
  {ok:waiting===0&&failed===0&&!paused,waits:waiting>0&&!paused&&failed===0,label:'Your tracker has every change made today.',
   reason:paused?'Sync is paused. '+changes(waiting)+(waiting===1?' is':' are')+' kept on this device.':changes(failed)+(failed===1?' was':' were')+' not saved.',
   problem:waiting>0&&!paused&&failed===0?changes(waiting)+(waiting===1?' is':' are')+' waiting. Close day sends them first.':paused?<>
    {'Sync is paused. '+changes(waiting)+(waiting===1?' is':' are')+' kept on this device. '}
    <button type="button" className="link-button" onClick={actions.syncNow}>Sync now</button></>:<>
    {changes(failed)+(failed===1?' was':' were')+' not saved. '}<button type="button" className="link-button" onClick={()=>void reload()}>Reload</button></>},
  {ok:fresh==='match',waits:false,label:'The numbers match the Daily tab.',reason:fresh==='checking'?'Checking…':'Your tracker changed elsewhere. Reload to see it.',
   problem:fresh==='changed'?<>{'Your tracker changed elsewhere. Reload to see it. '}<button type="button" className="link-button" onClick={()=>void check()}>Reload</button></>:null},
  {ok:n.unresolved===0,waits:false,label:'Every planned lucket has an outcome.',
   reason:'Resolve the '+n.unresolved+' open lucket'+(n.unresolved===1?'':'s')+' to close the day.',problem:null},
 ];
 const failing=checks.find(c=>!c.ok&&!c.waits);
 const reason=offline?'Closing needs a connection.':failing?.reason;
 /** One tap (S010-AC29, 10's R1 M1): send what waits, read the fresh rows, and close only if the counts this screen
  *  showed at the tap, waiting changes included, are still the tracker's. A refusal or a difference stops this attempt
  *  with the new numbers on screen; the next tap checks again. A paused queue sends nothing. */
 async function closeDay(){
  setStopped('');
  const before=shown.current;
  if(waiting){setStage({saving:waiting});try{await actions.saveNow()}catch{}}
  setStage({checking:true});
  let read;
  try{read=await actions.refresh()}catch{read=undefined}
  setStage({});
  const decision=closeDecision(before,read,actions.snapshot());
  // A pause or changes still waiting are named by check 1.
  if(decision==='refused'){actions.acknowledgeNotSaved();setStopped(REFUSED)}
  else if(decision==='unread')setFresh('changed');
  else if(decision==='moved')setStopped(MOVED);
  else if(decision==='close')await send({event:'close'},null,closeWording);
 }
 const label=stage.saving?'Saving '+changes(stage.saving)+'…':stage.checking?'Checking…':busy?'Saving to History and closing…':'Close day';
 return <>
  <DayHeading prefix="Review "/>
  <dl className="tiles" aria-label={'Planned '+n.planned+', done '+n.done+', still open '+n.open}>
   <div><dt>planned</dt><dd>{n.planned}</dd></div><div><dt>done</dt><dd>{n.done}</dd></div><div><dt>still open</dt><dd>{n.open}</dd></div>
  </dl>
  {n.planned===0&&<p className="empty">Nothing was planned today.</p>}
  <section className="cycle-card checks" aria-labelledby={reasonId+'-checks'}>
   <h3 id={reasonId+'-checks'}>Ready to close?</h3>
   <ul>{checks.map(c=>{
    const checking=c===checks[1]&&fresh==='checking';
    const state=c.ok?'passed':c.waits||checking?'waiting':'not-yet';
    return <li key={c.label} className={state}>
     <span aria-hidden="true">{c.ok?'✓':state==='waiting'?'◷':'✕'}</span>
     <span>{c.ok?'Passed: ':state==='waiting'?'Waiting: ':'Not yet: '}{c.label}{!c.ok&&!checking&&c.problem&&<span className="check-problem"> {c.problem}</span>}</span>
    </li>;
   })}</ul>
   {open.length>0&&<ul className="close-list">{open.map(row=><OpenRow key={row.id} row={row}/>)}</ul>}
  </section>
  <ActionBar reason={reason}
   back={{label:'‹ Back to Do',name:'Back to Do',dark:true,disabled:offline,onClick:()=>void send({event:'back',to:'do'},{screen:'do'})}}
   next={{label,name:'Close day, '+displayDay(day),dark:true,disabled:offline||!!failing||!!stage.saving||!!stage.checking,describedBy:historyId,
    onClick:()=>void closeDay()}}
   note={<>{stopped&&<p className="bar-error" role="alert">{stopped}</p>}<p className="bar-note" id={historyId}>Close day saves today, with its check-in and reflections, in your tracker's History tab, then clears today's Action squares.</p></>}/>
 </>;
}

/** Closed (GUI page 10): when the day closed, and the offer to plan tomorrow now. Close is final, so today is never
 *  offered again. */
export function Closed({closedAt,tomorrow}:{closedAt:string|null;tomorrow:string}){
 const {today,send,busy,offline}=useCycle(),restId=useId(),name=weekday(tomorrow);
 useShown([]);
 return <>
  <Heading className="big-day"><time dateTime={today}>{displayDay(today)}</time></Heading>
  <p className="chip closed">{closedAt?'Closed at '+closedTime(closedAt):'Closed'}</p>
  <p className="history-line">This day is saved in your tracker's History tab.</p>
  <ActionBar reason={offline?'Opening a day needs a connection.':undefined}
   next={{label:busy?'Opening…':'Plan '+displayDay(tomorrow)+' now',dark:true,disabled:offline,describedBy:restId,
    onClick:()=>void send({event:'open',date:tomorrow},{screen:'awareness'},openWording(name))}}
   note={<p className="bar-note" id={restId}>Or rest. After midnight this page shows {name} as a new day.</p>}/>
 </>;
}
