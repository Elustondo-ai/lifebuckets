import {describe,it,expect} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {applyChanges,applyEvent,RuleError,type LocalMove,type Shown} from './local-rules';
import {parseTracker,type TrackerData} from './model';
import type {Change} from './queue';

const DAY='2026-12-12',NOW=new Date('2026-12-12T20:00:00Z');
const tracker=(phase:'new-day'|'feel'|'plan'|'do'|'close',days:Record<string,string>={},extra:Partial<TrackerData>={}):TrackerData=>{
 const open=phase!=='new-day';
 return {openDay:open?DAY:null,readAt:'2026-12-12T09:00:00Z',reflections:{},outcomes:{},...extra,
  cycle:{phase,revision:5,changedAt:null,openedAt:open?'2026-12-12T08:00:00Z':null,lastClosedDay:'2026-12-11',closedAt:null,
   checkIn:open?{energy:null,mood:null,stress:null,motivation:null,note:null}:null},
  rows:[{itemId:'A',level:'category',category:'A-Life',bucket:'',subBucket:'',name:'A-Life',status:'white',actionStatusDay:'white',currentFocus:''},
   ...['A1','A2','A3'].map(id=>({itemId:id,level:'bucket' as const,category:'A-Life',bucket:id,subBucket:'',name:id,status:'red' as const,
    actionStatusDay:(days[id]??'white') as 'white',currentFocus:''}))]};
};
const shown=(t:TrackerData):Shown=>({openDay:t.openDay,phase:t.cycle.phase,revision:t.cycle.revision});
const day=(itemId:string,from:string,to:string):Change=>({itemId,field:'day',from,to,openDay:DAY});
const outcome=(itemId:string,from:string|null,to:string|null,square:Change['day']):Change=>({itemId,field:'outcome',from,to,openDay:DAY,day:square});
const cell=(t:TrackerData,id:string)=>t.rows.find(r=>r.itemId===id)!.actionStatusDay;
const refusal=(work:()=>unknown)=>{try{work();return null}catch(e){return e instanceof RuleError?e.code:'other'}};

describe('local changes, as the server checks them (UI model pages 04 and 20)',()=>{
 it('saves a change whose cell holds `from`, counts one already holding `to` as saved, and refuses the rest',()=>{
  const {tracker:t,results}=applyChanges(tracker('plan',{A2:'blue'}),[day('A1','white','yellow'),day('A2','white','blue'),day('A3','green','blue'),
   {itemId:'A1',field:'status',from:'red',to:'yellow'}]);
  expect(results.map(r=>r.outcome)).toEqual(['saved','saved','refused','saved']);
  expect(results[2].code).toBe('changed');
  expect([cell(t,'A1'),cell(t,'A2'),cell(t,'A3'),t.rows[1].status,t.cycle.revision]).toEqual(['yellow','blue','white','yellow',5]);
 });
 it('refuses Day, reflection and outcome changes for a day no longer open, and trims reflections, clearing on empty text',()=>{
  expect(applyChanges(tracker('plan'),[{...day('A1','white','yellow'),openDay:'2026-12-11'}]).results[0].outcome).toBe('refused');
  const t=applyChanges(tracker('plan'),[{itemId:'A1',field:'reflection',from:'',to:'  Wrote a page  ',openDay:DAY}]).tracker;
  expect(t.reflections).toEqual({A1:'Wrote a page'});
  expect(applyChanges(t,[{itemId:'A1',field:'reflection',from:'Wrote a page',to:'',openDay:DAY}]).tracker.reflections).toEqual({});
 });
 it('Not today turns the square white and keeps the color before; Still to do brings back red or yellow, else yellow',()=>{
  const nt=applyChanges(tracker('do',{A1:'red',A2:'green'}),[outcome('A1',null,'not today','red'),outcome('A2',null,'not today','green')]).tracker;
  expect([cell(nt,'A1'),nt.outcomes]).toEqual(['white',{A1:{outcome:'not today',previous:'red'},A2:{outcome:'not today',previous:'green'}}]);
  const back=applyChanges(nt,[outcome('A1','not today',null,'white'),outcome('A2','not today',null,'white')]).tracker;
  expect([cell(back,'A1'),cell(back,'A2'),back.outcomes]).toEqual(['red','yellow',{}]);
  // The square shown must match, and C must hold `from`; one already holding `to` is saved.
  expect(applyChanges(tracker('do',{A1:'yellow'}),[outcome('A1',null,'not today','red')]).results[0].outcome).toBe('refused');
  expect(applyChanges(nt,[outcome('A1',null,'not today','white')]).results[0].outcome).toBe('saved');
  // Any other Day change clears the outcome: Done after Not today.
  const done=applyChanges(nt,[day('A1','white','blue')]).tracker;
  expect([cell(done,'A1'),done.outcomes.A1]).toEqual(['blue',undefined]);
 });
 it('applies a batch in order, each change checked against the one before (Done, Not today, Done)',()=>{
  const {tracker:t,results}=applyChanges(tracker('do',{A1:'red'}),[day('A1','red','blue'),outcome('A1',null,'not today','blue'),day('A1','white','blue')]);
  expect(results.map(r=>r.outcome)).toEqual(['saved','saved','saved']);expect([cell(t,'A1'),t.outcomes]).toEqual(['blue',{}]);
 });
});

