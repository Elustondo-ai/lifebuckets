import {describe,it,expect,afterEach} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import DailyCycle,{CycleProvider,addressQuery,askFor,counts,hasMarks,luckets,parseAddress,shortDay,stepWithin,weekday,
 type Address,type CycleActions,type CycleContext} from './DailyCycle';
import {closeDecision,closeWording,COPY_NOT_CHECKED} from './CloseDay';
import Menu from './Menu';
import {plannedParts,rowName} from './Plan';
import {crumbOf,selectedRows} from './Thinking';
import {makeMapView,type Cycle,type CellColor,type TrackerRow} from '../../data/model';
import type {SyncStatus} from '../../data/queue';

const TODAY='2026-12-08',YESTERDAY='2026-12-07';
const r=(itemId:string,level:TrackerRow['level'],category:string,bucket='',subBucket='',status:CellColor='white',day:CellColor='white',currentFocus=''):TrackerRow=>
 ({itemId,level,category,bucket,subBucket,name:subBucket||bucket||category,status,actionStatusDay:day,currentFocus});
/** GUI page 14's F-FOUR: A1 red, A2 yellow, A21 green, B1 blue and B2 white Day cells; A1 and B2 have a red Status. Names
 *  are stored as DEV stores them, "A-Life" and "A1-Mind" (F-V21). */
const FOUR=[r('A','category','A-Life'),r('A1','bucket','A-Life','A1-Mind','','red','red','Call the bank'),r('A2','bucket','A-Life','Body','','yellow','yellow'),
 r('A21','sub-bucket','A-Life','Body','Fasting','green','green'),r('B','category','B-Things'),r('B1','bucket','B-Things','Mastercard','','white','blue'),
 r('B2','bucket','B-Things','EmployInsurance','','red','white','Fill the report')];
const BLANK=FOUR.map(row=>({...row,actionStatusDay:'white' as const}));
const NO_ANSWERS={energy:null,mood:null,stress:null,motivation:null,note:null};
const cycle=(openDay:string|null,phase:Cycle['phase'],extra:Partial<Cycle>={}):Cycle=>({phase,revision:4,changedAt:null,openedAt:null,
 lastClosedDay:YESTERDAY,closedAt:'2026-12-07T22:41:00Z',checkIn:openDay?NO_ANSWERS:null,...extra});
const view=(openDay:string|null,phase:Cycle['phase'],rows=FOUR,extra:Partial<Cycle>={})=>
 makeMapView({openDay,cycle:cycle(openDay,phase,extra),rows,readAt:'2026-12-08T12:00:00Z'});
const none=async()=>{},nothing=()=>{};
const actions:CycleActions={moveDay:none,setColor:none,stepColor:async()=>true,refresh:async()=>undefined,reload:none,
 setReflection:nothing,keepReflection:nothing,discardReflection:nothing,syncNow:nothing,acknowledgeNotSaved:nothing,saveNow:none,signInAgain:none,snapshot:()=>({}),notToday:none,stillToDo:none};
const render=(v:ReturnType<typeof view>,address:Address|null=null,props:Record<string,unknown>={})=>
 renderToStaticMarkup(createElement(DailyCycle,{view:v,today:TODAY,onSignOut:nothing,onLink:none,actions,address,trusted:true,...props}));
