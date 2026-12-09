import {createContext,useContext,useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {displayDay,localDay,opening,phases,type CellColor,type CheckIn,type ColorEdit,type ColorField,type MapRow,
 type MapView,type Phase} from '../../data/model';
import type {CycleMove,Unsaved} from '../../data/client';
import {Avatar,LinkTracker,loadedAt} from '../life-map/LifeMap';
import {NewDay,OlderDayOpen} from './NewDay';
import {Feel,CheckInScreen} from './Feel';
import Plan from './Plan';
import DoList from './DoList';
import {CloseScreen,Closed} from './CloseDay';
import './cycle.css';

// ---- What each phase lists, worked out from the view (UI model page 10, rule 6) ------------------------------------

export const PHASE_NAMES:Record<Phase,string>={feel:'Feel',plan:'Plan',do:'Do',close:'Close'};
/** Red, yellow and green are planned and still open; blue is done; white is not planned (page 29's rule 8). */
export const planned=(color:CellColor)=>color==='red'||color==='yellow'||color==='green'||color==='blue';
/** Buckets and sub-buckets in map order, the order of the Plan tree. Categories are not luckets. */
export const luckets=(view:MapView):MapRow[]=>view.groups.flatMap(g=>g.buckets.flatMap(b=>[b,...b.subBuckets]));
export function counts(view:MapView){
 const n={red:0,yellow:0,green:0,blue:0};
 for(const row of luckets(view))if(planned(row.actionStatus))n[row.actionStatus as keyof typeof n]++;
 return {...n,planned:n.red+n.yellow+n.green+n.blue,done:n.blue,open:n.red+n.yellow+n.green,unresolved:n.red+n.yellow};
}
/** Feel: every red Status, never trimmed. Do: every planned square. Close: only the red and yellow ones (S009-AC18). */
export const feelRows=(view:MapView)=>luckets(view).filter(r=>r.status==='red');
export const doRows=(view:MapView)=>luckets(view).filter(r=>planned(r.actionStatus));
export const closeRows=(view:MapView)=>luckets(view).filter(r=>r.actionStatus==='red'||r.actionStatus==='yellow');
/** Any Day cell other than white, categories included, as the server's `day_has_marks` check sees it. */
export const hasMarks=(view:MapView)=>view.groups.some(g=>[g.category,...luckets({...view,groups:[g]})].some(r=>r.actionStatus!=='white'));
const utcFormat=(options:Intl.DateTimeFormatOptions)=>(day:string)=>
 new Intl.DateTimeFormat('en',{...options,timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
export const shortDay=utcFormat({month:'short',day:'numeric'});
export const weekday=utcFormat({weekday:'long'});
/** The tab's Closed at, in the device's time and 24-hour form. */
export const closedTime=(iso:string)=>new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(iso));
export const OFFLINE_MOVES='Offline · read-only. Moving between steps needs a connection.';
export const HISTORY_IN_THE_WAY='Your tracker\'s History tab already holds rows under other headings. Rename that tab, then ';

// ---- The shared frame: context, heading, steps bar and action bar ------------------------------------------------------

/** The controller actions the screens use: client.ts in the app, stubs in tests. */
export interface CycleActions {
 moveDay:(move:CycleMove)=>Promise<void>;setColor:(edit:ColorEdit)=>Promise<void>;
 stepColor:(itemId:string,field:ColorField,shown:CellColor)=>Promise<boolean>;
 refresh:()=>Promise<MapView|undefined>;reload:()=>Promise<void>;
}
/** A failed move's line: the screen's own wording for a code, or undefined for "Not saved. Your tracker still shows …". */
export type Wording=(code:string|undefined,message:string)=>string|undefined;
export interface CycleContext {
 view:MapView;today:string;offline:boolean;busy:boolean;pending:number;unsaved:Unsaved[];actions:CycleActions;
 send:(move:CycleMove,wording?:Wording)=>Promise<boolean>;error:string;focusTick:number;
 draft:CheckIn|null;setDraft:(draft:CheckIn|null)=>void;
}
const Cycle=createContext<CycleContext|null>(null);
/** Only for tests, to draw one screen with a chosen context; the app gets its context from DailyCycle. */
export const CycleProvider=Cycle.Provider;
export function useCycle(){const cycle=useContext(Cycle);if(!cycle)throw Error('Outside the daily cycle');return cycle}

/** The screen's heading. After a move it takes focus, so a screen reader starts at the new screen (GUI page 01). */
export function Heading({children,day,className}:{children:ReactNode;day?:string|null;className?:string}){
 const {focusTick,today}=useCycle(),ref=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{if(focusTick>0)ref.current?.focus()},[focusTick]);
 return <div className="cycle-heading"><h2 ref={ref} tabIndex={-1} className={className}>{children}</h2>
  {day&&day>today&&<span className="chip">Planned ahead</span>}</div>;
}
export function DayHeading({prefix}:{prefix?:string}){
 const {view}=useCycle(),day=view.openDay!;
 return <Heading day={day} className="day-heading">{prefix}<time dateTime={day}>{displayDay(day)}</time></Heading>;
}
export interface BarButton {label:ReactNode;name?:string;onClick:()=>void;disabled?:boolean;outline?:boolean;describedBy?:string}
/** The sticky bottom bar: a failed move's line, the reason a button is disabled, then Back and Next. A disabled button
 *  stays focusable, with aria-disabled and its reason (GUI page 01). */
export function ActionBar({back,next,reason,note}:{back?:BarButton|'empty';next?:BarButton;reason?:string;note?:ReactNode}){
 const {error,busy}=useCycle(),reasonId=useId();
 const button=(b:BarButton,className:string)=>{
  const off=!!b.disabled||busy;
  const described=[off&&reason?reasonId:'',b.describedBy??''].filter(Boolean).join(' ')||undefined;
  return <button type="button" className={className} aria-label={b.name} aria-disabled={off||undefined} aria-describedby={described}
   onClick={()=>{if(!off)b.onClick()}}>{b.label}</button>;
 };
 return <div className="action-bar">
  {error&&<p className="bar-error" role="alert">{error}</p>}
  {reason&&<p className="bar-reason" id={reasonId}>{reason}</p>}
  <div className="bar-buttons">
   {back==='empty'?<span className="bar-back" aria-hidden="true"/>:back&&button(back,'bar-back')}
   {next&&button(next,'bar-next'+(next.outline?' outline':''))}
  </div>
  {note}
 </div>;
}
function StepsBar({phase,onBack}:{phase:Phase;onBack:(to:Phase)=>void}){
 const {busy,offline}=useCycle(),current=phases.indexOf(phase),off=busy||offline;
 return <nav className="steps-bar" aria-label="Day steps"><ol>{phases.map((step,i)=>{
  const name=PHASE_NAMES[step];
  return <li key={step}>{i<current
   ?<button type="button" className="step visited" aria-label={'Go back to '+name} aria-disabled={off||undefined} onClick={()=>{if(!off)onBack(step)}}>{name}</button>
   :i===current?<button type="button" className="step current" aria-current="step" aria-label={name+', current step'}>{name}</button>
   :<button type="button" className="step later" aria-disabled="true" aria-label={name+', not reached yet'}>{name}</button>}</li>;
 })}</ol></nav>;
}

// ---- The cycle --------------------------------------------------------------------------------------------------------

const SCREEN_NAMES:Record<string,string>={'new-day':'New day','day-closed':'Closed','day-left-open':'New day',
 feel:'Feel','check-in':'Check-in',plan:'Plan',do:'Do',close:'Close'};

/** Picks the screen from the stored day and phase (UI model page 06) and draws it in the shared frame. Every move goes
 *  through `send`, which waits for the tracker: a screen changes only when a read brings a new phase. */
export default function DailyCycle({view,offline,notice,pending=0,unsaved=[],today=localDay(),shareWith,initial,onSignOut,onLink,actions}:{
 view:MapView;offline?:string;notice?:string;pending?:number;unsaved?:Unsaved[];today?:string;shareWith?:string;initial?:string;
 onSignOut:()=>void;onLink:(link:string)=>Promise<void>;actions:CycleActions;
}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[focusTick,setFocusTick]=useState(0),[announce,setAnnounce]=useState('');
 const [feelScreen,setFeelScreen]=useState<'feel'|'check-in'>('feel'),[draft,setDraft]=useState<CheckIn|null>(null);
 const [oldShown,setOldShown]=useState<string|null>(null),[menu,setMenu]=useState(false),[linking,setLinking]=useState(false);
 const readOnly=!!offline,where=opening(view,today);
 // "Go back to it" shows an older open day at its stored phase until the next load asks again (GUI page 04).
 const phase:Phase|null=where.view==='resume'||where.view==='planned-ahead'||(where.view==='day-left-open'&&oldShown===where.day)?where.phase:null;
 const screen=phase==='feel'?feelScreen:phase??where.view;
 const first=useRef(true);
 useEffect(()=>{
  setError('');
  if(first.current){first.current=false;return}
  setFocusTick(t=>t+1);setAnnounce(SCREEN_NAMES[screen]);
 },[screen,view.openDay]);
 useEffect(()=>{setDraft(null)},[view.openDay]);
 async function send(move:CycleMove,wording?:Wording){
  if(busy||readOnly)return false;
  const shows=phase?PHASE_NAMES[phase]:'New day';
  setBusy(true);setError('');
  try{await actions.moveDay(move);return true}
  catch(e){
   const code=(e as {code?:string}).code,message=e instanceof Error?e.message:'';
   // A 409 changed already shows the stored phase with its notice; nothing more to say here. A move the server could
   // not confirm may have landed, so its own message says so rather than "Not saved" (S009-AC04, GUI page 03).
   if(code==='unconfirmed'||code==='offline')setError(message);
   else if(code!=='changed')setError(wording?.(code,message)??'Not saved. Your tracker still shows '+shows+'. Try again.');
   return false;
  }finally{setBusy(false)}
 }
 let body:ReactNode;
 if(where.view==='new-day')body=<NewDay day={where.day}/>;
 else if(where.view==='day-closed')body=<Closed closedAt={where.closedAt} tomorrow={where.tomorrow}/>;
 else if(where.view==='day-left-open'&&!phase)
  body=<OlderDayOpen day={where.day} daysAgo={where.daysAgo} phase={where.phase} onShown={()=>setOldShown(where.day)}/>;
 else if(phase==='feel')body=feelScreen==='feel'?<Feel onCheckIn={()=>setFeelScreen('check-in')}/>:<CheckInScreen onBack={()=>setFeelScreen('feel')}/>;
 else if(phase==='plan')body=<Plan onBack={()=>{setFeelScreen('check-in');void send({event:'back',to:'feel'})}}/>;
 else if(phase==='do')body=<DoList/>;
 else body=<CloseScreen/>;
 const context:CycleContext={view,today,offline:readOnly,busy,pending,unsaved,actions,send,error,focusTick,draft,setDraft};
 return <Cycle.Provider value={context}><section className="daily-cycle" aria-busy={busy||undefined}>
  <header className="compact-header"><h1>LifeBuckets</h1>
   <Avatar initial={initial} aria-expanded={menu} aria-controls="account-panel" onClick={()=>setMenu(!menu)}/></header>
  {menu&&<div className="account-panel" id="account-panel">
   <button className="plain-button" disabled={readOnly} onClick={()=>setLinking(true)}>Link a different tracker</button>
   <button className="plain-button" onClick={onSignOut}>Sign out and clear this device</button>
  </div>}
  {linking&&!readOnly&&<LinkTracker shareWith={shareWith} onLink={async link=>{await onLink(link);setLinking(false)}} onCancel={()=>setLinking(false)}/>}
  {phase&&<StepsBar phase={phase} onBack={to=>{if(to==='feel')setFeelScreen('feel');void send({event:'back',to})}}/>}
  {offline&&<p className="notice" role="status">Offline · loaded {loadedAt(offline)} · read-only</p>}
  {notice&&<p className="notice" role="status">{notice}</p>}
  {where.view==='day-left-open'&&phase&&<OlderNote day={where.day} daysAgo={where.daysAgo} phase={phase}/>}
  <div className="cycle-screen" data-screen={screen}>{body}</div>
  <p className="sr-only" aria-live="polite">{announce}</p>
 </section></Cycle.Provider>;
}
/** Under the steps bar while an older open day is shown: how old it is, and Review and close (GUI page 04). */
function OlderNote({day,daysAgo,phase}:{day:string;daysAgo:number;phase:Phase}){
 const {send,offline,busy}=useCycle();
 return <div className="notice older-note" role="status">
  <p>{displayDay(day)} is still open, {daysAgo===1?'1 day':daysAgo+' days'} ago. Close it to start today.</p>
  {phase!=='close'&&<button type="button" className="plain-button" aria-disabled={offline||busy||undefined}
   onClick={()=>{if(!offline&&!busy)void send({event:'review'},()=>shortDay(day)+' did not move to Close. Try again.')}}>Review and close</button>}
 </div>;
}
