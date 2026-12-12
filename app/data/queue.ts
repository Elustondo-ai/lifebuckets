import {colors,validDay,stillToDoColor,MAX_REFLECTION,NOT_TODAY,type CellColor,type Color,type ItemOutcome,type TrackerRow} from './model';

/** The changes the device holds and the tracker does not have yet, and the loop that sends them in batches to
 *  `POST /api/tracker/changes` (UI model pages 05, 07, 13 and 20; 05's page 21). Pure, with its clock and network
 *  injected, so the timing can be tested; client.ts wires it to the session, the server and the saved copy. */

/** Status and Day cells carry color names; a reflection carries its text, '' when there is none; an outcome is null or
 *  "not today", with `day`, the square shown, which the server checks (UI model page 20). Day, reflection and outcome
 *  changes name the open day they belong to, and the server refuses them once that day is no longer open. */
export type ChangeField='status'|'day'|'reflection'|'outcome';
export interface Change {itemId:string;field:ChangeField;from:string|null;to:string|null;openDay?:string;day?:Color}
/** A queued change, with the time it was queued (the 5 s rule counts from the oldest) and a sequence number that
 *  tells apart two entries for one cell, which page 20's tap order allows. */
export interface Entry extends Change {at:number;seq:number}
/** The server's answer for one change of a batch. */
export interface Result {itemId:string;field:ChangeField;outcome:'saved'|'refused';code?:string}
/** A change the tracker refused: its value wins, the row says Not saved, and nothing merges. `to` keeps what the user
 *  chose, so a refused reflection's text stays until it is kept or discarded. `seen` is set once the panel was opened. */
export interface NotSaved {itemId:string;field:ChangeField;to:string|null;code?:string;seen:boolean}
/** What a trusted device saves after every change, beside its tracker copy. */
export interface SavedQueue {entries:Entry[];notSaved:NotSaved[]}

export const QUIET_MS=2_000,OLDEST_MS=5_000,SPACING_MS=4_000,MAX_CHANGES=25;
/** The server's limit is 16 KB; the batch stays under it however "KB" is counted. */
export const MAX_BODY_BYTES=16_000;
export const RETRY_SECONDS=[5,10,20,40,80] as const,JITTER=0.2,RATE_WAIT_MS=60_000,MAX_RATE_LIMITED=3;

const fields:ChangeField[]=['status','day','reflection','outcome'];
export const cellKey=(c:{itemId:string;field:ChangeField})=>c.field+' '+c.itemId;
/** The change as it travels: no queue time or sequence, `openDay` only for Day, reflection and outcome changes, and
 *  `day` only for an outcome. */
export function wire(c:Change):Change{
 const {itemId,field,from,to}=c;
 return {itemId,field,from,to,...(c.openDay!==undefined?{openDay:c.openDay}:{}),...(field==='outcome'&&c.day?{day:c.day}:{})};
}
const isColor=(v:unknown)=>colors.includes(v as Color);
export function validChange(value:unknown):value is Change{
 if(!value||typeof value!=='object')return false;
 const c=value as Record<string,unknown>;
 if(typeof c.itemId!=='string'||!c.itemId.trim()||!fields.includes(c.field as ChangeField))return false;
 if(c.field==='outcome'){
  const ok=(v:unknown)=>v===null||v===NOT_TODAY;
  if(!ok(c.from)||!ok(c.to)||!isColor(c.day))return false;
 }else{
  if(c.day!==undefined)return false;
  if(typeof c.from!=='string'||typeof c.to!=='string')return false;
  if(c.field==='reflection'?c.from.length>MAX_REFLECTION||c.to.length>MAX_REFLECTION:!isColor(c.from)||!isColor(c.to))return false;
 }
 return c.field==='status'?c.openDay===undefined:validDay(c.openDay);
}

/** Adds one change in tap order (UI model page 20). It merges only into the item's newest entry, and only when that
 *  entry is for the same field and day: more taps change only `to`, and when `to` comes back to `from` the entry goes,
 *  unless it is in flight, where it must still undo what the batch may save. Otherwise the change is a new entry, so
 *  a Day tap after a pending outcome is a third entry, never merged into the first. */
