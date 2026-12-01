import {describe,it,expect} from 'vitest';
import {saveTracker,loadTracker,clearTrackers,CACHE_PREFIX} from './tracker-cache';
function memory(){
 const data=new Map<string,string>();
 return {data,get length(){return data.size},key:(i:number)=>[...data.keys()][i]??null,
  getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)},removeItem:(k:string)=>{data.delete(k)}};
}
const tracker={openDay:'2026-12-01',readAt:'2026-12-01T12:00:00Z',rows:[{itemId:'A',level:'category' as const,category:'Life',bucket:'',
 subBucket:'',name:'Canary-Row-7f3a',status:'blue' as const,actionStatusDay:'white' as const,currentFocus:''}]};
describe('the trusted offline copy',()=>{
 it('keeps the last answer per account with the time it was saved',()=>{
  const s=memory();saveTracker(s,'owner',tracker,new Date('2026-12-01T12:05:00Z'));
  expect(loadTracker(s,'owner')).toEqual({savedAt:'2026-12-01T12:05:00.000Z',data:tracker});
  expect(loadTracker(s,'other')).toBe(null);
 });
 it('ignores a copy it cannot trust',()=>{
  const s=memory();
  for(const raw of ['broken','{}',JSON.stringify({savedAt:'soon',data:tracker}),JSON.stringify({savedAt:'2026-12-01T12:00:00Z',data:{...tracker,rows:[{}]}})]){
   s.setItem(CACHE_PREFIX+'owner',raw);expect(loadTracker(s,'owner')).toBe(null);
  }
 });
 it('clears every account’s copy and nothing else',()=>{
  const s=memory();saveTracker(s,'owner',tracker);saveTracker(s,'other',tracker);s.setItem('lifebuckets.trusted','yes');
  clearTrackers(s);
  expect([...s.data.keys()]).toEqual(['lifebuckets.trusted']);
  expect(JSON.stringify([...s.data.values()])).not.toContain('Canary-Row-7f3a');
 });
});
