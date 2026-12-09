import {describe,it,expect,afterEach} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import DailyCycle,{CycleProvider,counts,hasMarks,luckets,shortDay,weekday,type CycleActions,type CycleContext} from './DailyCycle';
import {CheckInScreen} from './Feel';
import {CloseScreen} from './CloseDay';
import {plannedParts} from './Plan';
import {makeMapView,type Cycle,type CellColor,type TrackerRow} from '../../data/model';

const TODAY='2026-12-08',YESTERDAY='2026-12-07';
const r=(itemId:string,level:TrackerRow['level'],category:string,bucket='',subBucket='',status:CellColor='white',day:CellColor='white',currentFocus=''):TrackerRow=>
 ({itemId,level,category,bucket,subBucket,name:subBucket||bucket||category,status,actionStatusDay:day,currentFocus});
/** GUI page 14's F-FOUR: A1 red, A2 yellow, A21 green, B1 blue and B2 white Day cells; A1 and B2 have a red Status. */
const FOUR=[r('A','category','A-Life'),r('A1','bucket','A-Life','Mind','','red','red','Call the bank'),r('A2','bucket','A-Life','Body','','yellow','yellow'),
 r('A21','sub-bucket','A-Life','Body','Fasting','green','green'),r('B','category','B-Things'),r('B1','bucket','B-Things','Mastercard','','white','blue'),
 r('B2','bucket','B-Things','EmployInsurance','','red','white','Fill the report')];
const BLANK=FOUR.map(row=>({...row,actionStatusDay:'white' as const}));
const cycle=(openDay:string|null,phase:Cycle['phase'],extra:Partial<Cycle>={}):Cycle=>({phase,revision:4,changedAt:null,openedAt:null,
 lastClosedDay:YESTERDAY,closedAt:'2026-12-07T22:41:00Z',checkIn:openDay?{energy:null,moods:[],note:null}:null,...extra});
const view=(openDay:string|null,phase:Cycle['phase'],rows=FOUR,extra:Partial<Cycle>={})=>
 makeMapView({openDay,cycle:cycle(openDay,phase,extra),rows,readAt:'2026-12-08T12:00:00Z'});
const none=async()=>{};
const actions:CycleActions={moveDay:none,setColor:none,stepColor:async()=>true,refresh:async()=>undefined,reload:none};
const render=(v:ReturnType<typeof view>,props:Record<string,unknown>={})=>
 renderToStaticMarkup(createElement(DailyCycle,{view:v,today:TODAY,onSignOut:()=>{},onLink:none,actions,...props}));