export function addChange(entries:readonly Entry[],change:Change,now:number,inFlight:ReadonlySet<number>=new Set()):Entry[]{
 let i=-1;for(let j=entries.length-1;j>=0;j--)if(entries[j].itemId===change.itemId){i=j;break}
 const old=i>=0&&entries[i].field===change.field&&entries[i].openDay===change.openDay?entries[i]:undefined;
 if(old){
  const next:Entry={...old,to:change.to};
  if(next.to===next.from&&!inFlight.has(old.seq))return entries.filter((_,j)=>j!==i);
  return entries.map((e,j)=>j===i?next:e);
 }
 if(change.from===change.to)return [...entries];
 const seq=entries.reduce((m,e)=>Math.max(m,e.seq),0)+1;
 return [...entries,{...wire(change),at:now,seq}];
}
export const batchBody=(batch:readonly Change[])=>({changes:batch.map(wire)});
export const bodyBytes=(batch:readonly Change[])=>new TextEncoder().encode(JSON.stringify(batchBody(batch))).length;
/** The next batch: the oldest entries in order, up to 25 changes and 16 KB, and always at least one. It ends before a
 *  cell already in the batch, so the server never meets one cell twice in one request. */
export function takeBatch(entries:readonly Entry[],maxChanges=MAX_CHANGES,maxBytes=MAX_BODY_BYTES):Entry[]{
 const batch:Entry[]=[],cells=new Set<string>();
 for(const entry of entries){
  if(batch.length===maxChanges||cells.has(cellKey(entry))||(batch.length&&bodyBytes([...batch,entry])>maxBytes))break;
  batch.push(entry);cells.add(cellKey(entry));
 }
 return batch;
}
/** When the next batch may start: 2 s after the last tap, no later than 5 s after the oldest entry, and at least 4 s
 *  after the last start. Null with nothing queued. */
export function dueAt(entries:readonly Entry[],lastTap:number,lastStart:number):number|null{
 if(!entries.length)return null;
 const oldest=Math.min(...entries.map(e=>e.at));
 return Math.max(Math.min(lastTap+QUIET_MS,oldest+OLDEST_MS),lastStart+SPACING_MS);
}
/** The wait after the nth failed send in a row: 5, 10, 20, 40 and 80 s, each within 20%; null after that: pause. */
export function retryDelay(failure:number,random:()=>number=Math.random):number|null{
 const seconds=RETRY_SECONDS[failure-1];
 return seconds===undefined?null:Math.round(seconds*1000*(1+JITTER*(2*random()-1)));
}
/** Applies a batch's results, each matched to the entry it was sent from. A saved change leaves the queue, or, if that
 *  entry was tapped again meanwhile, stays with the saved value as its new `from`. A refused one leaves the queue and
 *  is reported, with the latest value chosen. A change the answer does not mention stays and goes again. */
export function settle(entries:readonly Entry[],sent:readonly Entry[],results:readonly Result[],now:number):
 {entries:Entry[];refused:NotSaved[]}{
 let next=[...entries];const refused:NotSaved[]=[];
 for(const s of sent){
  const result=results.find(r=>cellKey(r)===cellKey(s));
  if(!result)continue;
  const current=next.find(e=>e.seq===s.seq);
  if(result.outcome==='saved'){
   if(current&&current.to===s.to)next=next.filter(e=>e!==current);
   else if(current)next=next.map(e=>e===current?{...current,from:s.to,at:now}:e);
  }else{
   if(current)next=next.filter(e=>e!==current);
   refused.push({itemId:s.itemId,field:s.field,to:(current??s).to,...(result.code?{code:result.code}:{}),seen:false});
  }
 }
 return {entries:next,refused};
}
/** Adds refusals to the Not saved list, one per cell, the newest winning. */
export function mergeNotSaved(list:readonly NotSaved[],refused:readonly NotSaved[]):NotSaved[]{
 const keys=new Set(refused.map(cellKey));
 return [...list.filter(n=>!keys.has(cellKey(n))),...refused];
}
/** The tracker as the screens draw it: the tracker as last read, with the queue laid over it in order (UI model
 *  pages 10 and 20). A Day change clears the item's outcome; Not today turns the square white and keeps the square
 *  shown as `previous`; clearing it writes Still to do today's color. Refused reflection text still kept shows too;
 *  empty text means none. */
