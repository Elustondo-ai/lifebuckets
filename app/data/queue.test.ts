import {describe,it,expect,beforeEach,afterEach,vi} from 'vitest';
import {addChange,takeBatch,dueAt,retryDelay,settle,mergeNotSaved,overlayRows,overlayReflections,overlayTracker,parseSaved,validChange,
 createSync,cellKey,bodyBytes,MAX_BODY_BYTES,type Change,type Entry,type BatchAnswer,type SavedQueue} from './queue';
import type {TrackerRow} from './model';

const DAY='2026-12-10';
const day=(itemId:string,from:string,to:string):Change=>({itemId,field:'day',from,to,openDay:DAY});
const entry=(change:Change,at=0,seq=1):Entry=>({...change,at,seq});
const outcome=(itemId:string,from:string|null,to:string|null,shown:Change['day']='red'):Change=>({itemId,field:'outcome',from,to,openDay:DAY,day:shown});
/** A fake tracker that answers each change as UI model page 07 says: saved when the cell holds `from` (one write) or
 *  already holds `to` (no write), refused otherwise. */
function fakeTracker(initial:Record<string,string>={}){
 const cells=new Map(Object.entries(initial));let writes=0;
 const held=(c:Change)=>cells.get(cellKey(c))??(c.field==='reflection'?'':'white');
 const apply=(changes:Change[]):BatchAnswer=>({kind:'ok',results:changes.map(c=>{
  if(held(c)===c.to)return {itemId:c.itemId,field:c.field,outcome:'saved' as const};
  if(held(c)!==c.from)return {itemId:c.itemId,field:c.field,outcome:'refused' as const,code:'changed'};
  cells.set(cellKey(c),c.to??'');writes++;return {itemId:c.itemId,field:c.field,outcome:'saved' as const};
 })});
 return {apply,held,get writes(){return writes}};
}
type Reply=(changes:Change[],call:number)=>BatchAnswer|Promise<BatchAnswer>;
function harness({reply,saved,online=true}:{reply?:Reply;saved?:SavedQueue;online?:boolean}={}){
 const tracker=fakeTracker(),sent:{at:number;changes:Change[];keepalive:boolean;refresh:boolean}[]=[],saves:SavedQueue[]=[];
 let connected=online;
 const sync=createSync({send:async(changes,options)=>{sent.push({at:Date.now(),changes,...options});
   return (reply??(c=>tracker.apply(c)))(changes,sent.length)},
  online:()=>connected,save:s=>{saves.push(s)},changed:()=>{},random:()=>0.5},saved);
 /** A tap as the screens make it: `from` is the tracker's value, unless the cell is already queued. */
 const tap=(itemId:string,to:string)=>sync.add(day(itemId,tracker.held(day(itemId,'',to)),to));
 return {sync,sent,saves,tracker,tap,setOnline:(value:boolean)=>{connected=value}};
}
const advance=(ms:number)=>vi.advanceTimersByTimeAsync(ms);
const network:Reply=()=>({kind:'network'});
const status=(code:number,message?:string):Reply=>()=>({kind:'status',status:code,message});