describe('local phase events (UI model page 02)',()=>{
 it('refuses a stale shown state, and every pair the server refuses',()=>{
  const t=tracker('plan');
  expect(refusal(()=>applyEvent(t,{event:'next'},{...shown(t),revision:4},NOW,DAY))).toBe('changed');
  for(const move of [{event:'open',date:DAY},{event:'cancel'},{event:'close'},{event:'back',to:'do'},{event:'next',checkIn:tracker('feel').cycle.checkIn!}] as LocalMove[])
   expect(refusal(()=>applyEvent(t,move,shown(t),NOW,DAY)),move.event).toBe('invalid_request');
 });
 it('opens a day within its window, after the last closed day, landing on feel with an empty check-in',()=>{
  const t=tracker('new-day');
  const opened=applyEvent(t,{event:'open',date:DAY},shown(t),NOW,DAY).tracker;
  expect([opened.openDay,opened.cycle.phase,opened.cycle.revision,opened.cycle.openedAt]).toEqual([DAY,'feel',6,'2026-12-12T20:00:00Z']);
  expect(()=>parseTracker(opened)).not.toThrow();
  expect(refusal(()=>applyEvent(t,{event:'open',date:'2026-12-11'},shown(t),NOW,DAY))).toBe('already_closed');
  expect(refusal(()=>applyEvent(t,{event:'open',date:'2026-12-16'},shown(t),NOW,DAY))).toBe('invalid_date');
  expect(refusal(()=>applyEvent(t,{event:'open',date:'2026-02-30'},shown(t),NOW,DAY))).toBe('invalid_date');
 });
 it('moves forward with the check-in only from Feel, back to any earlier phase, and to Close by review',()=>{
  const feel=tracker('feel'),answers={energy:6,mood:null,stress:null,motivation:null,note:'Fine'};
  expect(applyEvent(feel,{event:'next',checkIn:answers},shown(feel),NOW,DAY).tracker.cycle).toMatchObject({phase:'plan',checkIn:answers});
  expect(refusal(()=>applyEvent(feel,{event:'next'},shown(feel),NOW,DAY))).toBe('invalid_request');
  expect(refusal(()=>applyEvent(feel,{event:'next',checkIn:{...answers,note:'x'.repeat(281)}},shown(feel),NOW,DAY))).toBe('invalid_request');
  const doing=tracker('do');
  expect(applyEvent(doing,{event:'back',to:'feel'},shown(doing),NOW,DAY).tracker.cycle.phase).toBe('feel');
  expect(applyEvent(doing,{event:'review'},shown(doing),NOW,DAY).tracker.cycle.phase).toBe('close');
 });
 it('Undo opening is refused while a color, a reflection or an outcome is kept',()=>{
  expect(applyEvent(tracker('feel'),{event:'cancel'},shown(tracker('feel')),NOW,DAY).tracker.openDay).toBe(null);
  for(const t of [tracker('feel',{A1:'yellow'}),tracker('feel',{},{reflections:{A1:'x'}}),tracker('feel',{},{outcomes:{A1:{outcome:'not today',previous:'red'}}})])
   expect(refusal(()=>applyEvent(t,{event:'cancel'},shown(t),NOW,DAY))).toBe('day_has_marks');
 });
 it('closes only with nothing red or yellow, a white Not today passing, and returns the day as it was for the snapshot',()=>{
  expect(refusal(()=>applyEvent(tracker('close',{A1:'yellow'}),{event:'close'},shown(tracker('close')),NOW,DAY))).toBe('still_open');
  const t=tracker('close',{A1:'blue',A2:'green'},{reflections:{A1:'Done it'},outcomes:{A3:{outcome:'not today',previous:'red'}}});
  const {tracker:reset,closed}=applyEvent(t,{event:'close'},shown(t),NOW,DAY);
  expect(closed).toEqual(t);
  expect([reset.openDay,reset.cycle.phase,reset.cycle.lastClosedDay,reset.cycle.closedAt,reset.cycle.checkIn]).toEqual([null,'new-day',DAY,'2026-12-12T20:00:00Z',null]);
  expect([reset.rows.map(r=>r.actionStatusDay),reset.reflections,reset.outcomes]).toEqual([['white','white','white','white'],{},{}]);
  expect(reset.rows.map(r=>r.status)).toEqual(t.rows.map(r=>r.status));
  expect(()=>parseTracker(reset)).not.toThrow();
 });
});

// The shared scenarios that `server/tests/test_rule_scenarios.py` runs too (09 writes the file).
const FIXTURE='tests/fixtures/rule-scenarios.json';
describe.skipIf(!existsSync(FIXTURE))('the shared rule scenarios',()=>{
 const cases=existsSync(FIXTURE)?JSON.parse(readFileSync(FIXTURE,'utf8')).cases??[]:[];
 for(const c of cases as {name:string;tracker:unknown;changes?:Change[];event?:LocalMove;shown?:Shown;now?:string;today?:string;
  expect:{results?:{outcome:string;code?:string|null}[];code?:string;tracker?:unknown}}[]){
  it(c.name,()=>{
   const t=parseTracker(c.tracker);
   if(c.changes){
    const out=applyChanges(t,c.changes);
    if(c.expect.results)expect(out.results.map(r=>[r.outcome,r.code??null])).toEqual(c.expect.results.map(r=>[r.outcome,r.code??null]));
    if(c.expect.tracker)expect(out.tracker).toEqual({...parseTracker(c.expect.tracker),readAt:out.tracker.readAt});
   }else if(c.event){
    const run=()=>applyEvent(t,c.event!,c.shown??shown(t),new Date(c.now??NOW),c.today??DAY);
    if(c.expect.code)expect(refusal(run)).toBe(c.expect.code);
    else{const out=run().tracker;if(c.expect.tracker){const want=parseTracker(c.expect.tracker);expect({...out,readAt:want.readAt}).toEqual(want)}}
   }
  });
 }
});
