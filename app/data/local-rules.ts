import {colors,phases,stillToDoColor,validCheckIn,validDay,MAX_NOTE,NOT_TODAY,type CheckIn,type Color,type Phase,type TrackerData} from './model';
import type {Change,Result} from './queue';

/** The server's tracker rules, applied in the browser for a local member (UI model page 15, 05's page 25), so the
 *  screens never fork: the same changes, phase events and Close checks as `server/tracker.py`, run on the local store's
 *  tracker. Both rule sets run the shared scenarios in `tests/fixtures/rule-scenarios.json`. Pure: no clock, no store. */

export class RuleError extends Error{constructor(readonly code:string,message=RULE_MESSAGES[code]??'Something went wrong. Reload and try again.'){super(message)}}
export const RULE_MESSAGES:Record<string,string>={
 changed:'Your tracker changed elsewhere. This is where your day stands now.',
 invalid_request:'Something went wrong. Reload and try again.',
 invalid_date:"Your device's date looks wrong. Check its date and time.",
 already_closed:'That day is already closed.',
 day_has_marks:'This day already has marks or reflections. Close it instead.',
 still_open:'A planned lucket is still red or yellow. Resolve it, then close.'};
export type LocalMove={event:'open';date:string}|{event:'next';checkIn?:CheckIn}|{event:'back';to:Phase}|{event:'cancel'}|{event:'review'}|{event:'close'};
export interface Shown {openDay:string|null;phase:string;revision:number}
const NEXT:Partial<Record<Phase,Phase>>={feel:'plan',plan:'do',do:'close'};
const copy=(t:TrackerData):TrackerData=>structuredClone(t);
const daysFrom=(today:string,day:string)=>Math.round((Date.parse(day+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86_400_000);

/** A batch of changes in order, each checked against the result of the one before (UI model pages 04 and 20). A cell
 *  that already holds `to` is saved; one that doesn't hold `from` is refused `changed`, and so is any change for a day
 *  no longer open. Neither the phase nor the revision changes. */
export function applyChanges(tracker:TrackerData,changes:readonly Change[]):{tracker:TrackerData;results:Result[]}{
 const t=copy(tracker),byId=new Map(t.rows.map(r=>[r.itemId,r])),results:Result[]=[];
 for(const c of changes){
  let saved=false;const row=byId.get(c.itemId);
  if(c.field!=='status'&&(t.openDay===null||c.openDay!==t.openDay)){/* refused: the day is no longer open */}
  else if(c.field==='reflection'){
   const current=t.reflections[c.itemId]??'',chosen=(c.to??'').trim();
   if(current===chosen)saved=true;
   else if(current===(c.from??'').trim()&&row){if(chosen)t.reflections[c.itemId]=chosen;else delete t.reflections[c.itemId];saved=true}
  }else if(c.field==='outcome'){
   const current=t.outcomes[c.itemId]?.outcome??null;
   if(row&&current===c.to)saved=true;
   else if(row&&current===c.from&&row.actionStatusDay===c.day){
    if(c.to===NOT_TODAY){t.outcomes[c.itemId]={outcome:NOT_TODAY,previous:row.actionStatusDay};row.actionStatusDay='white'}
    else{row.actionStatusDay=stillToDoColor(t.outcomes[c.itemId]?.previous??null);delete t.outcomes[c.itemId]}
    saved=true;
   }
  }else if(row){
   const key=c.field==='status'?'status':'actionStatusDay';
   if(row[key]===c.to)saved=true;
   else if(row[key]===c.from&&colors.includes(c.to as Color)){
    row[key]=c.to as Color;saved=true;
    if(c.field==='day')delete t.outcomes[c.itemId];   // any other Day change clears the outcome (page 20)
   }
  }
  results.push({itemId:c.itemId,field:c.field,outcome:saved?'saved':'refused',...(saved?{}:{code:'changed'})});
 }
 return {tracker:t,results};
}

/** One phase event (UI model page 02), as `server/tracker.py` checks it: the shown day, phase and revision, the pair,
 *  the guard. It answers the tracker after the event and, for `close`, the day as it was, which the local close keeps
 *  as its snapshot before the reset. A refusal throws RuleError with the server's code. */
export function applyEvent(tracker:TrackerData,move:LocalMove,shown:Shown,now:Date,today:string):{tracker:TrackerData;closed?:TrackerData}{
 const before=tracker,c=tracker.cycle;
 if(shown.openDay!==tracker.openDay||shown.phase!==c.phase||shown.revision!==c.revision)throw new RuleError('changed');
 // Times as the server writes them, to the second: "2026-12-12T20:00:00Z".
 const t=copy(tracker),cycle=t.cycle,at=now.toISOString().replace(/\.\d{3}Z$/,'Z'),phase=c.phase;
 cycle.revision=c.revision+1;cycle.changedAt=at;t.readAt=at;
 const marked=()=>t.rows.some(r=>r.actionStatusDay!=='white')||Object.keys(t.reflections).length>0||Object.keys(t.outcomes).length>0;
 const blankDay=()=>{t.rows.forEach(r=>{r.actionStatusDay='white'});t.reflections={};t.outcomes={};cycle.checkIn=null};
 if(move.event==='open'&&phase==='new-day'){
  if(!validDay(move.date))throw new RuleError('invalid_date');
  if(c.lastClosedDay!==null&&move.date<=c.lastClosedDay)throw new RuleError('already_closed');
  const ahead=daysFrom(today,move.date);
  if(ahead<-1||ahead>2)throw new RuleError('invalid_date');
  t.openDay=move.date;cycle.phase='feel';cycle.openedAt=at;
  cycle.checkIn={energy:null,mood:null,stress:null,motivation:null,note:null};
 }else if(move.event==='next'&&phase!=='new-day'&&NEXT[phase]&&(move.checkIn!==undefined)===(phase==='feel')){
  if(move.checkIn!==undefined){
   const note=move.checkIn.note,stored=c.checkIn?.note??null;
   if(!validCheckIn(move.checkIn,stored)||(note&&note.length>MAX_NOTE&&note!==stored))throw new RuleError('invalid_request');
   cycle.checkIn={...move.checkIn};
  }
  cycle.phase=NEXT[phase]!;
 }else if(move.event==='back'&&phase!=='new-day'&&phases.includes(move.to)&&phases.indexOf(move.to)<phases.indexOf(phase)){
  cycle.phase=move.to;
 }else if(move.event==='cancel'&&phase==='feel'){
  // Undo opening: refused while a Day cell holds a color, a reflection is kept, or an outcome is (page 20).
  if(marked())throw new RuleError('day_has_marks');
  t.openDay=null;cycle.phase='new-day';cycle.openedAt=null;cycle.checkIn=null;
 }else if(move.event==='review'&&(phase==='feel'||phase==='plan'||phase==='do')){
  cycle.phase='close';
 }else if(move.event==='close'&&phase==='close'){
  // A white square with an outcome passes; only red and yellow block.
  if(t.rows.some(r=>r.actionStatusDay==='red'||r.actionStatusDay==='yellow'))throw new RuleError('still_open');
  const day=t.openDay;blankDay();
  t.openDay=null;cycle.phase='new-day';cycle.openedAt=null;cycle.lastClosedDay=day;cycle.closedAt=at;
  return {tracker:t,closed:before};
 }else throw new RuleError('invalid_request');
 return {tracker:t};
}
