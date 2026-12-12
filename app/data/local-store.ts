import {parseTracker,NOT_TODAY,type CellColor,type Color,type ItemOutcome,type Level,type TrackerData} from './model';
import {parseSaved,type SavedQueue} from './queue';

/** The browser's local store, "Always keep" (UI model page 15, 05's page 25): one IndexedDB database per uid and regId,
 *  holding the tracker, its queue and the closed days' snapshots. Sign-out keeps it; only the user clearing browser
 *  data, or closing an account that never connected a folder, removes it. Two accounts never open each other's. */

/** One closed day, kept under an ID that is never reused. `uploaded` is set once Drive verified its copy (D6); the
 *  browser keeps the snapshot even then ("Keep in browser too"). */
export interface Snapshot {id:string;day:string;closedAt:string;tracker:TrackerData;uploaded?:{fileId:string;name:string;at:string}}
/** What the store records about itself: when its first write happened, the started date the membership also holds. */
export interface LocalMeta {startedAt:string|null}
/** A write the browser refused for lack of space: nothing of it was kept (UI model page 15, "Full or unavailable"). */
export class StoreFull extends Error{constructor(){super('This browser’s storage is full.');this.name='StoreFull'}}
/** The store's storage, so tests use memory and the app IndexedDB. Every `write` is one transaction: all or nothing. */
export interface LocalBackend {
 read(key:string):Promise<unknown>;
 readAll(prefix:string):Promise<unknown[]>;
 write(puts:Record<string,unknown>,deletes?:string[]):Promise<void>;
 destroy():Promise<void>;
}
const TRACKER='tracker',QUEUE='queue',META='meta',SNAPSHOT='snapshot:',CELLS='cells';
export const databaseName=(uid:string,regId:string)=>'lifebuckets-local.v1.'+uid+'.'+regId;