export function overlayTracker(data:{rows:readonly TrackerRow[];reflections:Readonly<Record<string,string>>;outcomes:Readonly<Record<string,ItemOutcome>>},
 entries:readonly Entry[],notSaved:readonly NotSaved[]=[]):{rows:TrackerRow[];reflections:Record<string,string>;outcomes:Record<string,ItemOutcome>}{
 const rows=data.rows.map(r=>({...r})),byId=new Map(rows.map(r=>[r.itemId,r]));
 const reflections:Record<string,string>={...data.reflections},outcomes:Record<string,ItemOutcome>={...data.outcomes};
 const reflect=(itemId:string,text:string|null)=>{if(text)reflections[itemId]=text;else delete reflections[itemId]};
 for(const n of notSaved)if(n.field==='reflection')reflect(n.itemId,n.to);
 for(const e of entries){
  const row=byId.get(e.itemId);
  if(e.field==='reflection'){reflect(e.itemId,e.to);continue}
  if(!row)continue;
  if(e.field==='status')row.status=e.to as Color;
  else if(e.field==='day'){row.actionStatusDay=e.to as Color;delete outcomes[e.itemId]}
  else if(e.to===NOT_TODAY){outcomes[e.itemId]={outcome:NOT_TODAY,previous:(e.day??row.actionStatusDay) as CellColor};row.actionStatusDay='white'}
  else{row.actionStatusDay=stillToDoColor(outcomes[e.itemId]?.previous??null);delete outcomes[e.itemId]}
 }
 return {rows,reflections,outcomes};
}
/** The rows alone, with the queue laid over them. */
export const overlayRows=(rows:readonly TrackerRow[],entries:readonly Entry[])=>overlayTracker({rows,reflections:{},outcomes:{}},entries).rows;
/** The reflections alone: the tracker's, then refused text still kept, then queued text. */
export const overlayReflections=(base:Readonly<Record<string,string>>,entries:readonly Entry[],notSaved:readonly NotSaved[])=>
 overlayTracker({rows:[],reflections:base,outcomes:{}},entries,notSaved).reflections;
/** A saved queue, or null when it cannot be trusted. A queue saved before sequence numbers gets them in order. */
export function parseSaved(value:unknown):SavedQueue|null{
 if(!value||typeof value!=='object')return null;
 const {entries,notSaved}=value as Record<string,unknown>;
 if(!Array.isArray(entries)||!Array.isArray(notSaved))return null;
 const okEntry=(e:unknown)=>validChange(e)&&Number.isFinite((e as Entry).at)&&((e as Entry).seq===undefined||Number.isInteger((e as Entry).seq));
 const okRefusal=(n:unknown)=>{
  if(!n||typeof n!=='object')return false;
  const r=n as Record<string,unknown>;
  return typeof r.itemId==='string'&&fields.includes(r.field as ChangeField)&&(typeof r.to==='string'||r.to===null)&&
   typeof r.seen==='boolean'&&(r.code===undefined||typeof r.code==='string');
 };
 if(!entries.every(okEntry)||!notSaved.every(okRefusal))return null;
 const list=(entries as Entry[]).map((e,i)=>({...wire(e),at:e.at,seq:e.seq??i+1}));
 if(new Set(list.map(e=>e.seq)).size!==list.length)return null;
 return {entries:list,notSaved:(notSaved as NotSaved[]).map(n=>({...n}))};
}

/** One batch's outcome, as client.ts reads the answer. `offline`: the device reports no connection. `network`: the
 *  request failed while online, or the answer was not the server's. */
export type BatchAnswer=
 |{kind:'ok';results:Result[]}
 |{kind:'offline'}
 |{kind:'network'}
 |{kind:'status';status:number;code?:string;message?:string};
/** Why sending stopped: five failures in a row, three 429s in a row, a second 401, or another refusal (400, 422…). */
export interface Pause {reason:'retries'|'rate-limited'|'sign-in'|'server';message?:string}
export type SyncState='saved'|'waiting'|'syncing'|'offline'|'paused';
/** What the sync chip shows (GUI page 24). `retryAt` is when a retry or the 429 wait ends. */
export interface SyncStatus {state:SyncState;count:number;retryAt:number|null;pause:Pause|null;notSaved:NotSaved[];
 lastSavedAt:number|null}
