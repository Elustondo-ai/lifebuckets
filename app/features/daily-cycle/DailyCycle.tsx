import {createContext,useCallback,useContext,useEffect,useId,useMemo,useRef,useState,type Dispatch,type ReactNode,type SetStateAction} from 'react';
import {displayDay,localDay,opening,phases,type CellColor,type CheckIn,type ColorEdit,type ColorField,type MapRow,
 type MapView,type Phase} from '../../data/model';
import type {CycleMove,Queued,Unsaved} from '../../data/client';
import type {ChangeField,SyncStatus} from '../../data/queue';
import {Avatar,LinkTracker} from '../life-map/LifeMap';
import LifeMap from '../life-map/LifeMap';
import {NewDay,OlderDayOpen} from './NewDay';
import Awareness from './Awareness';
import CheckInScreen from './Feel';
import Overview from './Overview';
import PlanAtoG from './PlanAtoG';
import Thinking,{selectedRows} from './Thinking';
import Workspace from './Workspace';
import DoList from './DoList';
import {CloseScreen,Closed} from './CloseDay';
import Menu,{menuScreens} from './Menu';
import SyncChip,{SyncBanners} from './SyncChip';
import {AssistantSheet} from './AssistantBar';
import CommandBar from './CommandBar';
import type {AskRequest} from '../../data/assistant';
import type {Change} from '../../data/commands';
import {categoryLabel,findRow,rowName} from './Plan';
import {ColorKey} from './Overview';
import {dayCounts} from '../../data/model';
import type {Registration} from '../../data/registration';
import type {UploadProgress,SetupAnswer} from '../../data/drive';
import AccountMenu from '../account/AccountMenu';
import ConnectDrive,{type DriveActions} from '../account/ConnectDrive';
import ConnectFolder from '../account/ConnectFolder';
import CloseAccount,{type CloseActions,type ClosedAccount} from '../account/CloseAccount';
import {LocalNotice,StorageFull,saveFile} from '../account/LocalNotice';
import {DriveApprovalBand,UploadBand} from '../account/DriveApproval';
import './cycle.css';

// ---- What each phase lists, worked out from the view (UI model page 10, rule 6) ------------------------------------

/** The four groups of the steps bar (GUI page 01). The stored phase `feel` is shown as Opening. */
export const PHASE_NAMES:Record<Phase,string>={feel:'Opening',plan:'Plan',do:'Do',close:'Close'};
/** Red, yellow and green are planned and still open; blue is done; white is not planned (page 29's rule 8). */
export const planned=(color:CellColor)=>color==='red'||color==='yellow'||color==='green'||color==='blue';
/** Buckets and sub-buckets in map order. Categories are not luckets. */
export const luckets=(view:MapView):MapRow[]=>view.groups.flatMap(g=>g.buckets.flatMap(b=>[b,...b.subBuckets]));
/** The day's counts (UI model page 20, S012-AC08): each planned item once, from its square and outcome, never from
 *  color alone. A white Not today square is planned. `open` is what Close still shows as to resolve or under control. */
export function counts(view:MapView){
 const n={red:0,yellow:0,green:0,blue:0};let subs=0;
 const rows=luckets(view);
 for(const row of rows)if(planned(row.actionStatus)){n[row.actionStatus as keyof typeof n]++;if(row.level==='sub-bucket')subs++}
 const day=dayCounts(rows);
 return {...n,...day,done:n.blue,open:n.red+n.yellow+n.green,unresolved:n.red+n.yellow,subs};
}
/** Awareness: every red Status, never trimmed. Do: every planned square. Close: only the red and yellow ones. */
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
export const NEEDS_CONNECTION='Moving the day needs a connection.';
export const HISTORY_IN_THE_WAY='Your tracker\'s History tab already holds rows under other headings. Rename that tab, then ';

// ---- Steps, views and the address (GUI pages 01 and 22, UI model page 11) ---------------------------------------------

export type StepName='new-day'|'day-left-open'|'closed'|'awareness'|'check-in'|'overview'|'planning'|'thinking'|'do'|'close';
export type ScreenName=StepName|'workspace'|'tree';
/** Where the user is: a step of the stored phase, or a view with Return. Kept in the query string of `/`, such as
 *  `/?step=planning&category=b`, `/?step=thinking&item=A21` or `/?view=workspace&item=A1`. */
export interface Address {screen:ScreenName;view?:boolean;category?:string;item?:string;detail?:'reds';list?:'end';focus?:'reflection'}
export const FIRST_STEP:Record<Phase,StepName>={feel:'awareness',plan:'overview',do:'do',close:'close'};
export const STEP_PHASE:Partial<Record<ScreenName,Phase>>={awareness:'feel','check-in':'feel',overview:'plan',planning:'plan',
 thinking:'plan',do:'do',close:'close'};
/** The name Return and the crumb use for the screen a view was opened from. */
export const ORIGIN_NAMES:Record<ScreenName,string>={'new-day':'New day','day-left-open':'New day',closed:'Closed',
 awareness:'Awareness','check-in':'Feel',overview:'Overview',planning:'A–G planning',thinking:'Detailed thinking',do:'Do',
 close:'Close',workspace:'the bucket page',tree:'LifeBuckets tree'};
const SCREENS:ScreenName[]=['new-day','day-left-open','closed','awareness','check-in','overview','planning','thinking','do',
 'close','workspace','tree'];
