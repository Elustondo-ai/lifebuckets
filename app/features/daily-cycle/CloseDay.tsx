import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {displayDay,type MapView} from '../../data/model';
import {ActionBar,DayHeading,Heading,closeRows,closedTime,counts,luckets,useCycle,useShown,weekday,type Wording} from './DailyCycle';
import {openWording} from './NewDay';
import {NotSavedLines,rowName} from './Plan';
import {TodayChoices} from './Workspace';

/** A copy that failed its check stays in History, renamed: `kept` is `[{id, name}]` (3e2e49f), the name already
 *  "(not verified) …". Without a name, the wording still says how it is marked. */
export const COPY_NOT_CHECKED='Your day is still open. The copy couldn’t be checked. LifeBuckets kept it in History, marked "(not verified)", and the next try makes a new one.';
export function copyNotChecked(kept:unknown):string|undefined{
 if(!Array.isArray(kept)||kept.length===0)return undefined;
 const name=(kept.at(-1) as {name?:unknown}|null)?.name;
 return typeof name==='string'&&name.trim()?'Your day is still open. The copy couldn’t be checked. LifeBuckets kept it in History as "'+name.trim()+'", and the next try makes a new one.':COPY_NOT_CHECKED;
}
export const closeWording:Wording=(code,message,detail)=>(code==='copy_failed'?copyNotChecked(detail?.kept):undefined)??({
 copy_failed:'Your day is still open. The copy couldn’t be saved.',
 grant_ended:'Your day is still open. Google Drive needs your approval again, so the copy couldn’t be saved.',
 changed_during_close:'Your tracker changed while closing, so nothing was reset. Review it and close again. Its copies stay in History, marked "(not verified)".',
 close_in_progress:'This day is being closed in another tab or device.',
 still_open:'A planned lucket is still red or yellow. Resolve it, then close.',
 storage_full:'This browser is out of space, so the day wasn’t saved or cleared. Your day is still open.',
 tracker_too_new:'Your tracker was saved by a newer version of LifeBuckets. Reload to get it.',
 close_incomplete:'Close day did not finish. Nothing changed, and the day is still open. Try again.'} as Record<string,string>)[code??'']??(message||undefined);
type Fresh='checking'|'match'|'changed';
/** The five tiles, as one string, so a fresh read can be compared with what the screen showed. */
const tiles=(n:ReturnType<typeof counts>)=>[n.planned,n.done,n.underControl,n.notToday,n.toResolve].join('/');
const REFUSED='A change was not saved. Check it, then close the day.';
const MOVED='Your tracker changed elsewhere. Check the new numbers, then close the day.';
const changes=(n:number)=>n===1?'1 change':n+' changes';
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

/** Close (GUI pages 09 and 29): how the planned luckets ended, three checks, then Close day. One tap sends any waiting
 *  changes, checks the fresh rows, then saves the day: a verified copy in Drive, or a snapshot in this browser. The
 *  rows to resolve keep their place after a choice, so it can be changed back. */