export type DrainResult='saved'|'offline'|'paused'|'failed'|'timeout';
export interface SyncDeps {
 send(changes:Change[],options:{keepalive:boolean;refresh:boolean}):Promise<BatchAnswer>;
 online():boolean;
 save(saved:SavedQueue):void;
 changed():void;
 now?:()=>number;random?:()=>number;
 setTimer?:(fn:()=>void,ms:number)=>unknown;clearTimer?:(id:unknown)=>void;
}
export interface Sync {
 /** Queues a change at once and schedules its batch. */
 add(change:Change):void;
 /** Sync now: resumes after a pause, skips a pending retry, and sends as soon as the 4 s spacing allows. During the 60 s
  *  wait after a 429 it waits too. Coming back online, opening the app and asking the assistant use it. */
 syncNow():void;
 /** A phase event: starts a send soon, without lifting a pause or skipping a retry or 429 wait. */
 kick():void;
 /** Leaving the app: sends the next batch at once, with `keepalive`, unless one is in flight, the queue is paused or a
  *  429 wait is running. */
 leave():void;
 /** Sends everything now and resolves when the queue is empty and its last batch answered (`saved`), or as soon as a
  *  batch fails, the device is offline, the queue is paused (it stays paused) or the time runs out. Close day, signing
  *  out and asking the assistant use it. */
 drain(timeoutMs?:number):Promise<DrainResult>;
 status():SyncStatus;
 entries():Entry[];
 /** The panel was opened: the chip stops counting the refusals shown. */
 acknowledge():void;
 /** Drops one refusal, such as a reflection the user discarded. */
 forget(itemId:string,field:ChangeField):void;
 /** Drops the refused colors, for Try again and after a phase move; refused reflections stay until kept or discarded. */
 clearRefusedMarks():void;
 /** Ends the loop: no timer fires and no answer is applied after this. */
 stop():void;
}

