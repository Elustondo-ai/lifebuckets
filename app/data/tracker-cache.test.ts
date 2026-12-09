import {describe,it,expect} from 'vitest';
import {saveTracker,loadTracker,clearTrackers,CACHE_PREFIX} from './tracker-cache';
function memory(){
 const data=new Map<string,string>();
 return {data,get length(){return data.size},key:(i:number)=>[...data.keys()][i]??null,
  getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)},removeItem:(k:string)=>{data.delete(k)}};
}
const cycle={phase:'do' as const,revision:7,changedAt:'2026-12-01T13:05:12Z',openedAt:'2026-12-01T12:58:40Z',
 lastClosedDay:'2026-11-30',closedAt:'2026-11-30T22:41:00Z',checkIn:{energy:2,moods:['Tired' as const],note:'Canary-Note-91c2'}};
const tracker={openDay:'2026-12-01',cycle,readAt:'2026-12-01T12:00:00Z',rows:[{itemId:'A',level:'category' as const,category:'Life',bucket:'',
 subBucket:'',name:'Canary-Row-7f3a',status:'blue' as const,actionStatusDay:'white' as const,currentFocus:''}]};
describe('the trusted offline copy',()=>{
 it('keeps the last answer per account, with the day, its phase and the check-in, and the time it was saved',()=>{
  const s=memory();saveTracker(s,'owner',tracker,new Date('2026-12-01T12:05:00Z'));
  expect(loadTracker(s,'owner')).toEqual({savedAt:'2026-12-01T12:05:00.000Z',data:tracker});
  expect(loadTracker(s,'owner')?.data.cycle).toMatchObject({phase:'do',revision:7,checkIn:{note:'Canary-Note-91c2'}});
  expect(loadTracker(s,'other')).toBe(null);
 });
 it('ignores a copy it cannot trust, including one saved before the daily cycle',()=>{
  const s=memory(),{cycle:_,...beforeCycle}=tracker;
  for(const raw of ['broken','{}',JSON.stringify({savedAt:'soon',data:tracker}),JSON.stringify({savedAt:'2026-12-01T12:00:00Z',data:{...tracker,rows:[{}]}}),
   JSON.stringify({savedAt:'2026-12-01T12:00:00Z',data:beforeCycle}),JSON.stringify({savedAt:'2026-12-01T12:00:00Z',data:{...tracker,cycle:{...cycle,phase:'later'}}})]){
   s.setItem(CACHE_PREFIX+'owner',raw);expect(loadTracker(s,'owner')).toBe(null);
  }
 });
 it('clears every account’s copy and nothing else',()=>{
  const s=memory();saveTracker(s,'owner',tracker);saveTracker(s,'other',tracker);s.setItem('lifebuckets.trusted','yes');
  clearTrackers(s);
  expect([...s.data.keys()]).toEqual(['lifebuckets.trusted']);
  const left=JSON.stringify([...s.data.values()]);
  expect(left).not.toContain('Canary-Row-7f3a');expect(left).not.toContain('Canary-Note-91c2');
 });
});
