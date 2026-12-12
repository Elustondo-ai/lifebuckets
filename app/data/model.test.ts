import { describe,it,expect } from 'vitest';
import {validDay,displayDay,makeView} from './model';
const base={ownerId:'a',itemId:'C',category:'C — Work',bucket:'',subBucket:'',subSubBucket:'',name:'Work',kind:'category',sortOrder:0};
const child={...base,itemId:'C1',name:'Work-Plan',kind:'lucket',bucket:'C1 Work-Plan',sortOrder:1,status:'red',actionDay:'2026-09-08',actionStatusDay:'green'};
describe('business dates and hierarchy',()=>{
 it('rejects impossible calendar dates',()=>{expect(validDay('2026-02-29')).toBe(false);expect(validDay('2024-02-29')).toBe(true);expect(validDay('2026-9-09')).toBe(false)});
 it('formats without the device timezone',()=>{const previous=process.env.TZ;try{for(const tz of ['Pacific/Honolulu','Pacific/Kiritimati','America/Argentina/Buenos_Aires']){process.env.TZ=tz;expect(displayDay('2026-09-09')).toBe('Wednesday, Sep 9')}}finally{process.env.TZ=previous}});
 it('keeps a stale action out of the open day',()=>{const v=makeView('a',{openDay:'2026-09-09'},[{id:'c1',data:child},{id:'c',data:base}]);expect(v.groups[0].children[0]).toMatchObject({status:'red',actionStatus:null,actionDay:'2026-09-08',actionAvailable:false})});
 it('does not initialize a missing day',()=>expect(makeView('a',{},[]).openDay).toBe(null));
 it('rejects missing levels and missing categories',()=>{expect(()=>makeView('a',{},[{id:'x',data:{...child,subSubBucket:'orphan'}}])).toThrow('intermediate');expect(()=>makeView('a',{},[{id:'x',data:child}])).toThrow('category')});
 it('rejects owner mismatch and malformed date',()=>{expect(()=>makeView('b',{},[{id:'c',data:base}])).toThrow('Owner');expect(()=>makeView('a',{openDay:'yesterday'},[])).toThrow('date')});
});
import {parseTracker,makeMapView,localDay,addDays,daysBetween,nextColor,opening,validCheckIn,choiceOf,dayCounts,stillToDoColor,
 type TrackerRow,type Cycle,type CellColor} from './model';
const r=(itemId:string,level:TrackerRow['level'],category:string,bucket='',subBucket='',extra:Partial<TrackerRow>={}):TrackerRow=>
 ({itemId,level,category,bucket,subBucket,name:subBucket||bucket||category,status:'white',actionStatusDay:'white',currentFocus:'',...extra});
const cycleOf=(openDay:string|null,extra:Partial<Cycle>={}):Cycle=>({phase:openDay?'plan':'new-day',revision:3,
 changedAt:'2026-12-01T13:05:12Z',openedAt:openDay?'2026-12-01T12:58:40Z':null,lastClosedDay:'2026-11-30',
 closedAt:'2026-12-01T03:41:09Z',checkIn:openDay?{energy:3,mood:7,stress:null,motivation:0,note:null}:null,...extra});
const answer=(rows:TrackerRow[],openDay:string|null='2026-12-01',cycle:Partial<Cycle>={})=>
 ({openDay,cycle:cycleOf(openDay,cycle),rows,readAt:'2026-12-01T12:00:00Z'});
const rows=[r('A','category','Life'),r('A1','bucket','Life','Mind','',{status:'blue',actionStatusDay:'green',currentFocus:'Read'}),
 r('A1a','sub-bucket','Life','Mind','Pages',{status:'unknown'}),r('B','category','Things'),r('B1','bucket','Things','Home'),r('A2','bucket','Life','Body')];