/** The IndexedDB backend: one database per uid and regId, one object store of keyed values. A quota error is StoreFull. */
export function indexedDbBackend(uid:string,regId:string,factory:IDBFactory=indexedDB):LocalBackend{
 const name=databaseName(uid,regId);
 let opening:Promise<IDBDatabase>|undefined;
 const db=()=>opening??=new Promise<IDBDatabase>((resolve,reject)=>{
  const request=factory.open(name,1);
  request.onupgradeneeded=()=>{request.result.createObjectStore('kv')};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
 const full=(error:unknown)=>error instanceof DOMException&&(error.name==='QuotaExceededError'||error.name==='NS_ERROR_DOM_QUOTA_REACHED');
 async function run<T>(mode:IDBTransactionMode,work:(store:IDBObjectStore)=>IDBRequest<T>|void):Promise<T|undefined>{
  const tx=(await db()).transaction('kv',mode),store=tx.objectStore('kv');
  const request=work(store);
  return new Promise<T|undefined>((resolve,reject)=>{
   tx.oncomplete=()=>resolve(request?request.result:undefined);
   tx.onabort=tx.onerror=()=>reject(full(tx.error)?new StoreFull():tx.error);
  });
 }
 return {
  read:key=>run('readonly',store=>store.get(key)),
  readAll:async prefix=>(await run('readonly',store=>store.getAll(IDBKeyRange.bound(prefix,prefix+'￿'))))??[],
  write:async(puts,deletes=[])=>{
   try{await run('readwrite',store=>{for(const [k,v] of Object.entries(puts))store.put(v,k);for(const k of deletes)store.delete(k)})}
   catch(e){throw full(e)?new StoreFull():e}
  },
  destroy:async()=>{
   (await opening?.catch(()=>undefined))?.close();opening=undefined;
   await new Promise<void>((resolve,reject)=>{const r=factory.deleteDatabase(name);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('blocked'))});
  },
 };
}
/** A backend in memory, for tests; `quota` makes writes bigger than it fail as StoreFull, keeping nothing. */
export function memoryBackend(quota=Infinity):LocalBackend&{data:Map<string,unknown>}{
 const data=new Map<string,unknown>();
 const size=()=>JSON.stringify([...data]).length;
 return {data,
  read:async key=>structuredClone(data.get(key)),
  readAll:async prefix=>[...data].filter(([k])=>k.startsWith(prefix)).map(([,v])=>structuredClone(v)),
  write:async(puts,deletes=[])=>{
   const before=new Map(data);
   for(const [k,v] of Object.entries(puts))data.set(k,structuredClone(v));for(const k of deletes)data.delete(k);
   if(size()>quota){data.clear();before.forEach((v,k)=>data.set(k,v));throw new StoreFull()}
  },
  destroy:async()=>{data.clear()},
 };
}

/** One account's local store. Reads check what they load, so a broken or older record reads as missing. */
export class LocalStore {
 constructor(readonly backend:LocalBackend){}
 async tracker():Promise<TrackerData|null>{try{const v=await this.backend.read(TRACKER);return v?parseTracker(v):null}catch{return null}}
 async queue():Promise<SavedQueue|null>{try{return parseSaved(await this.backend.read(QUEUE))}catch{return null}}
 async meta():Promise<LocalMeta>{const v=await this.backend.read(META) as LocalMeta|undefined;return {startedAt:typeof v?.startedAt==='string'?v.startedAt:null}}
 /** The closed days, oldest first. */
 async snapshots():Promise<Snapshot[]>{
  const all=await this.backend.readAll(SNAPSHOT) as Snapshot[];
  return all.filter(s=>s&&typeof s.id==='string'&&typeof s.day==='string'&&typeof s.closedAt==='string'&&s.tracker)
   .sort((a,b)=>a.closedAt.localeCompare(b.closedAt));
 }
 /** The first start after Register: the starter becomes the tracker, and the started date is recorded. `cells` is the
  *  starter as the server gave it, kept so Daily's other columns (Description, Friction, Week…) reach the Sheet. */
 async seed(starter:TrackerData,now=new Date(),cells?:SheetRows|null):Promise<LocalMeta>{
  const meta={startedAt:now.toISOString()};
  await this.backend.write({[TRACKER]:starter,[META]:meta,...(cells?{[CELLS]:cells}:{})});
  return meta;
 }
 /** The starter's cells kept at seed, or null when the built-in starter was used or the record is broken. */
 async cells():Promise<SheetRows|null>{try{return parseCells(await this.backend.read(CELLS))}catch{return null}}
 /** A change, a phase event or a check-in: the tracker after the local rules, and the queue, together. */
 async save(tracker:TrackerData,queue?:SavedQueue):Promise<void>{
  await this.backend.write({[TRACKER]:tracker,...(queue?{[QUEUE]:queue}:{})});
 }
 /** A local close (UI model page 17): the snapshot under a new ID and the reset day, in one transaction. A quota error
  *  refuses it as StoreFull, with nothing reset. */
 async close(snapshot:Omit<Snapshot,'id'>,reset:TrackerData,newId:()=>string=()=>crypto.randomUUID()):Promise<Snapshot>{
  const kept:Snapshot={...snapshot,id:newId()};
  await this.backend.write({[SNAPSHOT+kept.id]:kept,[TRACKER]:reset});
  return kept;
 }
 /** Drive verified this snapshot's copy; the browser keeps the snapshot. */
 async markUploaded(id:string,uploaded:NonNullable<Snapshot['uploaded']>):Promise<void>{
  const s=await this.backend.read(SNAPSHOT+id) as Snapshot|undefined;
  if(s)await this.backend.write({[SNAPSHOT+id]:{...s,uploaded}});
 }
 /** Close account for a local-only member deletes this database, and nothing of any other account. */
 destroy():Promise<void>{return this.backend.destroy()}
}

/** What the membership remembers about the local store, with no content (05's page 25). */
export interface LocalMarkers {startedAt:string|null;snapshotDay:string|null;snapshotCount:number|null}
/** Whether this browser holds the local data the membership says should exist: `missing` when it holds none, `behind`
 *  when it holds fewer closed days. Either way the page only explains ("Explain only") and starts nothing new. */
export function localPresence(markers:LocalMarkers|null|undefined,hasTracker:boolean,snapshotCount:number):'present'|'new'|'missing'|'behind'{
 const expected=markers?.startedAt!=null||(markers?.snapshotCount??0)>0;
 if(!hasTracker)return expected?'missing':'new';
 return (markers?.snapshotCount??0)>snapshotCount?'behind':'present';
}

/** The browser remembers which regId, and which state, it holds for each uid, so it can open offline: the local store
 *  for a local member, the trusted copy for a linked one. No content. */
const REMEMBERED='lifebuckets.reg.';
type Small=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export interface Remembered {regId:string;state:'local'|'linked'|'linked_no_folder'}
export const rememberRegId=(storage:Small,uid:string,kept:Remembered)=>storage.setItem(REMEMBERED+uid,JSON.stringify(kept));
export function recalledRegId(storage:Small,uid:string):Remembered|null{
 try{
  const v=JSON.parse(storage.getItem(REMEMBERED+uid)??'null');
  return v&&typeof v.regId==='string'&&['local','linked','linked_no_folder'].includes(v.state)?{regId:v.regId,state:v.state}:null;
 }catch{return null}
}
export const forgetRegId=(storage:Small,uid:string)=>storage.removeItem(REMEMBERED+uid);

/** The starter that seeds a local tracker at the first start after Register (UI model page 15): seven categories with
 *  two buckets each, every square white and no day open. Synthetic until Pablo's sanitized starter replaces it. */
export function starterTracker(now=new Date()):TrackerData{
 const plan:[string,string,string[]][]=[['A','Life',['Mind','Body']],['B','Things',['Home','Money']],['C','Work',['Projects','Learning']],
  ['D','Friends',['Family','Friends']],['E','Muse',['Reading','Creating']],['F','Beyond',['Purpose','Giving']],['G','Fun',['Play','Rest']]];
 const rows=plan.flatMap(([code,name,buckets])=>{
  const category=code+'-'+name;
  return [{itemId:code,level:'category' as const,category,bucket:'',subBucket:'',name:category,status:'white' as const,actionStatusDay:'white' as const,currentFocus:''},
   ...buckets.map((b,i)=>({itemId:code+(i+1),level:'bucket' as const,category,bucket:code+(i+1)+'-'+b,subBucket:'',name:code+(i+1)+'-'+b,
    status:'white' as const,actionStatusDay:'white' as const,currentFocus:''}))];
 });
 return {openDay:null,readAt:now.toISOString(),reflections:{},outcomes:{},rows,
  cycle:{phase:'new-day',revision:0,changedAt:null,openedAt:null,lastClosedDay:null,closedAt:null,checkIn:null}};
}
/** Asks the browser to keep the store through storage pressure, at the first start; a refusal changes nothing. */
export async function askPersistence(nav:{storage?:{persist?:()=>Promise<boolean>}}=typeof navigator==='undefined'?{}:navigator):Promise<boolean>{
 try{return await nav.storage?.persist?.()??false}catch{return false}
}

// ---- The tracker as Sheet rows (T3's setup, snapshots and starter) ------------------------------------------------

/** A Sheet cell as the server carries it: a number, text, a boolean or blank. */
export type SheetCell=string|number|boolean|null;
export interface SheetRows {daily:SheetCell[][];lifebuckets:SheetCell[][]}
/** The Sheet's color numbers: 2 blue, 1 green, 0 white, −1 yellow, −2 red; an unknown value stays blank. */
const NUMBER:Partial<Record<CellColor,number>>={blue:2,green:1,white:0,yellow:-1,red:-2};
const COLOR_OF:Record<string,Color>={'2':'blue','1':'green','0':'white','-1':'yellow','-2':'red'};
export const DAILY_HEADER:SheetCell[]=['Item ID','Category','Bucket','Sub-bucket','Status','Action Status - Day','','','Current Focus','','','',''];
export const CYCLE_LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Mood','Stress','Motivation','Note','Reflections'];
const blank=(v:SheetCell|undefined)=>v===null||v===undefined||v==='';
const cellText=(v:SheetCell|undefined)=>blank(v)?'':String(v).trim();
function colorOf(v:SheetCell|undefined):CellColor{
 if(blank(v))return 'white';
 const n=typeof v==='number'?v:Number(String(v).trim());
 return Number.isInteger(n)&&String(n) in COLOR_OF?COLOR_OF[String(n)]:'unknown';
}
const DAILY_WIDTH=13,MODELLED=[0,1,2,3,4,5,8];
const isCell=(v:unknown)=>v===null||typeof v==='string'||typeof v==='number'||typeof v==='boolean';
const isRows=(v:unknown,width:number)=>Array.isArray(v)&&v.every(r=>Array.isArray(r)&&r.length<=width&&r.every(isCell));
/** Checks cells as `GET /api/registration/starter` gives them: Daily rows of up to 13 cells (A:M), LifeBuckets rows of
 *  up to 4 (A:D), each a number, text, a boolean or null. */
export function parseCells(value:unknown):SheetRows|null{
 const v=value as Partial<SheetRows>|null|undefined;
 return v&&isRows(v.daily,DAILY_WIDTH)&&isRows(v.lifebuckets,4)?{daily:v.daily!,lifebuckets:v.lifebuckets!}:null;
}
/** One Daily row: `kept`, the starter's row for the item, padded to 13 cells, with only the columns LifeBuckets models
 *  (A to F and I) written from the tracker, so the other columns survive the move to Drive (09's answer 7). */
function dailyCells(r:TrackerData['rows'][number],kept?:SheetCell[]):SheetCell[]{
 const row:SheetCell[]=Array.from({length:DAILY_WIDTH},(_,i)=>kept?.[i]??null);
 const mine:SheetCell[]=[r.itemId,r.category,r.bucket,r.subBucket,NUMBER[r.status]??null,NUMBER[r.actionStatusDay]??null,null,null,r.currentFocus||null];
 for(const i of MODELLED)row[i]=mine[i];
 return row;
}
/** The tracker as Daily's rows (the header, then one row of 13 cells per item) and the LifeBuckets tab's rows 1 to n:
 *  the 13 labels with their values, then each reflection or outcome as Item ID, text, "Not today" and the color before.
 *  `base`, the starter's cells kept at seed, gives the header's other labels and each item's other columns. */
export function trackerToSheets(t:TrackerData,base?:SheetRows|null):SheetRows{
 const header=Array.from({length:DAILY_WIDTH},(_,i)=>base?.daily[0]?.[i]??null);
 for(const i of MODELLED)header[i]=DAILY_HEADER[i];
 const kept=new Map((base?.daily.slice(1)??[]).filter(r=>!blank(r[0])).map(r=>[cellText(r[0]),r]));
 const daily:SheetCell[][]=[header,...t.rows.map(r=>dailyCells(r,kept.get(r.itemId)))];
 const c=t.cycle,k=c.checkIn;
 const values:SheetCell[]=[t.openDay,t.openDay?c.phase:null,c.revision,c.changedAt,c.openedAt,c.lastClosedDay,c.closedAt,
  k?.energy??null,k?.mood??null,k?.stress??null,k?.motivation??null,k?.note??null,null];
 const lifebuckets:SheetCell[][]=CYCLE_LABELS.map((label,i)=>[label,values[i],null,null]);
 lifebuckets[12]=['Reflections',null,'Outcome','Before'];
 for(const id of [...new Set([...Object.keys(t.reflections),...Object.keys(t.outcomes)])]){
  const o=t.outcomes[id];
  lifebuckets.push([id,t.reflections[id]??null,o?'Not today':null,o?.previous?NUMBER[o.previous]??null:null]);
 }
 return {daily,lifebuckets};
}
/** Sheet rows back to a tracker, as the server reads them: levels from which of Bucket and Sub-bucket are filled, the
 *  name from the deepest, colors from their numbers, and the LifeBuckets block's cycle, reflections and outcomes. Used
 *  for the starter, which has no day open. */
export function sheetsToTracker(sheets:SheetRows,now=new Date()):TrackerData{
 const rows=sheets.daily.slice(1).filter(r=>!blank(r[0])).map(r=>{
  const itemId=cellText(r[0]),category=cellText(r[1]),bucket=cellText(r[2]),subBucket=cellText(r[3]);
  const level:Level=subBucket?'sub-bucket':bucket?'bucket':'category';
  return {itemId,level,category,bucket,subBucket,name:subBucket||bucket||category,status:colorOf(r[4]),actionStatusDay:colorOf(r[5]),currentFocus:cellText(r[8])};
 });
 const at=(i:number)=>sheets.lifebuckets[i]?.[1];
 const day=cellText(at(0))||null,num=(i:number)=>{const v=at(i);return typeof v==='number'&&Number.isInteger(v)?v:null};
 const time=(i:number)=>cellText(at(i))||null;
 const reflections:Record<string,string>={},outcomes:Record<string,ItemOutcome>={};
 for(const r of sheets.lifebuckets.slice(13)){
  const id=cellText(r[0]);if(!id)continue;
  if(!blank(r[1]))reflections[id]=cellText(r[1]);
  if(cellText(r[2]).toLowerCase()===NOT_TODAY){const p=colorOf(r[3]);outcomes[id]={outcome:NOT_TODAY,previous:blank(r[3])?null:p}}
 }
 const phase=day&&['feel','plan','do','close'].includes(cellText(at(1)))?cellText(at(1)) as 'feel':'new-day';
 return parseTracker({openDay:phase==='new-day'?null:day,readAt:now.toISOString(),rows,
  reflections:phase==='new-day'?{}:reflections,outcomes:phase==='new-day'?{}:outcomes,
  cycle:{phase,revision:num(2)??0,changedAt:time(3),openedAt:phase==='new-day'?null:time(4),lastClosedDay:time(5),closedAt:time(6),
   checkIn:phase==='new-day'?null:{energy:num(7),mood:num(8),stress:num(9),motivation:num(10),note:time(11)}}});
}