export function CloseScreen(){
 const {view,send,offline,busy,unsaved,queued,sync,actions,mode,registration,driveApproval}=useCycle();
 const n=counts(view),day=view.openDay!,local=mode==='local';
 // Every item that was red or yellow on arriving stays listed, and any that turns red or yellow later joins it.
 const [listed]=useState(()=>new Set(closeRows(view).map(r=>r.itemId)));
 const rows=luckets(view).filter(r=>listed.has(r.itemId)||r.actionStatus==='red'||r.actionStatus==='yellow');
 const [fresh,setFresh]=useState<Fresh>('checking'),[stage,setStage]=useState<{saving?:number;copying?:boolean;slow?:boolean}>({});
 const [stopped,setStopped]=useState('');
 const shown=useRef(tiles(n));shown.current=tiles(n);
 const reasonId=useId(),historyId=useId();
 useShown(rows.map(r=>r.itemId));
 async function check(){
  const before=shown.current;
  setFresh('checking');
  try{const read=await actions.refresh();setFresh(read&&tiles(counts(read))===before?'match':'changed')}catch{setFresh('changed')}
 }
 useEffect(()=>{if(!offline)void check()},[offline]);
 async function reload(){try{await actions.reload()}finally{void check()}}
 const paused=sync?.state==='paused',waiting=queued.length,failed=sync?sync.notSaved.filter(x=>!x.seen).length:unsaved.length;
 const checks:{ok:boolean;waits:boolean;label:string;problem:ReactNode;reason:string}[]=[
  {ok:waiting===0&&failed===0&&!paused,waits:waiting>0&&!paused&&failed===0,label:'Your tracker has every change made today.',
   reason:paused?'Sync is paused. '+changes(waiting)+(waiting===1?' is':' are')+' kept on this device.':changes(failed)+(failed===1?' was':' were')+' not saved.',
   problem:waiting>0&&!paused&&failed===0?changes(waiting)+(waiting===1?' is':' are')+' waiting. Close day sends them first.':paused?<>
    {'Sync is paused. '+changes(waiting)+(waiting===1?' is':' are')+' kept on this device. '}
    <button type="button" className="link-button" data-control="frame.sync-now" onClick={actions.syncNow}>Sync now</button></>:<>
    {changes(failed)+(failed===1?' was':' were')+' not saved. '}<button type="button" className="link-button" data-control="close.reload"
     onClick={()=>void reload()}>Reload</button></>},
  {ok:fresh==='match',waits:false,label:'The numbers match your tracker.',reason:fresh==='checking'?'Checking…':'Your tracker changed elsewhere. Reload to see it.',
   problem:fresh==='changed'?<>{'Your tracker changed elsewhere. Reload to see it. '}<button type="button" className="link-button" data-control="close.reload"
    onClick={()=>void check()}>Reload</button></>:null},
  {ok:n.toResolve===0,waits:false,label:'Every planned lucket has an outcome.',
   reason:n.toResolve+' to resolve. Choose Done or Not today for each to close the day.',problem:null},
 ];
 const failing=checks.find(c=>!c.ok&&!c.waits);
 const reason=driveApproval?'Reconnect Google to close the day.':offline?'Closing needs a connection.':failing?.reason;
 async function closeDay(){
  setStopped('');
  const before=shown.current;
  if(waiting){setStage({saving:waiting});try{await actions.saveNow()}catch{}}
  setStage({copying:true});
  const slow=setTimeout(()=>setStage(s=>s.copying?{...s,slow:true}:s),10_000);
  try{
   let read;
   try{read=await actions.refresh()}catch{read=undefined}
   const decision=closeDecision(before,read,actions.snapshot());
   if(decision==='refused'){actions.acknowledgeNotSaved();setStopped(REFUSED)}
   else if(decision==='unread')setFresh('changed');
   else if(decision==='moved')setStopped(MOVED);
   else if(decision==='close')await send({event:'close'},null,closeWording);
  }finally{clearTimeout(slow);setStage({})}
 }
 const label=stage.saving?'Saving your changes…':stage.copying?(local?'Saving the day in this browser…':stage.slow?'Still closing… This can take a minute.':'Saving a copy of your day…'):'Close day';
 const tileText=[['planned',n.planned],['done',n.done],['under control',n.underControl],['not today',n.notToday],['to resolve',n.toResolve]] as const;
 return <>
  <DayHeading prefix="Review "/>
  <dl className="tiles five" aria-label={'Planned '+n.planned+', done '+n.done+', under control '+n.underControl+', not today '+n.notToday+', to resolve '+n.toResolve}>
   {tileText.map(([word,value])=><div key={word}><dt>{word}</dt><dd>{value}</dd></div>)}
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
   {rows.length>0&&<ul className="close-list">{rows.map(row=><li key={row.id} className="lucket-row close-row" data-code={row.itemId}>
    <span className="row-code">{row.itemId}</span><span className="row-name">{rowName(row)}</span>
    <TodayChoices row={row} notToday/><NotSavedLines row={row}/></li>)}</ul>}
  </section>
  <ActionBar reason={reason}
   back={{label:'‹ Back to Do',name:'Back to Do',dark:true,disabled:offline,control:'close.back-to-do',onClick:()=>void send({event:'back',to:'do'},{screen:'do'})}}
   next={{label:busy&&!stage.copying?(local?'Clearing today…':'Saving a copy of your day…'):label,name:'Close day, '+displayDay(day),dark:true,
    control:'close.close-day',ask:displayDay(day),
    disabled:offline||!!driveApproval||!!failing||!!stage.saving||!!stage.copying,describedBy:historyId,onClick:()=>void closeDay()}}
   note={<>{stopped&&<p className="bar-error" role="alert">{stopped}</p>}
    <p className="bar-note" id={historyId}>{local?'Close day saves today in this browser, then clears today’s Action squares.':
     'Close day saves a copy of your whole tracker in the History folder in your Google Drive, then clears today’s Action squares.'}
     {registration?.state==='linked_no_folder'?' First, you’ll choose where saved days go.':''}</p>
    {!local&&<p className="bar-note risk-line">Avoid editing your tracker in Google Sheets while Close day runs.</p>}</>}/>
 </>;
}

/** Closed (GUI page 10): when the day closed, where it was saved, and the offer to plan tomorrow now. Close is final,
 *  so today is never offered again. */
export function Closed({closedAt,tomorrow}:{closedAt:string|null;tomorrow:string}){
 const {today,send,busy,offline,closedCopy,localClosed,mode}=useCycle(),restId=useId(),name=weekday(tomorrow);
 useShown([]);
 return <>
  <Heading className="big-day"><time dateTime={today}>{displayDay(today)}</time></Heading>
  <p className="chip closed">{closedAt?'Closed at '+closedTime(closedAt):'Closed'}</p>
  {mode==='local'||localClosed?<p className="history-line">Saved in this browser.</p>:
   closedCopy?<p className="history-line">Saved to History as {closedCopy.name}</p>:null}
  <ActionBar reason={offline?'Opening a day needs a connection.':undefined}
   next={{label:busy?'Opening…':'Plan '+displayDay(tomorrow)+' now',dark:true,disabled:offline,describedBy:restId,control:'closed.plan-tomorrow',
    onClick:()=>void send({event:'open',date:tomorrow},{screen:'awareness'},openWording(name))}}
   note={<p className="bar-note" id={restId}>Or rest. After midnight this page shows {name} as a new day.</p>}/>
 </>;
}