export function createSync(deps:SyncDeps,saved?:SavedQueue|null):Sync{
 const now=deps.now??(()=>Date.now()),random=deps.random??Math.random;
 const setTimer=deps.setTimer??((fn,ms)=>setTimeout(fn,ms));
 const clearTimer=deps.clearTimer??(id=>clearTimeout(id as ReturnType<typeof setTimeout>));
 let entries:Entry[]=saved?.entries.map(e=>({...e}))??[],notSaved:NotSaved[]=saved?.notSaved.map(n=>({...n}))??[];
 let inFlight:Entry[]|null=null,timer:unknown,stopped=false,urgent=false,pause:Pause|null=null;
 let lastTap=-Infinity,lastStart=-Infinity,waitKind:'retry'|'rate'|null=null,waitUntil=0;
 let failures=0,rateStreak=0,lastSavedAt:number|null=null;
 const waiters=new Set<(answer:BatchAnswer|null)=>void>();
 const persist=()=>deps.save({entries:entries.map(e=>({...e})),notSaved:notSaved.map(n=>({...n}))});
 const notify=()=>{if(!stopped)deps.changed()};
 function cancelTimer(){if(timer!==undefined){clearTimer(timer);timer=undefined}}
 // A saved queue waits for syncNow after the first read; nothing is scheduled until a change or a trigger.
 function schedule(){
  cancelTimer();
  if(stopped||inFlight||pause||!entries.length)return;
  // Offline nothing is scheduled: coming back online calls syncNow. A drain waiting for a batch ends now.
  if(!deps.online()){waiters.forEach(w=>w({kind:'offline'}));return}
  const spaced=lastStart+SPACING_MS;
  const due=waitKind==='rate'?Math.max(waitUntil,spaced):urgent?Math.max(now(),spaced):
   waitKind==='retry'?Math.max(waitUntil,spaced):dueAt(entries,lastTap,lastStart)!;
  timer=setTimer(()=>{timer=undefined;start(false)},Math.max(0,due-now()));
 }
 function start(keepalive:boolean){
  if(stopped||inFlight||pause||!entries.length)return;
  if(!deps.online()){waiters.forEach(w=>w({kind:'offline'}));notify();return}
  const batch=takeBatch(entries);
  inFlight=batch;lastStart=now();waitKind=null;
  notify();
  void post(batch,keepalive,false);
 }
 async function post(batch:Entry[],keepalive:boolean,refresh:boolean){
  let answer:BatchAnswer;
  try{answer=await deps.send(batch.map(wire),{keepalive,refresh})}catch{answer={kind:'network'}}
  if(!stopped)handle(batch,answer,keepalive,refresh);
 }
 function handle(batch:Entry[],answer:BatchAnswer,keepalive:boolean,refreshed:boolean){
  // A 401 refreshes the sign-in once and sends the same batch again; it stays in flight meanwhile.
  if(answer.kind==='status'&&answer.status===401&&!refreshed){void post(batch,keepalive,true);return}
  inFlight=null;
  if(answer.kind==='ok'){
   failures=0;rateStreak=0;lastSavedAt=now();
   const settled=settle(entries,batch,answer.results,now());
   entries=settled.entries;notSaved=mergeNotSaved(notSaved,settled.refused);
   if(!entries.length)urgent=false;
  }else{
   urgent=false;
   const status=answer.kind==='status'?answer.status:0;
   if(status!==429)rateStreak=0;
   if(answer.kind==='offline'){/* back online resumes: see syncNow */}
   else if(answer.kind==='network'||status===502||status===503||status===504){
    const delay=retryDelay(++failures,random);
    if(delay===null)pause={reason:'retries'};else{waitKind='retry';waitUntil=now()+delay}
   }else if(status===429){
    // The 60 s wait holds even after the third 429 pauses the queue, so Sync now waits it out too (GUI page 24).
    waitKind='rate';waitUntil=now()+RATE_WAIT_MS;
    if(++rateStreak>=MAX_RATE_LIMITED)pause={reason:'rate-limited',message:answer.message};
   }else pause={reason:status===401?'sign-in':'server',message:answer.message};
  }
  persist();
  waiters.forEach(w=>w(answer));
  schedule();notify();
 }
 function syncNow(){
  if(stopped)return;
  if(pause){pause=null;failures=0;rateStreak=0}
  // A pending retry is skipped; a 429's 60 s wait is kept until it ends.
  if(waitKind==='retry'||(waitKind==='rate'&&waitUntil<=now()))waitKind=null;
  urgent=entries.length>0;
  schedule();notify();
 }
 return {
  add(change){
   if(stopped)return;
   const flying=new Set((inFlight??[]).map(e=>e.seq));
   entries=addChange(entries,change,now(),flying);
   notSaved=notSaved.filter(n=>cellKey(n)!==cellKey(change));
   lastTap=now();persist();schedule();notify();
  },
  syncNow,
  kick(){
   // A phase event or a question starts a send, but never lifts a pause or skips a wait (05's page 21).
   if(stopped||pause||!entries.length)return;
   if(waitKind===null)urgent=true;
   schedule();notify();
  },
  leave(){
   if(stopped||pause||inFlight||!entries.length||waitKind==='rate')return;
   cancelTimer();start(true);
  },
  drain(timeoutMs){
   if(stopped)return Promise.resolve<DrainResult>('failed');
   if(!entries.length&&!inFlight)return Promise.resolve<DrainResult>('saved');
   if(!deps.online())return Promise.resolve<DrainResult>('offline');
   // A paused queue stays paused: Close day and signing out stop and say so; only Sync now, reopening the app or
   // coming back online resume it.
   if(pause)return Promise.resolve<DrainResult>('paused');
   return new Promise<DrainResult>(resolve=>{
    let limit:unknown;
    const done=(result:DrainResult)=>{waiters.delete(waiter);if(limit!==undefined)clearTimer(limit);resolve(result)};
    const waiter=(answer:BatchAnswer|null)=>{
     if(answer===null)done('failed');
     else if(answer.kind!=='ok')done(pause?'paused':answer.kind==='offline'?'offline':'failed');
     else if(!entries.length&&!inFlight)done('saved');
    };
    waiters.add(waiter);
    if(timeoutMs!==undefined)limit=setTimer(()=>done('timeout'),timeoutMs);
    syncNow();
   });
  },
  status(){
   const state:SyncState=inFlight?'syncing':pause?'paused':!deps.online()?'offline':entries.length?'waiting':'saved';
   return {state,count:entries.length,retryAt:waitKind&&!inFlight&&!pause?waitUntil:null,pause:pause&&{...pause},
    notSaved:notSaved.map(n=>({...n})),lastSavedAt};
  },
  entries:()=>entries.map(e=>({...e})),
  acknowledge(){notSaved=notSaved.map(n=>({...n,seen:true}));persist();notify()},
  forget(itemId,field){notSaved=notSaved.filter(n=>!(n.itemId===itemId&&n.field===field));persist();notify()},
  clearRefusedMarks(){notSaved=notSaved.filter(n=>n.field==='reflection');persist();notify()},
  stop(){stopped=true;cancelTimer();waiters.forEach(w=>w(null))},
 };
}