export function parseAddress(search:string):Address|null{
 const q=new URLSearchParams(search),step=q.get('step'),viewed=q.get('view'),name=(viewed??step) as ScreenName|null;
 if(!name||!SCREENS.includes(name))return null;
 const a:Address={screen:name,...(viewed?{view:true}:{})};
 const category=q.get('category'),item=q.get('item');
 if(category&&/^[a-z0-9-]{1,40}$/.test(category))a.category=category;
 if(item&&item.length<=40)a.item=item;
 if(q.get('detail')==='reds')a.detail='reds';
 if(q.get('list')==='end')a.list='end';
 return a;
}
export function addressQuery(a:Address|null):string{
 if(!a)return '/';
 const q=new URLSearchParams();q.set(a.view?'view':'step',a.screen);
 if(a.category)q.set('category',a.category);if(a.item)q.set('item',a.item);
 if(a.detail)q.set('detail',a.detail);if(a.list)q.set('list',a.list);
 return '/?'+q.toString();
}
/** One step back for Return: the screen, its scroll, and its name. */
export interface Origin {address:Address;scrollY:number;label:string}
/** A step taken on the screen shown: inside a view it stays a view with the same Return chain, unless `asStep`;
 *  otherwise it is a step of the phase, with no chain, and becomes the phase's current step (10's R1, M2). */
export function stepWithin(next:Address,isView:boolean,stack:Origin[],asStep=false):{address:Address;stack:Origin[];last?:Address}{
 return isView&&!asStep?{address:{...next,view:true},stack}:{address:next,stack:[],last:next};
}
const sameScreen=(a:Address,b:Address)=>a.screen===b.screen&&!!a.view===!!b.view&&a.category===b.category&&a.item===b.item&&
 a.detail===b.detail&&a.list===b.list;

// ---- The shared frame: context, heading, steps bar and action bar ------------------------------------------------------

/** The controller actions the screens use: client.ts in the app, stubs in tests. */
export interface CycleActions {
 moveDay:(move:CycleMove)=>Promise<void>;setColor:(edit:ColorEdit)=>Promise<void>;
 stepColor:(itemId:string,field:ColorField,shown:CellColor)=>Promise<boolean>;
 refresh:()=>Promise<MapView|undefined>;reload:()=>Promise<void>;
 setReflection:(itemId:string,text:string)=>void;keepReflection:(itemId:string)=>void;discardReflection:(itemId:string)=>void;
 syncNow:()=>void;acknowledgeNotSaved:()=>void;saveNow:()=>Promise<unknown>;signInAgain:()=>Promise<void>;
 /** D5's choices (UI model page 20): Not today, and Still to do today from Not today or Done. */
 notToday:(itemId:string)=>Promise<void>;stillToDo:(itemId:string)=>Promise<void>;
 /** The store as it is now, for checks made after an await, when the last render may be older. */
 snapshot:()=>{sync?:SyncStatus;queued?:Queued[]};
}
/** A failed move's line: the screen's own wording for a code, or undefined for "Not saved. Your tracker still shows …". */
/** A refusal's words for this screen: its code, the server's message, and the answer's extra fields (`ActionError.detail`). */
export type Wording=(code:string|undefined,message:string,detail?:Record<string,unknown>)=>string|undefined;
export interface CycleContext {
 view:MapView;today:string;actions:CycleActions;
 /** No connection: dark buttons are disabled. `canMark`: marks and reflections may still be made (a trusted device). */
 offline:boolean;trusted:boolean;canMark:boolean;assistant:boolean;
 busy:boolean;pending:number;unsaved:Unsaved[];queued:Queued[];sync?:SyncStatus;reflections:Record<string,string>;
 send:(move:CycleMove,landing?:Address|null,wording?:Wording)=>Promise<boolean>;error:string;focusTick:number;
 draft:CheckIn|null;setDraft:Dispatch<SetStateAction<CheckIn|null>>;
 /** The stored phase while a day is open, the address shown, and whether it is a view. */
 phase:Phase|null;address:Address;isView:boolean;
 /** A step within the phase (inside a view it stays a view, keeping the Return chain, unless `asStep`, as the menu's
  *  items of the stored phase are); a view, remembering where Return goes; and Return itself. */
 go:(address:Address,asStep?:boolean)=>void;open:(address:Address)=>void;back:()=>void;returnLabel:string;origin:string;
 /** Marks are buttons on this screen: the stored phase allows it and the device may queue. `plainMarks`: the phase
  *  makes them read-only here, so they are drawn as marks, not disabled buttons (GUI pages 05 and 23). */
 editable:boolean;plainMarks:boolean;
 /** Sprint 012: where the tracker lives, and how the last close saved the day (GUI pages 10, 27 and 29). */
 mode:'local'|'linked';registration?:Registration;closedCopy?:{fileId:string;name:string}|null;localClosed:boolean;
 driveApproval?:'disconnected'|'ended';connecting:boolean;
 /** The Item IDs this screen shows, which the assistant may read (S010-AC31). */
 setShown:(ids:string[])=>void;thinkingIds:string[];
 /** The command bar's link to the cycle; absent where a test draws one screen. */
 voice?:VoiceControls;
}
/** SPRINT-014's command bar (page 55): where the user was, so Undo can go back (C6), and the last command's line,
 *  kept here so it outlives the screen a step changes. */