const inContext=(screen:(props:any)=>ReturnType<typeof CloseScreen>,extra:Partial<CycleContext>,props={})=>{
 const context:CycleContext={view:view(TODAY,'close'),today:TODAY,offline:false,busy:false,pending:0,unsaved:[],actions,
  send:async()=>true,error:'',focusTick:0,draft:null,setDraft:()=>{},...extra};
 return renderToStaticMarkup(createElement(CycleProvider,{value:context},createElement(screen,props)));
};
const codes=(html:string)=>[...html.matchAll(/class="lucket-row[^"]*" data-code="([^"]+)"/g)].map(m=>m[1]);
const categories=(html:string)=>(html.match(/class="category-row"/g)||[]).length;
const TZ=process.env.TZ;
afterEach(()=>{process.env.TZ=TZ});

describe('which luckets each screen lists (GS-14, S009-AC18)',()=>{
 it('shows the map only in Plan, red Status on Feel, planned squares on Do, red and yellow on Close, and none otherwise',()=>{
  const screens:[string,ReturnType<typeof view>,number,string[]][]=[
   ['New day',view(null,'new-day'),0,[]],['Feel',view(TODAY,'feel'),0,['A1','B2']],['Plan',view(TODAY,'plan'),2,['A1','A2','A21','B1','B2']],
   ['Do',view(TODAY,'do'),0,['A1','A2','A21','B1']],['Close',view(TODAY,'close'),0,['A1','A2']],
   ['Closed',view(null,'new-day',FOUR,{lastClosedDay:TODAY}),0,[]]];
  for(const [name,v,cats,rows] of screens){const html=render(v);expect([categories(html),codes(html)],name).toEqual([cats,rows])}
 });
 it('lists every red Status on Feel, never trimmed, with nothing to press (GS-11)',()=>{
  const red30=[r('R','category','R-Red'),...Array.from({length:30},(_,i)=>r('R'+String(i+1).padStart(2,'0'),'bucket','R-Red','Red '+(i+1),'','red')),
   r('S','category','S-Other'),...Array.from({length:5},(_,i)=>r('S0'+(i+1),'bucket','S-Other','Other '+(i+1),'','green'))];
  const html=render(view(TODAY,'feel',red30));
  expect(codes(html)).toEqual(Array.from({length:30},(_,i)=>'R'+String(i+1).padStart(2,'0')));
  const card=html.slice(html.indexOf('class="cycle-card urgent"'),html.indexOf('</section>',html.indexOf('class="cycle-card urgent"')));
  expect(card).not.toMatch(/<button|<a |<input|<textarea|More colors/);
  expect(card).toContain('Red 1<span class="sr-only">, Status red</span>');
  expect(render(view(TODAY,'feel',BLANK.map(row=>({...row,status:'green' as const}))))).toContain('Nothing is red in your tracker.');
 });
 it('counts and orders luckets in map order, leaving categories out',()=>{
  expect(luckets(view(TODAY,'plan')).map(row=>row.itemId)).toEqual(['A1','A2','A21','B1','B2']);
  expect(counts(view(TODAY,'plan'))).toEqual({red:1,yellow:1,green:1,blue:1,planned:4,done:1,open:3,unresolved:2});
  expect(hasMarks(view(TODAY,'feel',BLANK))).toBe(false);
  expect(hasMarks(view(TODAY,'feel',BLANK.map(row=>row.itemId==='B'?{...row,actionStatusDay:'unknown' as const}:row)))).toBe(true);
 });
});

describe('the frame: steps bar, headings and action bar (GUI pages 01 to 04)',()=>{
 it('shows the steps bar only while a day is open, with earlier steps as Back',()=>{
  const html=render(view(TODAY,'do'));
  expect(html).toContain('<nav class="steps-bar" aria-label="Day steps">');
  for(const label of ['aria-label="Go back to Feel"','aria-label="Go back to Plan"','aria-current="step" aria-label="Do, current step"',
   'aria-disabled="true" aria-label="Close, not reached yet"'])expect(html).toContain(label);
  for(const v of [view(null,'new-day'),view(null,'new-day',FOUR,{lastClosedDay:TODAY}),view(YESTERDAY,'do')])expect(render(v)).not.toContain('steps-bar');
 });
 it('New day offers only Open today, for the device’s date, and Close day is no longer in the account panel',()=>{
  const html=render(view(null,'new-day'));
  expect(html).toContain('<time dateTime="2026-12-08">Tuesday, Dec 8</time>');
  expect(html).toContain('New day · not open yet');
  expect(html).toContain('aria-label="Open today, Tuesday, Dec 8"');
  expect(html).not.toContain('bar-back');
  for(const v of [view(null,'new-day'),view(TODAY,'plan'),view(TODAY,'close')])expect(render(v)).not.toMatch(/>Close day</);
 });
 it('says an older day is still open, and how long ago',()=>{
  const html=render(view('2026-12-05','plan'));
  expect(html).toContain('aria-label="Saturday, Dec 5 is still open"');
  expect(html).toContain('<strong>Saturday, Dec 5 is still open.</strong> That was 3 days ago.');
  expect(html).toContain('aria-label="Go back to Saturday, Dec 5">← Dec 5</button>');
  expect(html).toContain('aria-label="Review and close Saturday, Dec 5">Review and close Dec 5 →</button>');
  expect(codes(html)).toEqual([]);
  expect(render(view(YESTERDAY,'do'))).toContain('That was yesterday.');
 });
 it('labels a day planned ahead',()=>{
  expect(render(view('2026-12-09','feel'))).toContain('Planned ahead');
  expect(render(view(TODAY,'feel'))).not.toContain('Planned ahead');
 });
 it('is read-only offline: every move and mark is disabled, with the reason',()=>{
  const offline='2026-12-08T12:05:00Z';
  expect(render(view(null,'new-day'),{offline})).toMatch(/Opening a day needs a connection\.[^]*aria-label="Open today, Tuesday, Dec 8" aria-disabled="true"/);
  const plan=render(view(TODAY,'plan'),{offline});
  expect(plan).toContain('Offline · loaded ');
  expect((plan.match(/class="color-trigger"/g)||[]).length).toBe((plan.match(/class="color-trigger" aria-label="[^"]*" aria-disabled="true" title="Offline · read-only"/g)||[]).length);
  expect(plan).toContain('aria-label="Go back to Feel" aria-disabled="true"');
  expect(render(view(TODAY,'do'),{offline})).toContain('aria-label="Mark A1 Mind done" aria-disabled="true"');
 });
 it('shows a notice from the controller, such as a change made elsewhere',()=>{
  expect(render(view(TODAY,'do'),{notice:'Your tracker changed elsewhere. This is where your day stands now.'}))
   .toContain('role="status">Your tracker changed elsewhere. This is where your day stands now.</p>');
 });
});

describe('the phase screens (GUI pages 05 to 10)',()=>{
 it('Feel offers Back only while no Day cell holds a color',()=>{
  expect(render(view(TODAY,'feel',BLANK))).toContain('aria-label="Back to New day; today will not be open"');
  const marked=render(view(TODAY,'feel'));
  expect(marked).not.toContain('Back to New day');
  expect(marked).toContain('<span class="bar-back" aria-hidden="true"></span>');
  expect(marked).toContain('aria-label="Next: Check in">Next: Check in →</button>');
 });
 it('the check-in shows the saved answers, and is read-only offline',()=>{
  const v=view(TODAY,'feel',FOUR,{checkIn:{energy:3,moods:['Calm','Tired'],note:'Slept badly'}});
  const html=inContext(CheckInScreen,{view:v},{onBack:()=>{}});
  expect(html).toContain('How are you today?');
  expect(html).toContain('role="radiogroup" aria-label="Energy, from 1 drained to 5 full of energy"');
  expect(html).toContain('role="radio" aria-checked="true" aria-label="3"');
  expect(html).toContain('aria-label="1, drained"');expect(html).toContain('aria-label="5, full of energy"');
  expect((html.match(/aria-pressed="true"/g)||[]).length).toBe(2);
  expect(html).toContain('maxLength="280" placeholder="A few words…"');
  expect(html).toContain('>Slept badly</textarea>');
  const offline=inContext(CheckInScreen,{view:v,offline:true},{onBack:()=>{}});
  expect(offline).toContain('Saving a check-in needs a connection.');
  expect(offline).toMatch(/<textarea[^>]*disabled=""/);
 });
 it('Plan counts the planned squares by color and never blocks Next',()=>{
  const html=render(view(TODAY,'plan'));
  expect(html).toContain('<strong>4 planned today</strong><span>1 red · 1 yellow · 1 green · 1 done</span>');
  expect(html).toContain('aria-label="Next: Do">Next: Do →</button>');
  expect(render(view(TODAY,'plan',BLANK))).toContain('<strong>Nothing planned yet</strong><span>Tap a square to plan it: once for yellow, twice for green.</span>');
  expect(plannedParts({...counts(view(TODAY,'plan')),red:0,yellow:2})).toBe('2 yellow · 1 green · 1 done');
 });
 it('Do lists the planned luckets with Current Focus and how many are done (GS-12)',()=>{
  const html=render(view(TODAY,'do'));
  expect(html).toContain('<p>1 of 4 done</p>');
  expect(html).toContain('role="progressbar" aria-label="Done today" aria-valuemin="0" aria-valuemax="4" aria-valuenow="1"');
  expect(html).toContain('class="lucket-row do-card done" data-code="B1"');
  expect(html).toMatch(/data-code="B1"[^]*✓ <\/span>Done<\/span>/);
  expect(html).toContain('Call the bank');
  expect(html).toContain('aria-label="Mark A1 Mind done"');
  expect(html).toContain('aria-label="Action for Mind: red. Tap for yellow."');
  expect(render(view(TODAY,'do',BLANK))).toContain('Nothing is planned for today.');
  const allDone=FOUR.map(row=>['A1','A2','A21'].includes(row.itemId)?{...row,actionStatusDay:'blue' as const}:row);
  expect(render(view(TODAY,'do',allDone))).toContain('4 of 4 done · everything planned is done');
 });
 it('Close shows the counts and checks, and keeps Close day disabled until they pass',()=>{
  const html=render(view(TODAY,'close'));
  expect(html).toContain('Review <time dateTime="2026-12-08">Tuesday, Dec 8</time>');
  expect(html).toContain('aria-label="Planned 4, done 1, still open 3"');
  expect(html).toContain('Not yet: Every planned lucket has an outcome.');
  expect(html).toContain('aria-label="Mark A1 Mind done"');expect(html).toContain('aria-label="A2 Body: not today"');
  expect(html).toMatch(/aria-disabled="true" aria-describedby="[^"]+ [^"]+">Close Tuesday, Dec 8<\/button>/);
  expect(html).toContain('Close day saves today in your tracker&#x27;s History tab, then clears today&#x27;s Action squares.');
  const unsaved=inContext(CloseScreen,{unsaved:[{itemId:'A1',field:'actionStatusDay'}]});
  expect(unsaved).toContain('Not yet: Your tracker has every change made today.<span class="check-problem"> 1 change was not saved. ');
  expect(inContext(CloseScreen,{pending:1})).toContain('Checking… Your tracker has every change made today.');
  const clear=inContext(CloseScreen,{view:view(TODAY,'close',BLANK)});
  expect(clear).toContain('Nothing was planned today.');expect(clear).toContain('Passed: Every planned lucket has an outcome.');
 });
 it('Closed says when the day closed and offers only tomorrow',()=>{
  process.env.TZ='America/Toronto';
  const html=render(view(null,'new-day',FOUR,{lastClosedDay:TODAY,closedAt:'2026-12-09T03:41:00Z'}));
  expect(html).toContain('Closed at 22:41');
  expect(html).toContain('This day is saved in your tracker&#x27;s History tab.');
  expect(html).toMatch(/aria-describedby="([^"]+)">Plan Wednesday, Dec 9 now<\/button>[^]*id="\1">Or rest\. After midnight this page shows Wednesday as a new day\./);
  expect(html).not.toContain('steps-bar');expect(html).not.toContain('bar-back');
 });
 it('formats short days and weekdays without the device time zone',()=>{
  process.env.TZ='Pacific/Kiritimati';
  expect(shortDay('2026-12-05')).toBe('Dec 5');expect(weekday('2026-12-09')).toBe('Wednesday');
 });
});
