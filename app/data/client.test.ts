import {describe,it,expect} from 'vitest';
import {fromFor,beforeDone,shownRow,snapshot,copyOf,accountLabel} from './client';
import {makeMapView,type TrackerData} from './model';
import type {Entry} from './queue';

const DAY='2026-12-12';
const e=(seq:number,itemId:string,field:Entry['field'],from:string|null,to:string|null,extra:Partial<Entry>={}):Entry=>
 ({itemId,field,from,to,openDay:field==='status'?undefined:DAY,at:seq,seq,...extra});
const tracker:TrackerData={openDay:DAY,readAt:'2026-12-12T09:00:00Z',reflections:{},outcomes:{A2:{outcome:'not today',previous:'red'}},
 cycle:{phase:'do',revision:2,changedAt:null,openedAt:null,lastClosedDay:null,closedAt:null,checkIn:{energy:null,mood:null,stress:null,motivation:null,note:null}},
 rows:[{itemId:'A',level:'category',category:'A-Life',bucket:'',subBucket:'',name:'A-Life',status:'white',actionStatusDay:'white',currentFocus:''},
  {itemId:'A1',level:'bucket',category:'A-Life',bucket:'Mind',subBucket:'',name:'Mind',status:'red',actionStatusDay:'blue',currentFocus:''},
  {itemId:'A2',level:'bucket',category:'A-Life',bucket:'Body',subBucket:'',name:'Body',status:'red',actionStatusDay:'white',currentFocus:''},
  {itemId:'A21',level:'sub-bucket',category:'A-Life',bucket:'Body',subBucket:'Fasting',name:'Fasting',status:'green',actionStatusDay:'yellow',currentFocus:''}]};

describe('the client’s change helpers (UI model page 20)',()=>{
 it('starts the store signed out, with no side effect on import',()=>{expect(snapshot()).toEqual({phase:'signed-out',trusted:false})});
 it('finds any row as shown, with its outcome, categories and sub-buckets included',()=>{
  const view=makeMapView(tracker);
  expect([shownRow(view,'A')?.level,shownRow(view,'A21')?.actionStatus,shownRow(view,'A2')?.outcome,shownRow(view,'Z')]).toEqual(['category','yellow','not today',undefined]);
 });
 it('starts a change from the entry it merges into, else from the value shown, in tap order',()=>{
  const queue=[e(1,'A1','day','red','blue'),e(2,'B1','day','white','yellow')];
  expect(fromFor(queue,'A1','day',DAY,'blue')).toBe('red');               // merges into A1's newest entry
  expect(fromFor(queue,'A1','outcome',DAY,null)).toBe(null);              // another field: the value shown
  const later=[...queue,e(3,'A1','outcome',null,'not today',{day:'blue'})];
  expect(fromFor(later,'A1','day',DAY,'white')).toBe('white');            // a Day tap after the outcome: a new entry
  expect(fromFor([],'A1','status',undefined,'red')).toBe('red');
  expect(fromFor([e(1,'A1','day','red','blue',{openDay:'2026-12-11'})],'A1','day',DAY,'blue')).toBe('blue');
 });
 it('reads the close copy as T4 names it, and nothing else as a copy',()=>{
  const name='2026-12-12 — LifeBuckets — 2026-12-12T21-40-00Z';
  expect(copyOf({id:'f1',name})).toEqual({fileId:'f1',name});
  expect([copyOf(null),copyOf({id:'f1'}),copyOf({name})]).toEqual([null,null,null]);
 });
 it('Still to do after Done goes back to the color before Done while the queue holds it, else yellow',()=>{
  expect(beforeDone([e(1,'A1','day','red','blue')],'A1')).toBe('red');
  expect(beforeDone([e(1,'A1','day','green','blue')],'A1')).toBe('green');
  expect(beforeDone([e(1,'A1','day','white','blue')],'A1')).toBe('yellow');
  expect(beforeDone([],'A1')).toBe('yellow');
 });
});

describe('the account’s name on screen (S006-AC17)',()=>{
 it('is the display name, or empty: never the email',()=>{
  expect(accountLabel({displayName:' Pat Doe '})).toBe('Pat Doe');
  expect(accountLabel({displayName:null})).toBe('');expect(accountLabel(null)).toBe('');
  expect(accountLabel({displayName:'owner@example.test'})).toBe('');
  expect(accountLabel({displayName:null,email:'owner@example.test'} as never)).toBe('');
 });
});

// Codex's review of 5e8789d, finding C: a change is checked against the value its caller saw, apart from the value the
// queue started from, so a tap made in between is never overwritten. Written to fail first.
describe('a change checks the value its caller saw (Codex, finding C)',()=>{
 it('refuses a color whose caller saw another value, and accepts the one shown, queued changes included',async()=>{
  const client:Record<string,unknown>=await import('./client');
  const sawOther=client.expectedMismatch as ((row:{status:string;actionStatus:string},field:'status'|'actionStatusDay',expected:string)=>boolean)|undefined;
  expect(typeof sawOther).toBe('function');
  const row=shownRow(makeMapView(tracker),'A21')!;
  expect(sawOther!(row,'actionStatusDay','yellow')).toBe(false);
  expect(sawOther!(row,'actionStatusDay','white')).toBe(true);
  expect(sawOther!(row,'status','green')).toBe(false);
  expect(sawOther!(row,'status','red')).toBe(true);
 });
});