describe('tracker answers and the nested map',()=>{
 it('nests categories, buckets and sub-buckets in sheet order',()=>{
  const v=makeMapView(parseTracker(answer(rows)));
  expect(v.groups.map(g=>g.category.itemId)).toEqual(['A','B']);
  expect(v.groups[0].buckets.map(b=>b.itemId)).toEqual(['A1','A2']);
  expect(v.groups[0].buckets[0].subBuckets.map(s=>s.name)).toEqual(['Pages']);
  expect(v.groups[0].buckets[0]).toMatchObject({status:'blue',actionStatus:'green',actionAvailable:true,currentFocus:'Read'});
  expect(v.groups[0].buckets[0].subBuckets[0].status).toBe('unknown');
 });
 it('makes every square belong to the open day',()=>{
  const v=makeMapView(parseTracker(answer(rows,null)));
  expect(v.openDay).toBe(null);
  expect(v.groups.flatMap(g=>g.buckets).every(b=>!b.actionAvailable)).toBe(true);
 });
 it('refuses answers that cannot be shown safely',()=>{
  for(const bad of [answer([{...rows[0],status:'purple' as any}]),answer([{...rows[0],level:'row' as any}]),answer(rows,'tomorrow'),
   {...answer(rows),readAt:'later'},{...answer(rows),rows:'none'},null])expect(()=>parseTracker(bad)).toThrow();
  expect(()=>makeMapView(answer([r('A1','bucket','Nowhere','Lost')]))).toThrow('parent');
  expect(()=>makeMapView(answer([rows[0],rows[0]]))).toThrow('Duplicate');
 });
 it('carries the cycle from the answer into the view, and nothing else sets it',()=>{
  const v=makeMapView(parseTracker(answer(rows,'2026-12-01',{phase:'do',revision:12})));
  expect(v.cycle).toEqual(cycleOf('2026-12-01',{phase:'do',revision:12}));
  expect(makeMapView(parseTracker(answer(rows,null))).cycle).toMatchObject({phase:'new-day',checkIn:null,lastClosedDay:'2026-11-30'});
 });
 it('reads the open day’s reflections by Item ID, none when the answer has no field, and none without a day',()=>{
  expect(parseTracker({...answer(rows),reflections:{A1:'Wrote a page'}}).reflections).toEqual({A1:'Wrote a page'});
  expect(parseTracker(answer(rows)).reflections).toEqual({});
  expect(parseTracker({...answer(rows,null),reflections:{}}).reflections).toEqual({});
  for(const bad of [{...answer(rows,null),reflections:{A1:'x'}},{...answer(rows),reflections:['x']},{...answer(rows),reflections:{A1:3}},
   {...answer(rows),reflections:{' ':'x'}}])expect(()=>parseTracker(bad)).toThrow();
 });
 it('refuses a cycle that cannot be shown safely',()=>{
  const day='2026-12-01',bad:[string|null,Partial<Cycle>|null][]=[
   [day,{phase:'later' as any}],[day,{phase:'new-day'}],[null,{phase:'plan'}],[day,{revision:-1}],[day,{revision:1.5}],
   [day,{revision:'3' as any}],[day,{changedAt:'noon'}],[day,{lastClosedDay:'yesterday'}],
   [null,{checkIn:{energy:3,mood:null,stress:null,motivation:null,note:null}}],[day,{checkIn:null}],
   [day,{checkIn:{energy:11,mood:null,stress:null,motivation:null,note:null}}],[day,{checkIn:{energy:null,mood:-1,stress:null,motivation:null,note:null}}],
   [day,{checkIn:{energy:null,mood:null,stress:4.5,motivation:null,note:null}}],[day,{checkIn:{energy:null,mood:null,stress:null,motivation:'5' as any,note:null}}],
   [day,{checkIn:{energy:null,moods:['Calm'],note:null} as any}],[day,{checkIn:{energy:null,mood:null,stress:null,note:null} as any}],
   [day,{checkIn:{energy:null,mood:null,stress:null,motivation:null,note:3 as any}}],[day,null]];
  for(const [openDay,change] of bad){
   const value={...answer(rows,openDay),...(change===null?{cycle:undefined}:{cycle:{...cycleOf(openDay),...change}})};
   expect(()=>parseTracker(value),JSON.stringify(change)).toThrow();
  }
  // A stored note longer than Feel may send, such as one migrated from Sprint 009, still reads.
  const long='Energy 3 of 5 · Calm, Tired · '+'n'.repeat(300);
  expect(parseTracker(answer(rows,day,{checkIn:{energy:null,mood:null,stress:null,motivation:null,note:long}})).cycle.checkIn?.note).toBe(long);
 });
 it('checks what Feel sends: four measures from 0 to 10 or not set, and a note of up to 280 characters',()=>{
  const none={energy:null,mood:null,stress:null,motivation:null,note:null};
  expect(validCheckIn(none)).toBe(true);
  expect(validCheckIn({energy:0,mood:10,stress:5,motivation:null,note:'n'.repeat(280)})).toBe(true);
  expect(validCheckIn({...none,note:'Only words'})).toBe(true);
  for(const bad of [{...none,energy:11},{...none,mood:-1},{...none,stress:2.5},{...none,note:'n'.repeat(281)},{energy:null,mood:null},
   {...none,moods:[]},null])expect(validCheckIn(bad)).toBe(false);
  // A longer note passes only unchanged from the tracker, so a migrated note survives Back to Feel.
  const long='n'.repeat(400);
  expect(validCheckIn({...none,note:long},long)).toBe(true);
  expect(validCheckIn({...none,note:long+'!'},long)).toBe(false);
 });
 it('reads outcomes by Item ID, keeps one only while its square is white, and refuses a bad one (S012, UI model page 20)',()=>{
  const day='2026-12-01',list=[r('A','category','Life'),r('A1','bucket','Life','Mind'),r('A2','bucket','Life','Body','',{actionStatusDay:'green'})];
  const data=parseTracker({...answer(list,day),outcomes:{A1:{outcome:'not today',previous:'red'},A2:{outcome:'not today',previous:null}}});
  expect(data.outcomes).toEqual({A1:{outcome:'not today',previous:'red'},A2:{outcome:'not today',previous:null}});
  const [mind,body]=makeMapView(data).groups[0].buckets;
  expect([mind.outcome,mind.previous,body.outcome]).toEqual(['not today','red',null]);
  expect(parseTracker(answer(list,day)).outcomes).toEqual({});
  for(const bad of [{A1:{outcome:'later'}},{A1:{outcome:'not today',previous:'pink'}},['x'],{' ':{outcome:'not today'}}])
   expect(()=>parseTracker({...answer(list,day),outcomes:bad})).toThrow();
  expect(()=>parseTracker({...answer(list,null),outcomes:{A1:{outcome:'not today',previous:null}}})).toThrow();
 });
 it('shows one choice and counts each planned item once, from the outcome and never from color (S012-AC08)',()=>{
  const row=(actionStatus:CellColor,outcome:'not today'|null=null)=>({actionStatus,outcome});
  expect([row('blue'),row('white','not today'),row('red'),row('green'),row('white'),row('unknown')].map(choiceOf))
   .toEqual(['done','not-today','still-to-do','still-to-do',null,null]);
  expect(dayCounts([row('blue'),row('blue'),row('green'),row('white','not today'),row('red'),row('yellow'),row('white'),row('unknown')]))
   .toEqual({planned:6,done:2,underControl:1,notToday:1,toResolve:2});
  expect([stillToDoColor('red'),stillToDoColor('yellow'),stillToDoColor('green'),stillToDoColor(null)]).toEqual(['red','yellow','yellow','yellow']);
 });
 it('GS-03: a tap asks for the next color, and blue or an unknown value asks for nothing',()=>{
  // Tracker value → the color the server answers → the color a tap sends, as a tracker value (GUI page 15).
  const cases:[string,CellColor,CellColor|null][]=[['blank','white','yellow'],['0','white','yellow'],['-1','yellow','green'],
   ['1','green','blue'],['-2','red','yellow'],['2','blue',null],['x','unknown',null]];
  for(const [value,shown,sent] of cases)expect(nextColor(shown),value).toBe(sent);
 });
 it('counts calendar days without the device time zone',()=>{
  const previous=process.env.TZ;
  try{
   process.env.TZ='Pacific/Kiritimati';
   expect(addDays('2026-12-31',1)).toBe('2027-01-01');expect(addDays('2026-03-01',-1)).toBe('2026-02-28');
   expect(daysBetween('2026-12-05','2026-12-08')).toBe(3);expect(daysBetween('2026-12-09','2026-12-08')).toBe(-1);
  }finally{process.env.TZ=previous}
 });
 it('picks the page on load from the stored day and phase, as UI model page 06’s cases say',()=>{
  const at=(openDay:string|null,phase:Cycle['phase'],lastClosedDay:string|null)=>({openDay,cycle:cycleOf(openDay,{phase,lastClosedDay})});
  expect(opening(at(null,'new-day','2026-12-07'),'2026-12-08')).toEqual({view:'new-day',day:'2026-12-08'});
  expect(opening(at(null,'new-day',null),'2026-12-09')).toEqual({view:'new-day',day:'2026-12-09'});
  expect(opening(at(null,'new-day','2026-12-08'),'2026-12-08'))
   .toEqual({view:'day-closed',closedDay:'2026-12-08',closedAt:'2026-12-01T03:41:09Z',tomorrow:'2026-12-09'});
  expect(opening(at('2026-12-08','do','2026-12-07'),'2026-12-08')).toEqual({view:'resume',day:'2026-12-08',phase:'do'});
  expect(opening(at('2026-12-07','do','2026-12-06'),'2026-12-08'))
   .toEqual({view:'day-left-open',day:'2026-12-07',phase:'do',daysAgo:1,today:'2026-12-08'});
  expect(opening(at('2026-12-05','plan','2026-12-04'),'2026-12-08')).toMatchObject({view:'day-left-open',daysAgo:3});
  expect(opening(at('2026-12-09','plan','2026-12-08'),'2026-12-08')).toEqual({view:'planned-ahead',day:'2026-12-09',phase:'plan'});
  expect(opening(at('2026-12-09','plan','2026-12-08'),'2026-12-09')).toEqual({view:'resume',day:'2026-12-09',phase:'plan'});
  // A day planned ahead and closed early: only the day after it can open, since every earlier day is closed.
  expect(opening(at(null,'new-day','2026-12-09'),'2026-12-08')).toMatchObject({view:'day-closed',tomorrow:'2026-12-10'});
 });
 it('opens the device’s own local date, not the UTC date',()=>{
  const previous=process.env.TZ;
  try{
   const instant=new Date('2026-12-01T03:00:00Z');
   process.env.TZ='America/Toronto';expect(localDay(instant)).toBe('2026-11-30');
   process.env.TZ='Pacific/Kiritimati';expect(localDay(instant)).toBe('2026-12-01');
  }finally{process.env.TZ=previous}
 });
});
import {initialOf} from './model';
describe('the avatar initial',()=>{
 it('takes the initial from the name, else the email',()=>{
  expect(initialOf('zoë Example','owner@example.test')).toBe('Z');
  expect(initialOf('  émile Zola ',null)).toBe('É');
  expect(initialOf('émile',null)).toBe('É');
  expect(initialOf('(ana) "the" García',null)).toBe('A');
  expect(initialOf('2nd Account','owner@example.test')).toBe('2');
  expect(initialOf(null,'owner@example.test')).toBe('O');
  expect(initialOf('   ','.pablo@example.test')).toBe('P');
  expect(initialOf('— !','__@example.test')).toBe('');
  expect(initialOf(undefined,undefined)).toBe('');
 });
 it('never returns more than one letter or any part of the email',()=>{
  expect(initialOf(null,'owner@example.test')).toHaveLength(1);
  expect(initialOf('straße',null)).toBe('S');
  expect(initialOf(null,'@example.test')).toBe('');
 });
});