export interface Place {address:Address|null;stack:Origin[];last:Address|null;menu:boolean;older?:string|null}
/** `day` and `tracker`: the open day and the tracker the Undo was made on; it never acts on another (Codex, finding C). */
export interface VoiceUndo {place:Place;changes:Change[];day:string|null;tracker:string}
export interface VoiceResult {kind:'done'|'refused'|'error';line:string;undo?:VoiceUndo}
/** A step that moves the day, or an Undo that would, waiting for a spoken or typed yes on this screen (R3, C3). */
export type VoicePending={screenKey:string;ask:string}&({control:string;undo?:undefined}|{undo:VoiceUndo;control?:undefined});
export interface VoiceControls {
 result:VoiceResult|null;setResult:(result:VoiceResult|null)=>void;
 pending:VoicePending|null;setPending:(pending:VoicePending|null)=>void;
 /** SPRINT-015: a control that takes a value (a measure, a note) is set as its own input would set it. */
 setValue:(control:string,value:unknown)=>boolean;register:(control:string,set:((value:unknown)=>void)|null)=>void;
 /** The menu's screens, each `frame.go:{screen}` while the menu button is shown. */
 goTo:readonly string[];
 /** The cycle as it is now, for a bar whose screen a step has since replaced. */
 now:()=>{phase:Phase|null;busy:boolean;screenKey:string;openDay:string|null;tracker:string};
 /** A command's lifetime, held here rather than in the bar (Codex, finding B): `begin` takes a token, and `alive` is
  *  false once the screen, the open day or the tracker changed, or the cycle is gone, so a late reply does nothing. */
 begin:()=>number;alive:(token:number)=>boolean;
 place:()=>Place;restore:(place:Place)=>void;setMenuOpen:(open:boolean)=>void;
 /** What a command says about this screen, as a question would (05's page 23), and the key that changes with it. */
 about:Omit<AskRequest,'question'>;screenKey:string;
 /** A command that is no command: its answer opens in the assistant's sheet, as the round microphone's did. */
 showAnswer:(words:string,answer:string)=>void;
}
const Cycle=createContext<CycleContext|null>(null);
/** Only for tests, to draw one screen with a chosen context; the app gets its context from DailyCycle. */
export const CycleProvider=Cycle.Provider;
export function useCycle(){const cycle=useContext(Cycle);if(!cycle)throw Error('Outside the daily cycle');return cycle}
/** Whether a cell has a change waiting in the queue, for the unsaved dot. */
export function useWaiting(){
 const {queued}=useCycle();
 return (itemId:string,field:ChangeField)=>queued.some(q=>q.itemId===itemId&&q.field===field);
}
/** A control that takes a value registers how a tap or a key sets it, for the command bar (SPRINT-015): the latest
 *  setter, each render, so a step after another sees the screen as it is now. */
export function useVoiceSetter(control:string,set:(value:unknown)=>void){
 const {voice}=useCycle(),latest=useRef(set);latest.current=set;
 useEffect(()=>{voice?.register(control,v=>latest.current(v));return()=>voice?.register(control,null)},[control,!!voice]);
}
/** A screen names the Item IDs it shows, so the assistant reads only those. */
export function useShown(ids:string[]){
 const {setShown}=useCycle(),key=ids.join(' ');
 useEffect(()=>{setShown(key?key.split(' '):[])},[key]);
}

/** The screen's heading. After a move it takes focus, so a screen reader starts at the new screen (GUI page 01). */
export function Heading({children,day,className,aside}:{children:ReactNode;day?:string|null;className?:string;aside?:ReactNode}){
 const {focusTick,today}=useCycle(),ref=useRef<HTMLHeadingElement>(null);
 // preventScroll: the screen's scroll is set apart, to the top or, on Return, to where the user was (GUI page 22).
 useEffect(()=>{if(focusTick>0)ref.current?.focus({preventScroll:true})},[focusTick]);
 return <div className="cycle-heading"><h2 ref={ref} tabIndex={-1} className={className}>{children}</h2>
  {day&&day>today&&<span className="chip">Planned ahead</span>}{aside}</div>;
}
export function DayHeading({prefix}:{prefix?:string}){
 const {view}=useCycle(),day=view.openDay!;
 return <Heading day={day} className="day-heading">{prefix}<time dateTime={day}>{displayDay(day)}</time></Heading>;
}
/** `control` is the button's stable name for voice (08's catalog). An outlined forward or back button without one is
 *  `frame.next` or `frame.back`; a dark one, which moves the day, gets a hook only with its own name, so it asks for a
 *  yes. */
export interface BarButton {label:ReactNode;name?:string;onClick:()=>void;disabled?:boolean;dark?:boolean;describedBy?:string;control?:string;
 /** The words a voice yes names, such as Close day's date ("Say yes to close Saturday, Dec 5."). */
 ask?:string}
/** The sticky bottom bar (GUI page 01): a failed move's line, the reason a button is disabled, then the back slot and
 *  the forward slot, and under them the command bar (SPRINT-014), which replaced the round microphone. Dark buttons are phase events; outlined ones are steps. A view shows only
 *  Return. A disabled button stays focusable, with aria-disabled and its reason. */
