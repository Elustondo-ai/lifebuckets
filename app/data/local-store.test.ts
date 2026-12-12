import {describe,it,expect} from 'vitest';
import {LocalStore,StoreFull,memoryBackend,databaseName,localPresence,rememberRegId,recalledRegId,forgetRegId,askPersistence,starterTracker,
 trackerToSheets,sheetsToTracker,parseCells} from './local-store';
import {makeMapView,parseTracker,type TrackerData} from './model';

const tracker=(openDay:string|null,day:'white'|'red'|'blue'='white'):TrackerData=>({openDay,readAt:'2026-12-12T09:00:00Z',reflections:{},outcomes:{},
 cycle:{phase:openDay?'do':'new-day',revision:3,changedAt:null,openedAt:null,lastClosedDay:'2026-12-11',closedAt:null,
  checkIn:openDay?{energy:null,mood:null,stress:null,motivation:null,note:null}:null},
 rows:[{itemId:'A',level:'category',category:'A-Life',bucket:'',subBucket:'',name:'A-Life',status:'white',actionStatusDay:'white',currentFocus:''},
  {itemId:'A1',level:'bucket',category:'A-Life',bucket:'Mind',subBucket:'',name:'A1-Mind',status:'red',actionStatusDay:day,currentFocus:'Canary-Focus-31'}]});
function small(){const m=new Map<string,string>();return {m,getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}}}