describe('queue entries',()=>{
 it('keeps one entry per cell: more taps change only `to`, and back to `from` removes it',()=>{
  let q=addChange([],day('A1','white','yellow'),0);
  q=addChange(q,day('A1','yellow','green'),10);
  expect(q).toEqual([entry(day('A1','white','green'),0)]);
  q=addChange(q,day('A2','white','yellow'),20);
  expect(addChange(q,day('A1','green','white'),30)).toEqual([entry(day('A2','white','yellow'),20,2)]);
  expect(addChange([],day('A3','red','red'),0)).toEqual([]);
 });
 it('keeps an undo while the change is in flight, and queues a change for another day as its own entry',()=>{
  const q=[entry(day('A1','white','yellow'))];
  expect(addChange(q,day('A1','yellow','white'),5,new Set([q[0].seq]))).toEqual([entry(day('A1','white','white'))]);
  expect(addChange(q,{...day('A1','blue','red'),openDay:'2026-12-11'},9)).toEqual([q[0],{...day('A1','blue','red'),openDay:'2026-12-11',at:9,seq:2}]);
 });
 it('keeps tap order: merges only into the item’s newest entry, never across fields (UI model page 20)',()=>{
  // Done (red to blue, pending), then Not today, then Done again: three entries, the last undoing the second.
  let q=addChange([],day('A1','red','blue'),0);
  q=addChange(q,outcome('A1',null,'not today','blue'),1);
  q=addChange(q,day('A1','white','blue'),2);
  expect(q.map(e=>[e.field,e.from,e.to,e.seq])).toEqual([['day','red','blue',1],['outcome',null,'not today',2],['day','white','blue',3]]);
  // Not today then Still to do today, with nothing between: the outcome entry goes.
  expect(addChange(addChange([],outcome('A2',null,'not today'),0),outcome('A2','not today',null),1)).toEqual([]);
  // Another item's entry in between does not stop a merge.
  q=addChange(addChange(addChange([],day('A3','white','yellow'),0),day('B1','white','yellow'),1),day('A3','yellow','green'),2);
  expect(q.map(e=>[e.itemId,e.to])).toEqual([['A3','green'],['B1','yellow']]);
 });
 it('ends a batch before a cell it already holds, and settles each result on the entry it came from',()=>{
  const q=[entry(day('A1','red','blue'),0,1),entry(outcome('A1',null,'not today','blue'),0,2),entry(day('A1','white','blue'),0,3)];
  expect(takeBatch(q).map(e=>e.seq)).toEqual([1,2]);
  const {entries,refused}=settle(q,q.slice(0,2),[{itemId:'A1',field:'day',outcome:'saved'},{itemId:'A1',field:'outcome',outcome:'refused',code:'changed'}],9);
  expect(entries.map(e=>e.seq)).toEqual([3]);
  expect(refused).toEqual([{itemId:'A1',field:'outcome',to:'not today',code:'changed',seen:false}]);
 });
 it('checks an outcome: null or "not today", the square shown, and the open day',()=>{
  expect(validChange(outcome('A1',null,'not today','green'))).toBe(true);
  for(const bad of [outcome('A1',null,'later'),{...outcome('A1',null,'not today'),day:undefined},{...outcome('A1',null,'not today'),openDay:undefined},
   {...day('A1','white','red'),day:'red'}])expect(validChange(bad)).toBe(false);
 });
 it('checks a change: colors for cells, text up to 1,000 characters for reflections, the day where it belongs',()=>{
  expect(validChange({itemId:'A1',field:'status',from:'white',to:'red'})).toBe(true);
  expect(validChange({itemId:'A1',field:'reflection',from:'',to:'x'.repeat(1000),openDay:DAY})).toBe(true);
  for(const bad of [{itemId:'A1',field:'status',from:'white',to:'red',openDay:DAY},{itemId:'A1',field:'day',from:'white',to:'red'},
   {itemId:'A1',field:'day',from:'white',to:'pink',openDay:DAY},{itemId:'',field:'day',from:'white',to:'red',openDay:DAY},
   {itemId:'A1',field:'reflection',from:'',to:'x'.repeat(1001),openDay:DAY},{itemId:'A1',field:'note',from:'',to:'',openDay:DAY}])
   expect(validChange(bad)).toBe(false);
 });
});