export function ActionBar({back,next,reason,note}:{back?:BarButton|'empty';next?:BarButton;reason?:string;note?:ReactNode}){
 const {error,busy,isView,back:goBack,returnLabel}=useCycle(),reasonId=useId();
 const button=(b:BarButton,className:string)=>{
  const off=!!b.disabled||busy;
  const described=[off&&reason?reasonId:'',b.describedBy??''].filter(Boolean).join(' ')||undefined;
  const control=b.control??(b.dark?undefined:className==='bar-next'?'frame.next':className==='bar-back'?'frame.back':undefined);
  return <button type="button" className={className+(b.dark?' dark':' outline')} aria-label={b.name} aria-disabled={off||undefined}
   aria-describedby={described} data-control={control} data-ask={b.ask} onClick={()=>{if(!off)b.onClick()}}>{b.label}</button>;
 };
 return <div className="action-bar">
  {!isView&&error&&<p className="bar-error" role="alert">{error}</p>}
  {!isView&&reason&&<p className="bar-reason" id={reasonId}>{reason}</p>}
  <div className="bar-buttons">
   {isView?<button type="button" className="bar-return outline" data-control="frame.return" onClick={goBack}>‹ Return to {returnLabel}</button>:<>
    {back==='empty'?<span className="bar-back" aria-hidden="true"/>:back&&button(back,'bar-back')}
    {next&&button(next,'bar-next')}
   </>}
  </div>
  {!isView&&note}
  <CommandBar/>
 </div>;
}
/** The steps bar: Opening · Plan · Do · Close. An earlier group sends `back` and lands on its first step. */
function StepsBar({phase,onBack}:{phase:Phase;onBack:(to:Phase)=>void}){
 const {busy,offline}=useCycle(),current=phases.indexOf(phase),off=busy||offline;
 return <nav className="steps-bar" aria-label="Day steps"><ol>{phases.map((step,i)=>{
  const name=PHASE_NAMES[step];
  return <li key={step}>{i<current
   ?<button type="button" className="step visited" aria-label={'Go back to '+name} aria-disabled={off||undefined} data-control={'frame.group:'+step}
     data-label={name} onClick={()=>{if(!off)onBack(step)}}>{name}</button>
   :i===current?<button type="button" className="step current" aria-current="step" aria-label={name+', current group'}>{name}</button>
   :<button type="button" className="step later" aria-disabled="true" aria-label={name+', not reached yet'}>{name}</button>}</li>;
 })}</ol></nav>;
}
const GROUP_STEPS:Partial<Record<Phase,[StepName,string][]>>={
 feel:[['awareness','Awareness: what to know today'],['check-in','Feel: how I arrive']],
 plan:[['overview','Overview'],['planning','A–G planning'],['thinking','Detailed thinking']]};
/** The steps line under the bar: the group's steps, ✓ after a passed one; an earlier step is a `step`. */
function StepsLine({phase,screen}:{phase:Phase;screen:ScreenName}){
 const {go,busy}=useCycle(),steps=GROUP_STEPS[phase];
 if(!steps)return null;
 const at=steps.findIndex(([name])=>name===screen);
 return <ol className="steps-line" aria-label="Steps">{steps.map(([name,label],i)=>{
  const short=label.split(':')[0];
  return <li key={name}>{i<at
   ?<button type="button" className="step-link" aria-label={short+', done'} aria-disabled={busy||undefined}
     onClick={()=>{if(!busy)go(name==='planning'?{screen:name,category:'g'}:{screen:name})}}>{phase==='feel'?short:label} ✓</button>
   :i===at?<span className="step-now" aria-current="step" aria-label={short+', current step'}><strong>{label}</strong></span>
   :<span className="step-later" aria-label={short+', not reached yet'}>{label}</span>}</li>;
 })}</ol>;
}

// ---- The cycle --------------------------------------------------------------------------------------------------------

const browser=typeof window!=='undefined';
function readHistory():{address:Address|null;stack:Origin[];last:Address|null}{
 if(!browser)return {address:null,stack:[],last:null};
 const kept=(window.history.state as {lb?:{stack?:Origin[];last?:Address}}|null)?.lb;
 return {address:parseAddress(window.location.search),stack:kept?.stack??[],last:kept?.last??null};
}
function writeHistory(address:Address|null,stack:Origin[],last:Address|null,push:boolean){
 if(!browser)return;
 const state={...(window.history.state??{}),lb:{stack,last}},url=addressQuery(address);
 if(push)window.history.pushState(state,'',url);else window.history.replaceState(state,'',url);
}
/** The account side's actions (client.ts in the app): Google Drive, Close account, and the earlier days' upload. */
export type AccountActions=DriveActions&CloseActions&{retryUploads:()=>Promise<void>;disconnectGoogle:(o?:{leaveWaiting?:boolean})=>Promise<void>};
interface Props {
 view:MapView;offline?:string;online?:boolean;notice?:string;pending?:number;unsaved?:Unsaved[];queued?:Queued[];
 sync?:SyncStatus;reflections?:Record<string,string>;trusted?:boolean;assistant?:boolean;today?:string;shareWith?:string;
 initial?:string;onSignOut:()=>void;onLink:(link:string)=>Promise<void>;actions:CycleActions;
 /** Sprint 012's account state and actions; without `account`, the Sprint 010 panel shows. */
 mode?:'local'|'linked';registration?:Registration;driveApproval?:'disconnected'|'ended';upload?:UploadProgress;
 closedCopy?:{fileId:string;name:string}|null;localClosed?:boolean;connecting?:boolean;storageFull?:boolean;
 accountName?:string;account?:AccountActions;onAccountClosed?:(closed:ClosedAccount)=>void;
 /** The outcome the consent callback put in the address, read once by the page: `connected` continues to the folder. */
 driveOutcome?:string|null;
 /** Tests start at an address; the app reads it from the URL. */
 address?:Address|null;
}
/** Picks the screen from the stored day and phase and the address (UI model page 06), and draws it in the shared frame.
 *  Phase events go through `send`, which waits for the tracker: a new phase shows only when a read brings it, at the
 *  step the event lands on. Steps and views write nothing. */