describe('the local store (UI model page 15)',()=>{
 it('seeds from a synthetic starter: seven categories, two buckets each, no day open, a valid tracker',()=>{
  const t=starterTracker(new Date('2026-12-12T08:00:00Z'));
  expect(()=>parseTracker(t)).not.toThrow();
  const view=makeMapView(t);
  expect(view.groups.map(g=>g.category.itemId)).toEqual(['A','B','C','D','E','F','G']);
  expect(view.groups.every(g=>g.buckets.length===2)).toBe(true);expect(t.openDay).toBe(null);
 });
 it('turns a tracker into Sheet rows and back, colors as numbers, outcomes as "Not today" and the color before',()=>{
  const t:TrackerData={...tracker('2026-12-12','red'),reflections:{A1:'Wrote'},outcomes:{A2:{outcome:'not today',previous:'yellow'}},
   rows:[...tracker('2026-12-12','red').rows,{itemId:'A2',level:'bucket',category:'A-Life',bucket:'Body',subBucket:'',name:'Body',status:'unknown',actionStatusDay:'white',currentFocus:''},
    {itemId:'A21',level:'sub-bucket',category:'A-Life',bucket:'Body',subBucket:'Fasting',name:'Fasting',status:'green',actionStatusDay:'blue',currentFocus:''}]};
  const sheets=trackerToSheets(t);
  expect(sheets.daily[2]).toEqual(['A1','A-Life','Mind','',-2,-2,null,null,'Canary-Focus-31',null,null,null,null]);
  expect(sheets.daily[3].slice(4,6)).toEqual([null,0]);
  expect(sheets.lifebuckets.slice(0,3)).toEqual([['Open day','2026-12-12',null,null],['Phase','do',null,null],['Revision',3,null,null]]);
  expect(sheets.lifebuckets.slice(12)).toEqual([['Reflections',null,'Outcome','Before'],['A1','Wrote',null,null],['A2',null,'Not today',-1]]);
  const back=sheetsToTracker(sheets,new Date('2026-12-12T09:00:00Z'));
  expect(back.rows.map(r=>[r.itemId,r.level,r.name])).toEqual([['A','category','A-Life'],['A1','bucket','Mind'],['A2','bucket','Body'],['A21','sub-bucket','Fasting']]);
  // An unknown value has no Sheet number, so it travels blank; local trackers hold only known colors.
  expect(back.rows.map(r=>[r.status,r.actionStatusDay])).toEqual([['white','white'],['red','red'],['white','white'],['green','blue']]);
  expect([back.openDay,back.cycle.phase,back.reflections,back.outcomes]).toEqual(['2026-12-12','do',{A1:'Wrote'},{A2:{outcome:'not today',previous:'yellow'}}]);
  // A starter: labels with no values, no day open.
  const starter=sheetsToTracker({daily:sheets.daily,lifebuckets:sheets.lifebuckets.slice(0,13).map(([label])=>[label,null,null,null])});
  expect([starter.openDay,starter.cycle.phase,starter.cycle.revision,starter.reflections]).toEqual([null,'new-day',0,{}]);
 });
 it('keeps the starter’s other columns and header labels, writing only A to F and I from the tracker (09’s answer 7)',async()=>{
  const header=['Item ID','Category','Bucket','Sub-bucket','Status','Action Status - Day','Description','Friction','Current Focus','Effort Points','Main Link','Action Status - Week','Action Status - Month'];
  const base={daily:[header,['A','A-Life'],['A1','A-Life','Mind','',1,0,'Read slowly','Low','',3,'https://example.test',1,-1],[]],lifebuckets:[['Open day']]};
  expect(parseCells(base)).toEqual(base);
  expect(parseCells({daily:[Array(14).fill(null)],lifebuckets:[]})).toBe(null);expect(parseCells({daily:[[{}]],lifebuckets:[]})).toBe(null);
  const sheets=trackerToSheets(tracker('2026-12-12','red'),base);
  expect(sheets.daily[0]).toEqual(header);
  expect(sheets.daily[2]).toEqual(['A1','A-Life','Mind','',-2,-2,'Read slowly','Low','Canary-Focus-31',3,'https://example.test',1,-1]);
  expect(sheets.daily[1]).toEqual(['A','A-Life','','',0,0,null,null,null,null,null,null,null]);
  const store=new LocalStore(memoryBackend());expect(await store.cells()).toBe(null);
  await store.seed(tracker(null),new Date(),base);expect(await store.cells()).toEqual(base);
 });
 it('names one database per uid and regId, so two accounts never open each other’s',()=>{
  expect(databaseName('uid-1','reg-a')).toBe('lifebuckets-local.v1.uid-1.reg-a');
  expect(databaseName('uid-1','reg-b')).not.toBe(databaseName('uid-1','reg-a'));
 });
 it('seeds the starter at the first start, records its started date, and keeps the tracker and queue together',async()=>{
  const store=new LocalStore(memoryBackend());
  expect(await store.tracker()).toBe(null);expect(await store.meta()).toEqual({startedAt:null});
  expect(await store.seed(tracker(null),new Date('2026-12-12T08:00:00Z'))).toEqual({startedAt:'2026-12-12T08:00:00.000Z'});
  expect(await store.tracker()).toEqual(tracker(null));
  const queue={entries:[{itemId:'A1',field:'day' as const,from:'white',to:'red',openDay:'2026-12-12',at:1,seq:1}],notSaved:[]};
  await store.save(tracker('2026-12-12','red'),queue);
  expect([await store.tracker(),await store.queue()]).toEqual([tracker('2026-12-12','red'),queue]);
 });
 it('closes in one transaction: a snapshot under a new ID and the reset day, or nothing when storage is full',async()=>{
  const store=new LocalStore(memoryBackend());await store.seed(tracker('2026-12-12','blue'));
  const kept=await store.close({day:'2026-12-12',closedAt:'2026-12-12T21:00:00Z',tracker:tracker('2026-12-12','blue')},tracker(null),()=>'snap-1');
  expect(kept.id).toBe('snap-1');
  expect((await store.snapshots()).map(s=>[s.id,s.day])).toEqual([['snap-1','2026-12-12']]);
  expect((await store.tracker())?.openDay).toBe(null);
  // Room for the seeded store and a little more, not for a whole snapshot as well.
  const probe=memoryBackend();await new LocalStore(probe).seed(tracker('2026-12-12','blue'));
  const tight=memoryBackend(JSON.stringify([...probe.data]).length+200),full=new LocalStore(tight);await full.seed(tracker('2026-12-12','blue'));
  const before=new Map(tight.data);
  await expect(full.close({day:'2026-12-12',closedAt:'2026-12-12T21:00:00Z',tracker:tracker('2026-12-12','blue')},tracker(null),()=>'snap-2'))
   .rejects.toBeInstanceOf(StoreFull);
  expect(tight.data).toEqual(before);expect((await full.tracker())?.openDay).toBe('2026-12-12');
 });
 it('marks a snapshot uploaded and keeps it, lists snapshots oldest first, and reads a broken record as missing',async()=>{
  const backend=memoryBackend(),store=new LocalStore(backend);await store.seed(tracker(null));
  for(const [id,at] of [['b','2026-12-11T21:00:00Z'],['a','2026-12-10T21:00:00Z']])
   await store.close({day:at.slice(0,10),closedAt:at,tracker:tracker(at.slice(0,10))},tracker(null),()=>id);
  await store.markUploaded('a',{fileId:'f-1',name:'2026-12-10 — LifeBuckets — 2026-12-10T21-00-00Z',at:'2026-12-12T10:00:00Z'});
  const list=await store.snapshots();
  expect(list.map(s=>[s.id,!!s.uploaded])).toEqual([['a',true],['b',false]]);
  backend.data.set('tracker',{broken:true});expect(await store.tracker()).toBe(null);
 });
 it('deletes only its own database',async()=>{
  const mine=memoryBackend(),theirs=memoryBackend();
  await new LocalStore(mine).seed(tracker(null));await new LocalStore(theirs).seed(tracker(null));
  await new LocalStore(mine).destroy();
  expect([mine.data.size,theirs.data.size]).toEqual([0,2]);
 });
 it('says when this browser lacks the local data the membership says should exist ("Explain only")',()=>{
  expect(localPresence(null,false,0)).toBe('new');
  expect(localPresence({startedAt:'2026-12-12T08:00:00Z',snapshotDay:null,snapshotCount:null},false,0)).toBe('missing');
  expect(localPresence({startedAt:'2026-12-01T08:00:00Z',snapshotDay:'2026-12-11',snapshotCount:5},true,3)).toBe('behind');
  expect(localPresence({startedAt:'2026-12-01T08:00:00Z',snapshotDay:'2026-12-11',snapshotCount:5},true,5)).toBe('present');
 });
 it('remembers the regId per uid for offline opening, and asks for lasting storage without failing',async()=>{
  const s=small();rememberRegId(s,'uid-1',{regId:'reg-a',state:'local'});
  expect(recalledRegId(s,'uid-1')).toEqual({regId:'reg-a',state:'local'});expect(recalledRegId(s,'uid-2')).toBe(null);
  s.setItem('lifebuckets.reg.uid-3','{"regId":"r","state":"none"}');expect(recalledRegId(s,'uid-3')).toBe(null);
  forgetRegId(s,'uid-1');expect(recalledRegId(s,'uid-1')).toBe(null);
  expect(await askPersistence({storage:{persist:async()=>true}})).toBe(true);
  expect(await askPersistence({storage:{persist:async()=>{throw Error('no')}}})).toBe(false);
  expect(await askPersistence({})).toBe(false);
 });
});