describe('batches and timing',()=>{
 it('takes up to 25 changes, and ends a batch early rather than pass 16 KB',()=>{
  const marks=Array.from({length:30},(_,i)=>entry(day('A'+i,'white','yellow')));
  expect(takeBatch(marks)).toHaveLength(25);
  const long=Array.from({length:30},(_,i)=>entry({itemId:'B'+i,field:'reflection',from:'é'.repeat(1000),to:'ü'.repeat(1000),openDay:DAY}));
  const batch=takeBatch(long);
  expect(batch.length).toBeLessThan(25);expect(batch.length).toBeGreaterThan(0);
  expect(bodyBytes(batch)).toBeLessThanOrEqual(MAX_BODY_BYTES);
  expect(bodyBytes(long.slice(0,batch.length+1))).toBeGreaterThan(MAX_BODY_BYTES);
 });
 it('is due 2 s after the last tap, within 5 s of the oldest, and 4 s after the last start',()=>{
  expect(dueAt([],0,-Infinity)).toBe(null);
  expect(dueAt([entry(day('A1','white','yellow'),1000)],1000,-Infinity)).toBe(3000);
  expect(dueAt([entry(day('A1','white','yellow'),0)],4500,-Infinity)).toBe(5000);
  expect(dueAt([entry(day('A1','white','yellow'),0)],100,1000)).toBe(5000);
 });
 it('retries after 5, 10, 20, 40 and 80 s, each within 20%, then gives up',()=>{
  expect([1,2,3,4,5].map(n=>retryDelay(n,()=>0.5))).toEqual([5000,10000,20000,40000,80000]);
  expect(retryDelay(1,()=>0)).toBe(4000);expect(retryDelay(5,()=>0.9999)).toBeLessThanOrEqual(96000);
  expect(retryDelay(6,()=>0.5)).toBe(null);
 });
});