export default function DailyCycle({view,offline:savedAt,online=true,notice,pending=0,unsaved=[],queued=[],sync,reflections={},
 trusted=false,assistant=false,today=localDay(),shareWith,initial,onSignOut,onLink,actions,address:start,mode='linked',registration,
 driveApproval,upload,closedCopy=null,localClosed=false,connecting=false,storageFull=false,accountName='',account,onAccountClosed,driveOutcome}:Props){
 const first=useMemo(()=>start!==undefined?{address:start,stack:[] as Origin[],last:null}:readHistory(),[]);
 const [address,setAddress]=useState<Address|null>(first.address),[stack,setStack]=useState<Origin[]>(first.stack);
 const [last,setLast]=useState<Address|null>(first.last);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[focusTick,setFocusTick]=useState(0),[announce,setAnnounce]=useState('');
 const [draft,setDraft]=useState<CheckIn|null>(null),[oldShown,setOldShown]=useState<string|null>(null);
 const [accountOpen,setAccountOpen]=useState(false),[linking,setLinking]=useState(false),[menu,setMenu]=useState(false);
 const [asking,setAsking]=useState(false),[shown,setShown]=useState<string[]>([]);
 const [answered,setAnswered]=useState<{words:string;answer:string}|null>(null),[voiceResult,setVoiceResult]=useState<VoiceResult|null>(null);
 const [voicePending,setPending]=useState<VoicePending|null>(null),setters=useRef(new Map<string,(value:unknown)=>void>());
 const nowRef=useRef<{phase:Phase|null;busy:boolean;screenKey:string;openDay:string|null;tracker:string}>(
  {phase:null,busy:false,screenKey:'',openDay:null,tracker:''});
 const generation=useRef(0);
 const [thinking,setThinking]=useState<{day:string;ids:string[]}|null>(null);
 const landing=useRef<Address|null>(null),scrollTo=useRef<number|null>(null);
 // The stored phase this page last showed: undefined until the first render, so a link opened at another phase's step
 // still opens as a view (UI model page 06), while a phase moved elsewhere later drops this page's step (GUI page 01).
 const seenPhase=useRef<Phase|null|undefined>(undefined);
 // A local tracker needs no server, so its phase buttons work offline (GUI page 27); a linked one waits for a connection.
 const offline=mode!=='local'&&(!!savedAt||!online),canMark=!offline||trusted,where=opening(view,today);
 const [connect,setConnect]=useState<null|'connect'|'folder'>(driveOutcome==='connected'?'connect':null),[closing,setClosing]=useState(false);
 const [accountNote,setAccountNote]=useState(driveOutcome&&driveOutcome!=='connected'?'Google Drive wasn\u2019t connected. Nothing changed.':'');
 // "‹ Dec 5" shows an older open day at its stored phase until the next load asks again (GUI page 04).
 const phase:Phase|null=where.view==='resume'||where.view==='planned-ahead'||(where.view==='day-left-open'&&oldShown===where.day)?where.phase:null;
 const noDay:StepName=where.view==='day-closed'?'closed':where.view==='new-day'?'new-day':'day-left-open';
 // What shows: a landing step once the tracker holds its phase, a step of the stored phase, or a view (UI model page 06).
 const landed=!!(landing.current&&phase&&STEP_PHASE[landing.current.screen]===phase);
 const moved=!landed&&!!phase&&!!address&&!address.view&&!!STEP_PHASE[address.screen]&&STEP_PHASE[address.screen]!==phase&&
  seenPhase.current!==undefined&&seenPhase.current!==phase;
 const wanted=landed?landing.current:moved?null:address;
 let shownAddress:Address;
 if(!phase)shownAddress=wanted?.screen==='workspace'&&wanted.view&&wanted.item?wanted:{screen:noDay};
 else if(!wanted||!(wanted.screen in STEP_PHASE||wanted.screen==='workspace'||wanted.screen==='tree'))shownAddress={screen:FIRST_STEP[phase]};
 else if(STEP_PHASE[wanted.screen]===phase&&!wanted.view)shownAddress=wanted;
 else shownAddress={...wanted,view:true};
 const isView=!!shownAddress.view,screen=shownAddress.screen;
 const current=last&&phase&&STEP_PHASE[last.screen]===phase?last:phase?{screen:FIRST_STEP[phase]}:{screen:noDay};
 const returnLabel=stack.length?stack[stack.length-1].label:ORIGIN_NAMES[current.screen];
 // Marks are buttons in Plan, Do and Close, never during Opening or with no day open; the tree edits only in Plan.
 const plainMarks=!phase||phase==='feel'||(screen==='tree'&&phase!=='plan');
 const editable=canMark&&!plainMarks;
 const thinkingIds=thinking&&thinking.day===view.openDay?thinking.ids:thinkingList(view,shownAddress.item);
 const screenKey=addressQuery(shownAddress)+' '+(phase??noDay);
 const trackerKey=mode+':'+(registration?.regId??'');
 nowRef.current={phase,busy,screenKey,openDay:view.openDay,tracker:trackerKey};
 const firstRender=useRef(true);
 useEffect(()=>{
  setError('');setAsking(false);
  // A yes waits on the screen it was asked on: after a screen change there is nothing waiting (C3).
  setPending(p=>p&&p.screenKey===screenKey?p:null);
  if(firstRender.current){firstRender.current=false;return}
  setFocusTick(t=>t+1);setAnnounce(screenTitle(shownAddress,view));
  // After the screen's layout, and once more after the heading's focus and late renders, so the page ends where it was.
  if(scrollTo.current!==null&&browser){
   const y=scrollTo.current;scrollTo.current=null;
   requestAnimationFrame(()=>{window.scrollTo(0,y);requestAnimationFrame(()=>window.scrollTo(0,y))});
  }
 },[screenKey]);
 useEffect(()=>{setDraft(null)},[view.openDay]);
 // A command in flight dies with its screen, its day or its tracker, and with this cycle (Codex, finding B).
 useEffect(()=>{generation.current++},[screenKey,view.openDay,trackerKey]);
 useEffect(()=>()=>{generation.current++},[]);
 // An Undo and a waiting yes belong to their day and tracker: another day shows no old Undo (finding C).
 const firstDay=useRef(true);
 useEffect(()=>{if(firstDay.current){firstDay.current=false;return}setVoiceResult(null);setPending(null)},[view.openDay,trackerKey]);
 // The phase moved elsewhere (a 409 changed, or a read after coming back online): show its current step (DC-07, DC-12).
 useEffect(()=>{if(moved&&phase)commit({screen:FIRST_STEP[phase]},[],false,{screen:FIRST_STEP[phase]})},[moved]);
 // A landing shown while an event is answered doesn't count: if the event fails with 409 changed, the step this page
 // showed before is still from the old phase, and is dropped on the next render (DC-07).
 useEffect(()=>{if(!landed)seenPhase.current=phase});
 // Detailed thinking's list is built when thinking is entered, however it was reached, so a bucket colored on the way,
 // such as Done for today, keeps its place and its step (GUI page 21).
 useEffect(()=>{
  if(screen==='thinking'&&view.openDay&&(!thinking||thinking.day!==view.openDay))setThinking({day:view.openDay,ids:thinkingList(view,shownAddress.item)});
 },[screen,view.openDay]);
 useEffect(()=>{
  if(!browser)return;
  const pop=()=>{const h=readHistory();setAddress(h.address);setStack(h.stack);setLast(h.last)};
  window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop);
 },[]);
 const commit=useCallback((next:Address|null,nextStack:Origin[],push:boolean,nextLast?:Address|null)=>{
  const keep=nextLast===undefined?last:nextLast;
  setAddress(next);setStack(nextStack);setLast(keep);writeHistory(next,nextStack,keep,push);
 },[last]);
 /** A step: the same phase's screen, written to the address, with no write to the tracker. */
 const go=useCallback((next:Address,asStep=false)=>{
  if(next.screen==='thinking'&&screen!=='thinking'&&view.openDay)setThinking({day:view.openDay,ids:thinkingList(view,next.item)});
  scrollTo.current=0;
  // Inside a view, a step such as a category tab or "Show the areas" keeps the view and its chain (10's R1, M2).
  const step=stepWithin(next,isView,stack,asStep);
  commit(step.address,step.stack,false,step.last);
 },[commit,screen,view,isView,stack]);
 /** A view: remembers this screen and its scroll for Return (GUI page 22). */
 const open=useCallback((next:Address)=>{
  const label=screen==='workspace'&&shownAddress.item?rowLabel(view,shownAddress.item):ORIGIN_NAMES[screen];
  const origin:Origin={address:shownAddress,scrollY:browser?window.scrollY:0,label};
  scrollTo.current=0;commit({...next,view:true},[...stack,origin],true);
 },[commit,screen,shownAddress,stack,view]);
 /** Return: one step back through the chain of views, or the stored phase's current step. */
 const back=useCallback(()=>{
  const previous=stack[stack.length-1];
  // An origin that was a step of a phase since moved is gone: Return then goes to the stored phase's current step.
  const gone=previous&&!previous.address.view&&!!STEP_PHASE[previous.address.screen]&&STEP_PHASE[previous.address.screen]!==phase;
  if(previous&&!gone){scrollTo.current=previous.scrollY;commit(previous.address,stack.slice(0,-1),false)}
  else{scrollTo.current=0;commit(current,[],false)}
 },[commit,current,stack,phase]);
 async function send(move:CycleMove,land?:Address|null,wording?:Wording){
  if(busy||offline)return false;
  const shows=phase?PHASE_NAMES[phase]:'New day';
  setBusy(true);setError('');landing.current=land??null;
  try{
   await actions.moveDay(move);
   scrollTo.current=0;commit(land??null,[],false,land??null);
   return true;
  }catch(e){
   const code=(e as {code?:string}).code,message=e instanceof Error?e.message:'',detail=(e as {detail?:Record<string,unknown>}).detail;
   // A member linked before folders closes a day: the folder step comes first (GUI page 29, D3).
   if(code==='folder_needed'){setConnect('folder');return false}
   // A 409 changed already shows the stored phase with its notice. A move the server could not confirm may have
   // landed, so its own message says so rather than "Not saved".
   if(code==='unconfirmed'||code==='offline'||code==='not_saved'||code==='paused'||code==='failed')setError(message);
   else if(code!=='changed')setError(wording?.(code,message,detail)??'Not saved. Your tracker still shows '+shows+'. Try again.');
   return false;
  }finally{landing.current=null;setBusy(false)}
 }
 let body:ReactNode;
 if(screen==='new-day')body=<NewDay day={where.view==='new-day'?where.day:today}/>;
 else if(screen==='closed'&&where.view==='day-closed')body=<Closed closedAt={where.closedAt} tomorrow={where.tomorrow}/>;
 else if(screen==='day-left-open'&&where.view==='day-left-open')
  body=<OlderDayOpen day={where.day} daysAgo={where.daysAgo} phase={where.phase} onShown={()=>setOldShown(where.day)}/>;
 else if(screen==='awareness')body=<Awareness/>;
 else if(screen==='check-in')body=<CheckInScreen/>;
 else if(screen==='overview')body=<Overview/>;
 else if(screen==='planning')body=<PlanAtoG/>;
 else if(screen==='thinking')body=<Thinking/>;
 else if(screen==='workspace')body=<Workspace/>;
 else if(screen==='tree')body=<TreeView/>;
 else if(screen==='do')body=<DoList/>;
 else body=<CloseScreen/>;
 const context:CycleContext={view,today,actions,offline,trusted,canMark,assistant:assistant&&!offline&&mode!=='local',busy,pending,unsaved,queued,
  sync,reflections,send,error,focusTick,draft,setDraft,phase,address:shownAddress,isView,go,open,back,returnLabel,
  origin:returnLabel,editable:editable&&!connecting,plainMarks,setShown,thinkingIds,mode,registration,closedCopy,localClosed,driveApproval,connecting};
 const voice:VoiceControls={result:voiceResult,setResult:setVoiceResult,screenKey,pending:voicePending,setPending,
  setValue:(control,value)=>{const set=setters.current.get(control);if(!set)return false;set(value);return true},
  register:(control,set)=>{if(set)setters.current.set(control,set);else setters.current.delete(control)},
  goTo:menuScreens(phase),now:()=>nowRef.current,
  begin:()=>generation.current,alive:token=>token===generation.current,
  about:{...askFor(shownAddress,shown,draft),storedNote:view.cycle.checkIn?.note??null},
  place:()=>({address,stack,last,menu,older:oldShown}),
  restore:p=>{setMenu(p.menu);setOldShown(p.older??null);scrollTo.current=0;commit(p.address,p.stack,true,p.last)},
  setMenuOpen:setMenu,showAnswer:(words,answer)=>{setAnswered({words,answer});setAsking(true)}};
 context.voice=voice;
 const driveAllowed=registration?.driveAllowed===true;
 async function reconnect(){
  if(!account)return;
  try{const outcome=await account.connectDrive('reconnect');setAccountNote(outcome==='connected'?'':'Google Drive wasn\u2019t connected. Nothing changed.')}
  catch(e){setAccountNote(e instanceof Error?e.message:'Try again.')}
 }
 async function download(){const file=await account?.localDownload();if(file)saveFile(file.name,file.bytes)}
 const connected=(_:SetupAnswer)=>{setConnect(null);setAccountNote('');void account?.finishConnect().catch(()=>{})};
 const [keptLink]=useState(()=>driveOutcome==='connected'?account?.takeFolderLink()??'':'');
 const drill=screen==='awareness'&&shownAddress.detail==='reds'&&!isView;
 const reds=feelRows(view).length;
 return <Cycle.Provider value={context}><section className="daily-cycle" aria-busy={busy||undefined}>
  <header className="cycle-header">
   <button type="button" className="menu-button" aria-label="Menu" aria-expanded={menu} data-control="frame.menu" onClick={()=>setMenu(true)}>☰</button>
   {isView?<><h1 className="sr-only">LifeBuckets</h1><button type="button" className="header-return" aria-label={'Return to '+returnLabel}
     data-control="frame.return" data-label={'‹ Return to '+returnLabel} onClick={back}>‹ {screenTitle(shownAddress,view,true)}</button></>:
    drill?<><h1 className="sr-only">LifeBuckets</h1><button type="button" className="header-return" aria-label="Back to the summary" data-control="awareness.summary"
     onClick={()=>go({screen:'awareness'})}>‹ The {reds} areas</button></>:<h1>LifeBuckets</h1>}
   <SyncChip/>
   <Avatar initial={initial} aria-expanded={accountOpen} aria-controls="account-panel" data-control={accountOpen?undefined:'frame.account'}
    data-label="Account" onClick={()=>setAccountOpen(!accountOpen)}/>
  </header>
  {accountOpen&&(account?<AccountMenu account={accountName} mode={mode} driveAllowed={driveAllowed} needsApproval={!!driveApproval}
    offline={!online} waiting={queued.length} trusted={trusted} onConnect={()=>{setAccountOpen(false);setConnect('connect')}}
    onReconnect={()=>{setAccountOpen(false);void reconnect()}} onDisconnect={o=>account.disconnectGoogle({leaveWaiting:o})}
    onSignOut={onSignOut} onCloseAccount={()=>{setAccountOpen(false);setClosing(true)}}
    onLink={registration?.state==='linked_no_folder'?()=>setLinking(true):undefined}/>:
   <div className="account-panel" id="account-panel">
    <button className="plain-button" disabled={offline} onClick={()=>setLinking(true)}>Link a different tracker</button>
    <button className="plain-button" onClick={onSignOut}>Sign out</button>
   </div>)}
  {mode==='local'&&<LocalNotice driveAllowed={driveAllowed} offline={!online} onConnect={()=>setConnect('connect')}/>}
  {mode==='linked'&&driveApproval&&<DriveApprovalBand reason={driveApproval} offline={!online} onReconnect={()=>void reconnect()}/>}
  {mode==='linked'&&upload&&upload.total>0&&<UploadBand upload={upload} paused={!!driveApproval} onRetry={()=>void account?.retryUploads()}/>}
  {storageFull&&<StorageFull driveAllowed={driveAllowed} onDownload={()=>void download()} onConnect={()=>setConnect('connect')}/>}
  {accountNote&&<p className="notice" role="status">{accountNote}</p>}
  {linking&&!offline&&<LinkTracker shareWith={shareWith} onLink={async link=>{await onLink(link);setLinking(false)}} onCancel={()=>setLinking(false)}/>}
  {phase&&!isView&&<StepsBar phase={phase} onBack={to=>void send({event:'back',to},{screen:FIRST_STEP[to]})}/>}
  {phase&&!isView&&<StepsLine phase={phase} screen={screen}/>}
  {phase&&!isView&&view.openDay&&view.openDay>today&&<p className="planned-ahead"><time dateTime={view.openDay}>{displayDay(view.openDay)}</time>
   <span className="chip">Planned ahead</span></p>}
  <SyncBanners/>
  {notice&&<p className="notice" role="status">{notice}</p>}
  {where.view==='day-left-open'&&phase&&!isView&&<OlderNote day={where.day} daysAgo={where.daysAgo} phase={phase}/>}
  <div className="cycle-screen" data-screen={screen} data-category={screen==='planning'?planningCategory(view,shownAddress):undefined}>{body}</div>
  {menu&&<Menu onClose={()=>setMenu(false)}/>}
  {connect&&account&&<div className="account-backdrop"><div className="account-dialog" role="dialog" aria-modal="true" aria-label="Google Drive">
   {registration?.flow==='four_steps'&&connect==='connect'?<ConnectFolder address={registration.integrationAddress} openDay={!!view.openDay} offline={!online}
     actions={account} resumed={driveOutcome==='connected'} initialLink={keptLink} onDone={connected} onCancel={()=>setConnect(null)}/>:
    <ConnectDrive purpose={connect} account={accountName} openDay={!!view.openDay} offline={!online} actions={account}
     startPicking={driveOutcome==='connected'} onDone={connected} onCancel={()=>setConnect(null)}/>}</div></div>}
  {closing&&account&&<CloseAccount account={accountName} local={mode==='local'} waiting={queued.length} actions={account}
   onSyncNow={actions.syncNow} onCancel={()=>setClosing(false)} onClosed={c=>{setClosing(false);onAccountClosed?.(c)}}/>}
  {asking&&<AssistantSheet screen={screenTitle(shownAddress,view)} ask={askFor(shownAddress,shown,draft)} answered={answered}
   onClose={()=>{setAsking(false);setAnswered(null)}}/>}
  <p className="sr-only" aria-live="polite">{announce}</p>
 </section></Cycle.Provider>;
}
/** The selected luckets in map order, plus the bucket a thinking step names, so a reload keeps that step. */
function thinkingList(view:MapView,item?:string){
 const ids=new Set(selectedRows(view).map(r=>r.itemId));if(item)ids.add(item);
 return luckets(view).filter(r=>ids.has(r.itemId)).map(r=>r.itemId);
}
/** What the assistant is told about this screen (05's page 23): the server's screen names, with Feel as `feel`. */
export function askFor(a:Address,ids:string[],draft:CheckIn|null){
 const screen=a.screen==='check-in'?'feel':a.screen==='day-left-open'?'new-day':a.screen;
 const step=a.screen==='check-in'?'check-in':a.screen==='planning'?a.category??null:a.screen==='awareness'&&a.detail?'reds':
  a.screen==='thinking'&&!a.item?'list':null;
 // The one row whose Current Focus or reflection this screen shows: a workspace's bucket, or a thinking step's.
 const item=(a.screen==='workspace'||a.screen==='thinking')&&a.item&&ids.includes(a.item)?a.item:undefined;
 return {screen,step,itemIds:ids,...(item?{item}:{}),...(a.screen==='check-in'&&draft?{checkIn:draft}:{})};
}
export function planningCategory(view:MapView,a:Address):string|undefined{
 const group=view.groups.find(g=>g.category.itemId.toLowerCase()===a.category)??view.groups[0];
 return group?.category.itemId.toLowerCase();
}
function rowLabel(view:MapView,itemId:string){const row=findRow(view,itemId);return row?row.itemId+' '+rowName(row):itemId}
/** A screen's name, for the header of a view, the live region and the assistant's sheet. */
export function screenTitle(a:Address,view:MapView,header=false):string{
 if(a.screen==='workspace')return a.item?rowLabel(view,a.item):'Bucket page';
 if(a.screen==='planning'){
  const group=view.groups.find(g=>g.category.itemId.toLowerCase()===planningCategory(view,a));
  return 'Daily planning'+(header?' A–G':', '+(group?categoryLabel(group.category).replace(' · ','-'):'A–G'));
 }
 return ({'new-day':'New day','day-left-open':'New day',closed:'Closed',awareness:'Awareness','check-in':'Feel',overview:'Whole-life overview',
  thinking:'Detailed thinking',do:'Do',close:'Close',tree:'LifeBuckets tree'} as Record<string,string>)[a.screen];
}
/** The tree as a view (GUI page 23): the whole map, editable only in Plan, opened from the menu. */
function TreeView(){
 const {view,editable,plainMarks,actions,phase,open,returnLabel,address,queued,unsaved}=useCycle();
 useShown(view.groups.flatMap(g=>[g.category.itemId,...g.buckets.map(b=>b.itemId)]));
 return <>
  <Heading>LifeBuckets tree</Heading>
  <ColorKey/>
  <p className="intro">A view of today's plan, opened from {returnLabel}.{phase&&phase!=='plan'?' Read-only here. Marks change in Plan, or on Do and Close themselves.':''}</p>
  <LifeMap view={view} readOnly={!editable} plain={plainMarks} onStep={actions.stepColor} onEdit={actions.setColor} queued={queued} unsaved={unsaved}
   openCategory={address.category} onOpenRow={itemId=>open({screen:'workspace',item:itemId})}/>
  <ActionBar/>
 </>;
}
/** Under the steps bar while an older open day is shown: how old it is, and Review and close (GUI page 04). */
function OlderNote({day,daysAgo,phase}:{day:string;daysAgo:number;phase:Phase}){
 const {send,offline,busy}=useCycle();
 return <div className="notice older-note" role="status">
  <p>{displayDay(day)} is still open, {daysAgo===1?'1 day':daysAgo+' days'} ago. Close it to start today.</p>
  {phase!=='close'&&<button type="button" className="plain-button" aria-disabled={offline||busy||undefined} data-control="frame.review-old-day"
   onClick={()=>{if(!offline&&!busy)void send({event:'review'},{screen:'close'},()=>shortDay(day)+' did not move to Close. Try again.')}}>Review and close</button>}
 </div>;
}
export {sameScreen};
