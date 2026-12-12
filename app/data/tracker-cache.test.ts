import {describe,it,expect} from 'vitest';
import {saveTracker,loadTracker,saveQueue,loadQueue,clearTrackers,CACHE_PREFIX,QUEUE_PREFIX} from './tracker-cache';
function memory(){
 const data=new Map<string,string>();
 return {data,get length(){return data.size},key:(i:number)=>[...data.keys()][i]??null,
  getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)},removeItem:(k:string)=>{data.delete(k)}};
}
const cycle={phase:'do' as const,revision:7,changedAt:'2026-12-01T13:05:12Z',openedAt:'2026-12-01T12:58:40Z',
 lastClosedDay:'2026-11-30',closedAt:'2026-11-30T22:41:00Z',checkIn:{energy:2,mood:6,stress:null,motivation:9,note:'Canary-Note-91c2'}};
const tracker={openDay:'2026-12-01',cycle,readAt:'2026-12-01T12:00:00Z',reflections:{A:'Canary-Reflection-5d10'},outcomes:{},rows:[{itemId:'A',
 level:'category' as const,category:'Life',bucket:'',subBucket:'',name:'Canary-Row-7f3a',status:'blue' as const,actionStatusDay:'white' as const,
 currentFocus:''}]};
const queue={entries:[{itemId:'A',field:'reflection' as const,from:'',to:'Canary-Queued-0b7e',openDay:'2026-12-01',at:5,seq:1}],
 notSaved:[{itemId:'A',field:'day' as const,to:'green',code:'changed',seen:false}]};
describe('the trusted offline copy',()=>{
 it('keeps the last answer per account, with the day, its phase, the check-in and reflections, and the time it was saved',()=>{
  const s=memory();saveTracker(s,'owner',tracker,new Date('2026-12-01T12:05:00Z'));
  expect(loadTracker(s,'owner')).toEqual({savedAt:'2026-12-01T12:05:00.000Z',data:tracker});
  expect(loadTracker(s,'owner')?.data.cycle).toMatchObject({phase:'do',revision:7,checkIn:{mood:6,note:'Canary-Note-91c2'}});
  expect(loadTracker(s,'other')).toBe(null);
 });
 it('reads a copy saved without reflections or outcomes as having none',()=>{
  const s=memory(),{reflections:_,outcomes:__,...before}=tracker;
  s.setItem(CACHE_PREFIX+'owner',JSON.stringify({savedAt:'2026-12-01T12:00:00Z',data:before}));
  expect(loadTracker(s,'owner')?.data.reflections).toEqual({});expect(loadTracker(s,'owner')?.data.outcomes).toEqual({});
 });
 it('ignores a copy it cannot trust, including one saved before the daily cycle or with Sprint 009’s check-in',()=>{
  const s=memory(),{cycle:_,...beforeCycle}=tracker;
  const old={...cycle,checkIn:{energy:2,moods:['Tired'],note:null}};
  for(const raw of ['broken','{}',JSON.stringify({savedAt:'soon',data:tracker}),JSON.stringify({savedAt:'2026-12-01T12:00:00Z',data:{...tracker,rows:[{}]}}),
   JSON.stringify({savedAt:'2026-12-01T12:00:00Z',data:beforeCycle}),JSON.stringify({savedAt:'2026-12-01T12:00:00Z',data:{...tracker,cycle:{...cycle,phase:'later'}}}),
   JSON.stringify({savedAt:'2026-12-01T12:00:00Z',data:{...tracker,cycle:old}})]){
   s.setItem(CACHE_PREFIX+'owner',raw);expect(loadTracker(s,'owner')).toBe(null);
  }
 });
 it('keeps the queue per account beside the copy, and removes the key once nothing waits',()=>{
  const s=memory();saveQueue(s,'owner',queue);
  expect(loadQueue(s,'owner')).toEqual(queue);expect(loadQueue(s,'other')).toBe(null);
  saveQueue(s,'owner',{entries:[],notSaved:[]});expect(s.data.has(QUEUE_PREFIX+'owner')).toBe(false);
  for(const raw of ['broken','{}',JSON.stringify({entries:[{...queue.entries[0],field:'note'}],notSaved:[]})]){
   s.setItem(QUEUE_PREFIX+'owner',raw);expect(loadQueue(s,'owner')).toBe(null);
  }
 });
 it('clears every account’s copy and queue and nothing else',()=>{
  const s=memory();saveTracker(s,'owner',tracker);saveTracker(s,'other',tracker);saveQueue(s,'owner',queue);
  s.setItem('lifebuckets.trusted','yes');
  clearTrackers(s);
  expect([...s.data.keys()]).toEqual(['lifebuckets.trusted']);
  const left=JSON.stringify([...s.data.values()]);
  for(const canary of ['Canary-Row-7f3a','Canary-Note-91c2','Canary-Reflection-5d10','Canary-Queued-0b7e'])expect(left).not.toContain(canary);
 });
});
