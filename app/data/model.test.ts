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
import {parseTracker,makeMapView,localDay,type TrackerRow} from './model';
const r=(itemId:string,level:TrackerRow['level'],category:string,bucket='',subBucket='',extra:Partial<TrackerRow>={}):TrackerRow=>
 ({itemId,level,category,bucket,subBucket,name:subBucket||bucket||category,status:'white',actionStatusDay:'white',currentFocus:'',...extra});
const answer=(rows:TrackerRow[],openDay:string|null='2026-12-01')=>({openDay,rows,readAt:'2026-12-01T12:00:00Z'});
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