const sync=(state:SyncStatus['state'],count:number,extra:Partial<SyncStatus>={}):SyncStatus=>({state,count,retryAt:null,pause:null,notSaved:[],lastSavedAt:null,...extra});
const codes=(html:string)=>[...html.matchAll(/class="lucket-row[^"]*" data-code="([^"]+)"/g)].map(m=>m[1]);
const categories=(html:string)=>(html.match(/class="category-row[^"]*"/g)||[]).length;
const screenOf=(html:string)=>html.match(/class="cycle-screen" data-screen="([^"]+)"/)?.[1];
const TZ=process.env.TZ;
afterEach(()=>{process.env.TZ=TZ});

describe('which luckets each screen lists (GS-14)',()=>{
 it('lists none with no day open, the reds on Awareness, the plan on Plan’s steps, planned squares on Do and the open ones on Close',()=>{
  const screens:[string,ReturnType<typeof view>,Address|null,string,number,string[]][]=[
   ['New day',view(null,'new-day'),null,'new-day',0,[]],
   ['Awareness',view(TODAY,'feel'),null,'awareness',0,[]],
   ['Drill-down',view(TODAY,'feel'),{screen:'awareness',detail:'reds'},'awareness',0,['A1','B2']],
   ['Overview',view(TODAY,'plan'),null,'overview',2,[]],
   ['A to G',view(TODAY,'plan'),{screen:'planning',category:'a'},'planning',0,['A1','A2']],
   ['Tree',view(TODAY,'plan'),{screen:'tree',view:true},'tree',2,['A1','A2','A21','B1','B2']],
   ['Do',view(TODAY,'do'),null,'do',0,['A1','A2','A21','B1']],['Close',view(TODAY,'close'),null,'close',0,['A1','A2']],
   ['Closed',view(null,'new-day',FOUR,{lastClosedDay:TODAY}),null,'closed',0,[]]];
  for(const [name,v,a,screen,cats,rows] of screens){const html=render(v,a);expect([screenOf(html),categories(html),codes(html)],name).toEqual([screen,cats,rows])}
 });
 it('opens no tree and no day screen without an open day; a step of another phase opens as a view',()=>{
  expect(screenOf(render(view(null,'new-day'),{screen:'tree',view:true}))).toBe('new-day');
  const asView=render(view(TODAY,'do'),{screen:'planning',category:'b'});
  expect(screenOf(asView)).toBe('planning');expect(asView).toContain('‹ Return to Do');expect(asView).not.toContain('steps-bar');
 });
 it('draws the tree’s marks as plain marks in Feel, Do and Close, and as buttons only in Plan (GS-14)',()=>{
  for(const phase of ['feel','do','close'] as const){
   const tree=render(view(TODAY,phase),{screen:'tree',view:true});
   expect(tree,phase).not.toContain('class="color-trigger');
   expect(tree,phase).toContain('class="plain-mark"><span role="img" aria-label="Action for Mind: red, bad if missed."');
   expect(tree,phase).toContain('aria-label="Open A1 Mind&#x27;s page"');
  }
  expect(render(view(TODAY,'plan'),{screen:'tree',view:true})).toContain('class="color-trigger"');
  expect(render(view(TODAY,'do'),{screen:'tree',view:true})).toContain('aria-label="Color key"');
  expect(render(view(TODAY,'feel'),{screen:'workspace',view:true,item:'A2'})).not.toContain('class="color-trigger');
 });
 it('counts and orders luckets in map order, leaving categories out',()=>{
  expect(luckets(view(TODAY,'plan')).map(row=>row.itemId)).toEqual(['A1','A2','A21','B1','B2']);
  expect(counts(view(TODAY,'plan'))).toEqual({red:1,yellow:1,green:1,blue:1,planned:4,done:1,underControl:1,notToday:0,toResolve:2,open:3,unresolved:2,subs:1});
  expect(hasMarks(view(TODAY,'feel',BLANK))).toBe(false);
  expect(plannedParts({...counts(view(TODAY,'plan')),red:0,yellow:2})).toBe('2 yellow · 1 green · 1 done');
 });
});

describe('the frame: header, steps, views and the address (GUI pages 01, 02 and 22)',()=>{
 it('keeps the step and the view in the query string of /',()=>{
  for(const a of [{screen:'planning',category:'b'},{screen:'thinking',item:'A21'},{screen:'workspace',view:true,item:'A1'},{screen:'tree',view:true},
   {screen:'thinking',list:'end'},{screen:'awareness',detail:'reds'}] as Address[])expect(parseAddress(addressQuery(a).slice(1))).toEqual(a);
  expect(addressQuery({screen:'planning',category:'b'})).toBe('/?step=planning&category=b');
  expect(addressQuery({screen:'workspace',view:true,item:'A1'})).toBe('/?view=workspace&item=A1');
  expect(parseAddress('?step=nowhere')).toBe(null);
 });
 it('draws the header with the menu, the sync chip and the account, and the steps bar and line while a day is open',()=>{
  const html=render(view(TODAY,'plan'),{screen:'planning',category:'a'});
  expect(html).toContain('aria-label="Menu" aria-expanded="false" data-control="frame.menu">☰</button>');
  expect(html).toContain('class="sync-chip green" data-state="saved" aria-label="Sync: everything is saved. Show details"');
  expect(html).toContain('aria-label="Go back to Opening"');expect(html).toContain('aria-label="Plan, current group"');
  expect(html).toContain('aria-label="Overview, done">Overview ✓</button>');
  expect(html).toContain('aria-label="A–G planning, current step"');expect(html).toContain('aria-label="Detailed thinking, not reached yet"');
  for(const v of [view(null,'new-day'),view(null,'new-day',FOUR,{lastClosedDay:TODAY}),view(YESTERDAY,'do')])expect(render(v)).not.toContain('steps-bar');
  expect(html).not.toContain('Assistant ↗');
 });
 it('New day offers only Open today, dark, for the device’s date; an older day says how long ago',()=>{
  const html=render(view(null,'new-day'));
  expect(html).toContain('<time dateTime="2026-12-08">Tuesday, Dec 8</time>');expect(html).toContain('New day · not open yet');
  expect(html).toContain('class="bar-next dark" aria-label="Open today, Tuesday, Dec 8" data-control="new-day.open-today">Open today</button>');
  const older=render(view('2026-12-05','plan'));
  expect(older).toContain('<strong>Saturday, Dec 5 is still open.</strong> That was 3 days ago.');
  expect(older).toContain('aria-label="Go back to Saturday, Dec 5" data-control="day-left-open.go-back">‹ Dec 5</button>');
  expect(older).toContain('class="bar-next dark" aria-label="Review and close Saturday, Dec 5" data-control="day-left-open.review">Review and close Dec 5</button>');
  expect(render(view('2026-12-09','feel'))).toContain('Planned ahead');
 });
 it('a view shows its name in the header and only Return, which names its origin',()=>{
  const html=render(view(TODAY,'do'),{screen:'workspace',view:true,item:'A2'});
  expect(html).toContain('aria-label="Return to Do" data-control="frame.return" data-label="‹ Return to Do">‹ A2 Body</button>');
  expect(html).toContain('class="bar-return outline" data-control="frame.return">‹ Return to Do</button>');
  expect(html).not.toContain('bar-next');
 });
 it('offline, only dark buttons are disabled; a trusted device still queues marks, another makes none',()=>{
  const offline='2026-12-08T12:05:00Z';
  const plan=render(view(TODAY,'plan'),{screen:'planning',category:'a'},{offline});
  expect(plan).toContain('You&#x27;re offline. Your changes are kept on this device and go to your tracker when you&#x27;re back. A dot marks each one.');
  expect(plan).not.toMatch(/class="color-trigger"[^>]*aria-disabled="true"/);
  const untrusted=render(view(TODAY,'plan'),{screen:'planning',category:'a'},{offline,trusted:false});
  expect(untrusted).toContain('LifeBuckets cannot reach the server.');
  expect(untrusted).toMatch(/class="color-trigger"[^>]*aria-disabled="true"/);
  expect(render(view(null,'new-day'),null,{offline})).toMatch(/Opening a day needs a connection\.[^]*aria-label="Open today, Tuesday, Dec 8" aria-disabled="true"/);
 });
 it('the sync chip says where the changes are, and an unsaved mark shows its dot (GUI page 24)',()=>{
  const queued=[{itemId:'A1',field:'day' as const},{itemId:'A2',field:'status' as const},{itemId:'B2',field:'day' as const}];
  const html=render(view(TODAY,'plan'),{screen:'planning',category:'a'},{queued,sync:sync('waiting',3)});
  expect(html).toContain('data-state="waiting" aria-label="Sync: 3 changes waiting. Show details"');expect(html).toContain('3 waiting</button>');
  expect(html).toContain('data-waiting="true" aria-label="Action for Mind: red, bad if missed, not yet saved. Tap for yellow."');
  expect(html).toContain('data-waiting="true" aria-label="Status for Body: yellow, not yet saved. Tap for green."');
  expect(render(view(TODAY,'do'),null,{queued,sync:sync('offline',3)})).toContain('Offline · 3</button>');
  const paused=render(view(TODAY,'do'),null,{queued:queued.slice(0,1),sync:sync('paused',1,{pause:{reason:'server'}})});
  expect(paused).toContain('Paused · 1</button>');expect(paused).toContain('Sync is paused. Your changes are kept on this device.');
  expect(render(view(TODAY,'do'),null,{sync:sync('saved',0,{notSaved:[{itemId:'A1',field:'day',to:'green',seen:false}]})})).toContain('1 not saved</button>');
  // A refusal not yet seen keeps the waiting count beside it (10's R1, L3).
  const both=render(view(TODAY,'do'),null,{queued:queued.slice(0,2),sync:sync('waiting',2,{notSaved:[{itemId:'B2',field:'day',to:'green',seen:false}]})});
  expect(both).toContain('aria-label="Sync: 1 change not saved, 2 changes waiting. Show details"');expect(both).toContain('1 not saved · 2 waiting</button>');
 });
});

describe('the screens (GUI pages 03 to 21)',()=>{
 it('Awareness counts every red calmly, offers the drill-down, and Undo opening only before any mark (GS-11, GS-29)',()=>{
  const html=render(view(TODAY,'feel',BLANK));
  expect(html).toContain('What should I know about today?');expect(html).toContain('2 areas have a red status.');
  expect(html).toContain('aria-label="A-Life, 1 red"');expect(html).toContain('aria-label="Show the 2 red areas" data-control="awareness.show-reds">Show the 2 areas ›</button>');
  expect(html).toContain('aria-label="Undo opening; today will not be open" data-control="awareness.undo-opening">Undo opening</button>');
  expect(html).toContain('aria-label="Continue to Feel" data-control="awareness.continue">Continue: Feel</button>');
  expect(render(view(TODAY,'feel'))).not.toContain('Undo opening');
  expect(render(view(TODAY,'feel',BLANK),null,{reflections:{A1:'kept'}})).not.toContain('Undo opening');
  const drill=render(view(TODAY,'feel'),{screen:'awareness',detail:'reds'});
  expect(drill).toContain('aria-label="Back to the summary" data-control="awareness.summary">‹ The 2 areas</button>');
  expect(drill).toContain('aria-label="A1 Mind, status red"');expect(drill).toContain('aria-label="Add a note for A1 Mind"');
  expect(drill).not.toMatch(/class="color-trigger/);
 });
 it('Feel asks four optional measures, each Not set until touched, and a note (GS-08, GS-20)',()=>{
  const html=render(view(TODAY,'feel'),{screen:'check-in'});
  expect(html).toContain('How am I arriving today?');
  for(const name of ['Energy','Mood','Stress','Motivation'])expect(html).toContain('aria-label="'+name+', not set"');
  expect(html).not.toContain('Calm</button>');
  expect(html).toContain('class="bar-next dark" aria-label="Start planning" data-control="check-in.start-planning">Start planning</button>');
  const set=render(view(TODAY,'feel',FOUR,{checkIn:{...NO_ANSWERS,energy:6,note:'Slept badly'}}),{screen:'check-in'});
  expect(set).toContain('aria-valuetext="6 of 10"');expect(set).toContain('aria-label="Clear Energy"');expect(set).toContain('>Slept badly</textarea>');
 });
 it('the overview shows each category’s pairs and the day’s count (GS-08, GS-24)',()=>{
  const blank=render(view(TODAY,'plan',BLANK));
  expect(blank).toContain('Nothing planned yet. Tap a category to start planning there.');
  expect(blank).toContain('aria-label="A · Life, 0 planned. Plan A-Life"');
  const html=render(view(TODAY,'plan'));
  expect(html).toContain('4 planned today, 1 of them sub-buckets inside a row.<br/>1 red · 1 yellow · 1 green · 1 done');
  expect(html).toContain('class="bar-back dark" aria-label="Back to Feel" data-control="overview.back-to-feel">‹ Back to Feel</button>');
  expect(html).toContain('aria-label="Continue to A–G planning" data-control="overview.continue">Continue: A–G</button>');
 });
 it('A to G lists one category’s buckets with the square’s meaning in words, names without their code (GS-09, GS-25)',()=>{
  const html=render(view(TODAY,'plan'),{screen:'planning',category:'a'});
  expect(html).toContain('data-screen="planning" data-category="a"');
  expect(html).toContain('A · Life, 1 of 2, 3 planned');expect(html).toContain('3 planned</span>');
  expect(html).toContain('aria-label="Open A1 Mind&#x27;s page"');expect(html).not.toContain('A1-Mind<');
  expect(html).toContain('class="meaning red">Bad if missed</span>');expect(html).toContain('class="meaning yellow">Warning</span>');
  expect(html).toContain('aria-label="Body: 1 of 1 sub-buckets planned. Open Body&#x27;s page">1 of 1 planned ›</button>');
  expect(html).toContain('aria-label="Back to the overview" data-control="planning.back">‹ Overview</button>');expect(html).toContain('>Next: B · Things</button>');
  expect(render(view(TODAY,'plan'),{screen:'planning',category:'b'})).toContain('>Continue: Detailed thinking</button>');
  expect(rowName({itemId:'A1',name:'A1-Mind'})).toBe('Mind');expect(rowName({itemId:'A1',name:'A1-'})).toBe('A1-');
 });
 it('detailed thinking lists the selected buckets in map order, a child in its unselected parent’s place (GS-10, GS-22)',()=>{
  const rows=FOUR.map(row=>row.itemId==='A2'?{...row,actionStatusDay:'white' as const}:row),v=view(TODAY,'plan',rows);
  expect(selectedRows(v).map(x=>x.itemId)).toEqual(['A1','A21']);
  const list=render(v,{screen:'thinking'});
  expect(list).toContain('Your 2 selected buckets');expect(list).toContain('A2 Body · not selected, so not visited');
  expect(list).toContain('>Start: A1 Mind</button>');
  expect(crumbOf(v,selectedRows(v)[1],['A1','A21'])).toBe("A-Life › A2 Body › A21 Fasting · Body isn't selected, so Fasting comes in its place");
  const step=render(v,{screen:'thinking',item:'A21'});
  expect(step).toContain('Selected bucket 2 of 2');expect(step).toContain('class="bar-next dark" data-control="thinking.start-do">Start Do</button>');
  expect(step).toContain('What is today&#x27;s engagement?');expect(step).toContain('>Not today</button>');
  // Done for today made A1 blue: its step stays, at its place in the list, with the Done line (GS-23).
  const done=render(view(TODAY,'plan',FOUR.map(row=>row.itemId==='A1'?{...row,actionStatusDay:'blue' as const}:row)),{screen:'thinking',item:'A1'});
  expect(done).toContain('Selected bucket 1 of 3');expect(done).toContain('role="radiogroup" aria-label="For today, Mind"');expect(done).toContain('role="radio" aria-checked="true" data-option="done">Done for today</button>');
  expect(done).toContain('Done for today made the square blue. Status stays red');
  const nothing=render(view(TODAY,'plan',BLANK),{screen:'thinking'});
  expect(nothing).toContain('Nothing is selected for today.');expect(nothing).toContain('class="bar-next dark" data-control="thinking.start-do">Start Do</button>');
 });
 it('the workspace shows its place, its own marks, Current Focus, the reflection and its children (GS-21)',()=>{
  const html=render(view(TODAY,'plan'),{screen:'workspace',view:true,item:'A2'},{reflections:{A2:'Walk at noon'}});
  expect(html).toContain('A-Life › A2 Body · opened from ');expect(html).toContain('Nothing recorded.');
  expect(html).toContain('Within Body');expect(html).toContain('data-code="A21"');
  expect(html).toContain('>Walk at noon</textarea>');expect(html).toContain('Saved in your tracker');
  expect(html).toContain('role="radiogroup" aria-label="For today, Body"');expect(html).toContain('role="radio" aria-checked="true" data-option="still">Still to do today</button>');
  expect(html).not.toContain('>Not today</button>');
  const feel=render(view(TODAY,'feel'),{screen:'workspace',view:true,item:'A2'});
  expect(feel).toContain('You can change today&#x27;s plan once planning starts.');
  expect(render(view(TODAY,'plan'),{screen:'workspace',view:true,item:'Z9'})).toContain('Z9 isn&#x27;t in your tracker any more.');
 });
 it('Do lists the planned luckets with Current Focus, names that open their page, and how many are done (GS-12)',()=>{
  const html=render(view(TODAY,'do'));
  expect(html).toContain('<p>1 of 4 done</p>');expect(html).toContain('class="lucket-row do-card done" data-code="B1"');
  expect(html).toContain('Call the bank');expect(html).toContain('aria-label="Open A1 Mind&#x27;s page"');
  expect(html).toContain('aria-label="Mark A1 Mind done"');expect(html).toContain('aria-label="Action for Mind: red, bad if missed. Tap for yellow."');
  expect(html).toContain('class="bar-back dark" aria-label="Back to Plan" data-control="do.back-to-plan">‹ Back to Plan</button>');
  expect(html).toContain('class="bar-next dark" aria-label="Go to Close" data-control="do.go-to-close">Go to Close</button>');
  expect(render(view(TODAY,'do',BLANK))).toContain('Nothing is planned for today.');
 });
 it('Close shows the counts and checks; waiting changes wait, refused ones stop it (GS-19)',()=>{
  const html=render(view(TODAY,'close'));
  expect(html).toContain('Review <time dateTime="2026-12-08">Tuesday, Dec 8</time>');
  expect(html).toContain('aria-label="Planned 4, done 1, under control 1, not today 0, to resolve 2"');expect(html).toContain('Not yet: Every planned lucket has an outcome.');
  expect(html).toMatch(/aria-label="Close day, Tuesday, Dec 8" aria-disabled="true"/);
  expect(html).toContain('Close day saves a copy of your whole tracker in the History folder in your Google Drive');
  expect(html).toContain('Avoid editing your tracker in Google Sheets while Close day runs.');expect(html).not.toContain('History tab');
  const local=render(view(TODAY,'close'),null,{mode:'local'});
  expect(local).toContain('Close day saves today in this browser');expect(local).not.toContain('Google Sheets');
  const queued=[{itemId:'A1',field:'day' as const},{itemId:'A2',field:'day' as const}];
  expect(render(view(TODAY,'close'),null,{queued,sync:sync('waiting',2)})).toContain('2 changes are waiting. Close day sends them first.');
  expect(render(view(TODAY,'close'),null,{unsaved:[{itemId:'A1',field:'actionStatusDay'}]})).toContain('1 change was not saved. ');
  // A refusal already shown no longer stops Close (DC-27). Green may stay, so A2 isn't listed among the open rows.
  const refused=(seen:boolean)=>render(view(TODAY,'close',FOUR.map(row=>row.itemId==='A1'||row.itemId==='A2'?{...row,actionStatusDay:'green' as const}:row)),null,
   {unsaved:[{itemId:'A2',field:'actionStatusDay'}],sync:sync('saved',0,{notSaved:[{itemId:'A2',field:'day',to:'blue',seen}]})});
  expect(refused(false)).toContain('Not yet: Your tracker has every change made today.');
  expect(refused(true)).toContain('Passed: Your tracker has every change made today.');
  expect(render(view(TODAY,'close',BLANK))).toContain('Nothing was planned today.');
 });
 it('Closed says when the day closed and offers only tomorrow, dark',()=>{
  process.env.TZ='America/Toronto';
  const html=render(view(null,'new-day',FOUR,{lastClosedDay:TODAY,closedAt:'2026-12-09T03:41:00Z'}));
  expect(html).toContain('Closed at 22:41');expect(html).not.toContain('History tab');
  expect(render(view(null,'new-day',FOUR,{lastClosedDay:TODAY,closedAt:'2026-12-09T03:41:00Z'}),null,{closedCopy:{fileId:'f',name:'2026-12-08 — LifeBuckets — 2026-12-09T03-41-00Z'}}))
   .toContain('Saved to History as 2026-12-08 — LifeBuckets — 2026-12-09T03-41-00Z');
  expect(render(view(null,'new-day',FOUR,{lastClosedDay:TODAY,closedAt:'2026-12-09T03:41:00Z'}),null,{mode:'local'})).toContain('Saved in this browser.');
  expect(html).toMatch(/class="bar-next dark" aria-describedby="([^"]+)" data-control="closed.plan-tomorrow">Plan Wednesday, Dec 9 now<\/button>[^]*id="\1">Or rest\./);
 });
 it('formats short days and weekdays without the device time zone',()=>{
  process.env.TZ='Pacific/Kiritimati';
  expect(shortDay('2026-12-05')).toBe('Dec 5');expect(weekday('2026-12-09')).toBe('Wednesday');
 });
});

describe('10’s R1 fixes',()=>{
 it('M1: Close day closes only when the fresh counts equal those shown at the tap, after any waiting change is sent',()=>{
  const v=view(TODAY,'close'),shown='4/1/1/0/2',moved=view(TODAY,'close',FOUR.map(row=>row.itemId==='A21'?{...row,actionStatusDay:'blue' as const}:row));
  expect(closeDecision(shown,v,{sync:sync('saved',0),queued:[]})).toBe('close');
  expect(closeDecision(shown,moved,{sync:sync('saved',0),queued:[]})).toBe('moved');
  expect(closeDecision(shown,v,{sync:sync('paused',1),queued:[{itemId:'A1',field:'day'}]})).toBe('paused');
  expect(closeDecision(shown,v,{sync:sync('waiting',1),queued:[{itemId:'A1',field:'day'}]})).toBe('waiting');
  expect(closeDecision(shown,v,{sync:sync('saved',0,{notSaved:[{itemId:'A2',field:'day',to:'blue',seen:false}]}),queued:[]})).toBe('refused');
  expect(closeDecision(shown,undefined,{sync:sync('saved',0),queued:[]})).toBe('unread');
 });
 it('M2: a step inside a view stays a view and keeps the Return chain; a menu step leaves it',()=>{
  const chain=[{address:{screen:'thinking',item:'A1'} as Address,scrollY:420,label:'Detailed thinking'}];
  expect(stepWithin({screen:'awareness',detail:'reds'},true,chain)).toEqual({address:{screen:'awareness',detail:'reds',view:true},stack:chain});
  expect(stepWithin({screen:'planning',category:'b'},true,chain)).toEqual({address:{screen:'planning',category:'b',view:true},stack:chain});
  expect(stepWithin({screen:'do'},true,chain,true)).toEqual({address:{screen:'do'},stack:[],last:{screen:'do'}});
  expect(stepWithin({screen:'overview'},false,[])).toEqual({address:{screen:'overview'},stack:[],last:{screen:'overview'}});
 });
 it('M3: the ask names the one row whose focus or reflection the screen shows',()=>{
  expect(askFor({screen:'workspace',view:true,item:'A2'},['A2','A21'],null)).toEqual({screen:'workspace',step:null,itemIds:['A2','A21'],item:'A2'});
  expect(askFor({screen:'thinking',item:'A21'},['A21'],null)).toEqual({screen:'thinking',step:null,itemIds:['A21'],item:'A21'});
  expect(askFor({screen:'thinking'},['A1','A21'],null)).toEqual({screen:'thinking',step:'list',itemIds:['A1','A21']});
  expect(askFor({screen:'do'},['A1','A2'],null)).toEqual({screen:'do',step:null,itemIds:['A1','A2']});
  expect(askFor({screen:'check-in'},[],NO_ANSWERS)).toEqual({screen:'feel',step:'check-in',itemIds:[],checkIn:NO_ANSWERS});
 });
});

describe('Sprint 012: outcomes, local mode and Drive (GUI pages 02, 08, 09, 18, 19, 27 and 32)',()=>{
 const notToday=(id:string,previous:CellColor='red')=>({outcomes:{[id]:{outcome:'not today' as const,previous}}});
 const withOutcome=(phase:Cycle['phase'],id:string,rows=FOUR)=>makeMapView({openDay:TODAY,cycle:cycle(TODAY,phase),
  rows:rows.map(r=>r.itemId===id?{...r,actionStatusDay:'white' as const}:r),readAt:'2026-12-08T12:00:00Z',...notToday(id)});
 it('A to G reads a white Not today square as "Not today", and the overview keys it and dashes its pair',()=>{
  const plan=render(withOutcome('plan','A1'),{screen:'planning',category:'a'});
  expect(plan).toContain('class="meaning not-today">Not today</span>');expect(plan).toContain('3 planned</span>');
  const overview=render(withOutcome('plan','A1'));
  expect(overview).toContain('not today</li>');expect(overview).toContain('indicator square white not-today');
  expect(overview).toContain('1 yellow · 1 green · 1 done · 1 not today');
 });
 it('Do leaves a Not today item out and counts it apart; Close counts it and lets it stay',()=>{
  const doing=render(withOutcome('do','A1'));
  expect(codes(doing)).toEqual(['A2','A21','B1']);expect(doing).toContain('1 not today</p>');
  const closing=render(withOutcome('close','A1'));
  expect(closing).toContain('aria-label="Planned 4, done 1, under control 1, not today 1, to resolve 1"');
  expect(closing).toContain('role="radiogroup" aria-label="For today, Body"');
  expect(closing).toMatch(/role="radio" aria-checked="true" data-option="still">Still to do today<\/button>/);expect(closing).toContain('>Not today</button>');
 });
 it('local mode shows the notice on every screen, says Saved in this browser, and keeps phase buttons working offline',()=>{
  const local=render(view(TODAY,'do'),null,{mode:'local',registration:{state:'local',regId:'r',driveAllowed:true,formerLink:false,local:null},online:false});
  expect(local).toContain('aria-label="Where your work is saved"');
  expect(local).toContain('data-state="saved" aria-label="Saved in this browser. Show details"');
  expect(local).toContain('class="bar-next dark" aria-label="Go to Close" data-control="do.go-to-close">Go to Close</button>');
  expect(render(view(TODAY,'do'),{screen:'tree',view:true},{mode:'local'})).toContain('aria-label="Where your work is saved"');
  expect(render(view(TODAY,'do'))).not.toContain('Where your work is saved');
 });
 it('shows Drive needs approval with Reconnect, and Close day waits for it',()=>{
  const approval=render(view(TODAY,'close'),null,{driveApproval:'disconnected',offline:'2026-12-08T11:00:00Z'});
  expect(approval).toContain('Google is disconnected, so LifeBuckets can’t open or save your tracker.');
  expect(approval).toContain('Reconnect Google to close the day.');
 });
});

describe('Close day’s recovery words (GUI page 29)',()=>{
 it('words each refusal, and a copy kept as "(not verified)" apart from one that wasn’t saved',()=>{
  expect(closeWording('copy_failed','x')).toBe('Your day is still open. The copy couldn’t be saved.');
  const name='(not verified) 2026-12-12 — LifeBuckets — 2026-12-12T21-40-00Z';
  expect(closeWording('copy_failed','x',{kept:[{id:'file-9',name}]})).toBe('Your day is still open. The copy couldn’t be checked. LifeBuckets kept it in History as "'+name+'", and the next try makes a new one.');
  expect(closeWording('copy_failed','x',{kept:[{id:'file-9'}]})).toBe(COPY_NOT_CHECKED);
  expect(closeWording('copy_failed','x',{kept:[]})).toBe('Your day is still open. The copy couldn’t be saved.');
  expect(closeWording('close_in_progress','x')).toBe('This day is being closed in another tab or device.');
  expect(closeWording('something_new','From the server.')).toBe('From the server.');
 });
});

describe('the menu (GUI page 22)',()=>{
 const inMenu=(v:ReturnType<typeof view>,extra:Partial<CycleContext>={})=>{
  const context:CycleContext={view:v,today:TODAY,actions,offline:false,trusted:true,canMark:true,assistant:false,busy:false,pending:0,
   unsaved:[],queued:[],reflections:{},send:async()=>true,error:'',focusTick:0,draft:null,setDraft:nothing,phase:v.openDay?'plan':null,
   address:{screen:'overview'},isView:false,go:nothing,open:nothing,back:nothing,returnLabel:'Overview',origin:'Overview',editable:true,plainMarks:false,
   setShown:nothing,thinkingIds:[],mode:'linked',localClosed:false,connecting:false,...extra};
  return renderToStaticMarkup(createElement(CycleProvider,{value:context},createElement(Menu,{onClose:nothing})));
 };
 it('lists every screen by group, marks the current one, and leaves the tree out with no day open',()=>{
  const html=inMenu(view(TODAY,'plan'));
  expect(html).toContain('data-screen="menu"');expect(html).toContain('aria-label="Whole-life overview, current screen"');
  expect(html).toContain('>LifeBuckets tree <span aria-hidden="true">›</span></button>');
  expect(html).toContain('Opening a screen here never moves your day.');
  const closed=inMenu(view(null,'new-day'),{phase:null,address:{screen:'new-day'}});
  expect(closed).toContain('No day open');expect(closed).toContain('Awareness · No day is open');expect(closed).not.toContain('LifeBuckets tree');
  expect(inMenu(view(TODAY,'plan'),{assistant:true})).toContain('Assistant, full page ↗');
 });
});