describe('answers and what the screens show',()=>{
 it('settles each change: saved leaves, a later tap re-bases, refused leaves and is reported, unanswered stays',()=>{
  const sent=[entry(day('A1','white','yellow'),0,1),entry(day('A2','white','yellow'),0,2),entry(day('A3','white','yellow'),0,3),
   entry({itemId:'A4',field:'reflection',from:'',to:'Walked',openDay:DAY},0,4),entry(day('A5','white','yellow'),0,5)];
  const now=[sent[0],{...sent[1],to:'green'},sent[2],{...sent[3],to:'Walked far'},sent[4]];
  const {entries,refused}=settle(now,sent,[{itemId:'A1',field:'day',outcome:'saved'},{itemId:'A2',field:'day',outcome:'saved'},
   {itemId:'A3',field:'day',outcome:'refused',code:'changed'},{itemId:'A4',field:'reflection',outcome:'refused',code:'changed'}],99);
  expect(entries).toEqual([{...sent[1],from:'yellow',to:'green',at:99},sent[4]]);
  expect(refused).toEqual([{itemId:'A3',field:'day',to:'yellow',code:'changed',seen:false},
   {itemId:'A4',field:'reflection',to:'Walked far',code:'changed',seen:false}]);
  expect(mergeNotSaved(refused,[{itemId:'A3',field:'day',to:'green',seen:false}])).toEqual([refused[1],{itemId:'A3',field:'day',to:'green',seen:false}]);
 });
 it('lays queued colors and reflection text over the tracker as read',()=>{
  const row=(itemId:string):TrackerRow=>({itemId,level:'bucket',category:'A',bucket:itemId,subBucket:'',name:itemId,status:'red',
   actionStatusDay:'white',currentFocus:''});
  const rows=[row('A1'),row('A2')];
  const shown=overlayRows(rows,[entry(day('A1','white','yellow')),entry({itemId:'A2',field:'status',from:'red',to:'green'})]);
  expect(shown.map(r=>[r.status,r.actionStatusDay])).toEqual([['red','yellow'],['green','white']]);
  expect(rows[0].actionStatusDay).toBe('white');
  // Not today turns the square white and keeps the square shown; clearing it writes Still to do today's color; a Day
  // change after it clears the outcome.
  const notToday=overlayTracker({rows,reflections:{},outcomes:{}},[entry(outcome('A1',null,'not today','red'),0,1)]);
  expect([notToday.rows[0].actionStatusDay,notToday.outcomes]).toEqual(['white',{A1:{outcome:'not today',previous:'red'}}]);
  const back=overlayTracker({rows,reflections:{},outcomes:{A1:{outcome:'not today',previous:'green'}}},[entry(outcome('A1','not today',null,'white'),0,1)]);
  expect([back.rows[0].actionStatusDay,back.outcomes]).toEqual(['yellow',{}]);
  const done=overlayTracker({rows,reflections:{},outcomes:{A1:{outcome:'not today',previous:'red'}}},[entry(day('A1','white','blue'),0,1)]);
  expect([done.rows[0].actionStatusDay,done.outcomes]).toEqual(['blue',{}]);
  expect(overlayReflections({A1:'Old',A2:'Kept'},[entry({itemId:'A1',field:'reflection',from:'Old',to:'New',openDay:DAY}),
   entry({itemId:'A2',field:'reflection',from:'Kept',to:'',openDay:DAY})],[{itemId:'A3',field:'reflection',to:'Mine',seen:true}]))
   .toEqual({A1:'New',A3:'Mine'});
 });
 it('reads back a saved queue only when every entry checks',()=>{
  const saved={entries:[entry(day('A1','white','yellow'),5)],notSaved:[{itemId:'A2',field:'day' as const,to:'green',seen:false}]};
  expect(parseSaved(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  for(const bad of [null,{},{entries:[],notSaved:'x'},{entries:[{...saved.entries[0],at:'soon'}],notSaved:[]},
   {entries:[saved.entries[0],saved.entries[0]],notSaved:[]},{entries:[],notSaved:[{itemId:'A2',field:'day',to:'green'}]}])
   expect(parseSaved(bad)).toBe(null);
 });
});

describe('the sync loop',()=>{
 beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(0)});
 afterEach(()=>{vi.useRealTimers()});
 it('shows a tap at once and sends it 2 s later as one request',async()=>{
  const h=harness();h.tap('A1','yellow');
  expect(h.sync.status()).toMatchObject({state:'waiting',count:1});
  await advance(1999);expect(h.sent).toHaveLength(0);
  await advance(1);
  expect(h.sent).toEqual([{at:2000,changes:[day('A1','white','yellow')],keepalive:false,refresh:false}]);
  expect(h.sync.status()).toMatchObject({state:'saved',count:0,lastSavedAt:2000});
 });
 it('keeps waiting while taps continue, but sends within 5 s of the oldest',async()=>{
  const h=harness();
  for(let i=0;i<5;i++){h.tap('A'+i,'yellow');await advance(1000)}
  expect(h.sent.map(s=>[s.at,s.changes.length])).toEqual([[5000,5]]);
 });
 it('20 taps in under a minute: one entry per cell, at most 15 requests a minute, 4 s apart, and every mark saved',async()=>{
  const h=harness();
  for(let i=0;i<20;i++){h.tap('A'+(i%8),i<8?'yellow':i<16?'green':'blue');await advance(2500)}
  await advance(30_000);
  const starts=h.sent.map(s=>s.at);
  starts.slice(1).forEach((at,i)=>expect(at-starts[i]).toBeGreaterThanOrEqual(4000));
  starts.forEach(at=>expect(starts.filter(t=>t>=at&&t<at+60_000).length).toBeLessThanOrEqual(15));
  h.sent.forEach(s=>expect(new Set(s.changes.map(cellKey)).size).toBe(s.changes.length));
  expect(h.sync.status()).toMatchObject({state:'saved',count:0});
  expect(['A0','A1','A2','A3'].map(id=>h.tracker.held(day(id,'','')))).toEqual(['blue','blue','blue','blue']);
  expect(['A4','A5','A6','A7'].map(id=>h.tracker.held(day(id,'','')))).toEqual(['green','green','green','green']);
 });
 it('sends 30 changes as 25 and then 5, 4 s apart',async()=>{
  const h=harness();for(let i=0;i<30;i++)h.tap('A'+i,'yellow');
  await advance(20_000);
  expect(h.sent.map(s=>[s.at,s.changes.length])).toEqual([[2000,25],[6000,5]]);
 });
 it('retries a failed batch after 5, 10, 20, 40 and 80 s, then pauses until Sync now',async()=>{
  let fail=true;const h=harness({reply:(c,n)=>fail?network(c,n):fakeTracker().apply(c)});
  h.tap('A1','yellow');
  await advance(2000);await advance(1000);
  expect(h.sync.status()).toMatchObject({state:'waiting',retryAt:7000});
  await advance(600_000);
  expect(h.sent.map(s=>s.at)).toEqual([2000,7000,17000,37000,77000,157000]);
  expect(h.sync.status()).toMatchObject({state:'paused',count:1,pause:{reason:'retries'}});
  fail=false;h.sync.syncNow();await advance(0);
  expect(h.sent).toHaveLength(7);expect(h.sync.status()).toMatchObject({state:'saved',count:0});
 });
 it('waits 60 s after a 429, makes Sync now wait too, and pauses after three in a row',async()=>{
  const h=harness({reply:status(429,'Too many requests. Wait a minute and try again.')});
  h.tap('A1','yellow');await advance(2000);
  h.sync.syncNow();await advance(10_000);expect(h.sent).toHaveLength(1);
  await advance(600_000);
  expect(h.sent.map(s=>s.at)).toEqual([2000,62000,122000]);
  expect(h.sync.status().pause).toEqual({reason:'rate-limited',message:'Too many requests. Wait a minute and try again.'});
 });
 it('still waits out the 60 s when Sync now follows the third 429, counting down (10’s R1, L4)',async()=>{
  let refuse=true;const h=harness({reply:(c,n)=>refuse?status(429)(c,n):fakeTracker().apply(c)});
  h.tap('A1','yellow');await advance(2000);await advance(60_000);await advance(60_000);
  expect(h.sync.status().state).toBe('paused');
  refuse=false;await advance(1000);h.sync.syncNow();
  expect(h.sync.status()).toMatchObject({state:'waiting',retryAt:182_000});
  await advance(58_000);expect(h.sent).toHaveLength(3);
  await advance(1000);expect(h.sent.map(s=>s.at)).toEqual([2000,62000,122000,182000]);
  expect(h.sync.status()).toMatchObject({state:'saved',count:0});
 });
 it('lets a phase event start a send, but never lift a pause; a paused drain sends nothing (10’s R1, L4)',async()=>{
  const h=harness();h.tap('A1','yellow');h.sync.kick();await advance(0);
  expect(h.sent.map(s=>s.at)).toEqual([0]);
  const p=harness({reply:status(422,'Your tracker layout changed.')});p.tap('A1','yellow');await advance(2000);
  expect(p.sync.status().state).toBe('paused');
  p.sync.kick();expect(await p.sync.drain()).toBe('paused');await advance(60_000);
  expect(p.sent).toHaveLength(1);expect(p.sync.status().state).toBe('paused');
 });
 it('refreshes the sign-in once on a 401, then pauses with Sign in again',async()=>{
  const h=harness({reply:status(401,'Sign in again to use your tracker.')});
  h.tap('A1','yellow');await advance(2000);
  expect(h.sent.map(s=>s.refresh)).toEqual([false,true]);
  expect(h.sync.status()).toMatchObject({state:'paused',count:1,pause:{reason:'sign-in'}});
  const ok=harness({reply:(c,n)=>n===1?{kind:'status',status:401}:fakeTracker().apply(c)});
  ok.tap('A1','yellow');await advance(2000);
  expect(ok.sync.status()).toMatchObject({state:'saved',count:0});
 });
 it('pauses on a 400 or 422 with the server message, and sends nothing while paused',async()=>{
  for(const code of [400,422]){
   const h=harness({reply:status(code,'Your tracker layout changed.')});
   h.tap('A1','yellow');await advance(600_000);
   expect(h.sent).toHaveLength(1);
   expect(h.sync.status()).toMatchObject({state:'paused',count:1,pause:{reason:'server',message:'Your tracker layout changed.'}});
  }
 });
 it('queues offline, sends nothing, and sends at once when back online',async()=>{
  const h=harness({online:false});
  for(const id of ['A1','A2','A3'])h.tap(id,'yellow');
  await advance(60_000);
  expect(h.sent).toHaveLength(0);expect(h.sync.status()).toMatchObject({state:'offline',count:3});
  h.setOnline(true);h.sync.syncNow();await advance(0);
  expect(h.sent.map(s=>[s.at,s.changes.length])).toEqual([[60_000,3]]);
  expect(h.sync.status()).toMatchObject({state:'saved',count:0});
 });
 it('sends at once with keepalive when the user leaves the app',async()=>{
  const h=harness();h.tap('A1','yellow');await advance(500);
  h.sync.leave();await advance(0);
  expect(h.sent).toEqual([{at:500,changes:[day('A1','white','yellow')],keepalive:true,refresh:false}]);
 });
 it('drops a refused change, says Not saved, and never retries it',async()=>{
  const h=harness({reply:c=>fakeTracker({['day A1']:'blue'}).apply(c)});
  h.tap('A1','yellow');await advance(60_000);
  expect(h.sent).toHaveLength(1);
  expect(h.sync.status()).toMatchObject({state:'saved',count:0,notSaved:[{itemId:'A1',field:'day',to:'yellow',code:'changed',seen:false}]});
  h.sync.acknowledge();expect(h.sync.status().notSaved[0].seen).toBe(true);
  h.sync.clearRefusedMarks();expect(h.sync.status().notSaved).toEqual([]);
 });
 it('counts a resend of a change that already landed as saved, with no second write',async()=>{
  const tracker=fakeTracker();
  const h=harness({reply:(c,n)=>{const answer=tracker.apply(c);return n===1?{kind:'network'}:answer}});
  h.tap('A1','yellow');await advance(10_000);
  expect(h.sent).toHaveLength(2);expect(tracker.writes).toBe(1);
  expect(h.sync.status()).toMatchObject({state:'saved',count:0});
 });
 it('keeps taps made during a batch: a saved change re-bases, and an undo still goes',async()=>{
  const tracker=fakeTracker();let release:()=>void=()=>{};
  const h=harness({reply:c=>new Promise(resolve=>{release=()=>resolve(tracker.apply(c))})});
  h.sync.add(day('A1','white','yellow'));h.sync.add(day('A2','white','yellow'));
  await advance(2000);expect(h.sync.status().state).toBe('syncing');
  h.sync.add(day('A1','white','green'));h.sync.add(day('A2','white','white'));
  release();await advance(0);
  expect(h.sync.entries().map(e=>[e.itemId,e.from,e.to])).toEqual([['A1','yellow','green'],['A2','yellow','white']]);
  await advance(4000);release();await advance(0);
  expect([tracker.held(day('A1','','')),tracker.held(day('A2','',''))]).toEqual(['green','white']);
 });
 it('drains for Close day: every batch, then saved; a failure or no connection ends it at once',async()=>{
  const h=harness();for(let i=0;i<30;i++)h.tap('A'+i,'yellow');
  const done=h.sync.drain();await advance(4000);
  expect(await done).toBe('saved');expect(h.sent.map(s=>s.at)).toEqual([0,4000]);
  expect(await h.sync.drain()).toBe('saved');
  const failing=harness({reply:status(503)});failing.tap('A1','yellow');
  const failed=failing.sync.drain();await advance(0);expect(await failed).toBe('failed');
  const offline=harness({online:false});offline.tap('A1','yellow');expect(await offline.sync.drain()).toBe('offline');
  const slow=harness({reply:()=>new Promise(()=>{})});slow.tap('A1','yellow');
  const timeout=slow.sync.drain(3000);await advance(3000);expect(await timeout).toBe('timeout');
 });
 it('saves the queue after every change, and a saved queue waits for Sync now after the first read',async()=>{
  const h=harness();h.tap('A1','yellow');h.tap('A2','yellow');
  expect(h.saves.map(s=>s.entries.length)).toEqual([1,2]);
  const restored=harness({saved:h.saves[1]});
  expect(restored.sync.status()).toMatchObject({state:'waiting',count:2});
  await advance(60_000);expect(restored.sent).toHaveLength(0);
  restored.sync.syncNow();await advance(0);expect(restored.sent[0].changes).toHaveLength(2);
 });
 it('stops: no timer fires and a late answer is not applied',async()=>{
  let release:()=>void=()=>{};
  const h=harness({reply:c=>new Promise(resolve=>{release=()=>resolve(fakeTracker().apply(c))})});
  h.tap('A1','yellow');await advance(2000);h.tap('A2','yellow');
  h.sync.stop();release();await advance(60_000);
  expect(h.sent).toHaveLength(1);expect(h.sync.entries()).toHaveLength(2);
 });
});
