export const colors = ['blue','green','white','yellow','red'] as const;
export type Color = typeof colors[number];
export type CellColor = Color | 'unknown';
export type ColorField = 'status' | 'actionStatusDay';
export type Level = 'category' | 'bucket' | 'sub-bucket';
/** One Daily row as the server answers it (page 23). */
export interface TrackerRow {
  itemId: string; level: Level; category: string; bucket: string; subBucket: string; name: string;
  status: CellColor; actionStatusDay: CellColor; currentFocus: string;
}
/** The daily cycle (UI model page 01). `new-day` means no day is open; the other four are a day's phases. */
export const phases = ['feel','plan','do','close'] as const;
export type Phase = typeof phases[number];
export type CyclePhase = 'new-day' | Phase;
/** The check-in's four optional measures (05's page 22), in the tracker's order, rows 8 to 11: each a whole number
 *  from 0 to 10, or null when not set. Sprint 009's energy and six mood labels are gone. */
export const measures = ['energy','mood','stress','motivation'] as const;
export type Measure = typeof measures[number];
export const MEASURE_MIN = 0, MEASURE_MAX = 10;
/** The longest note Feel may send. A longer stored note, such as one migrated from Sprint 009, reads as stored. */
export const MAX_NOTE = 280;
export interface CheckIn { energy: number | null; mood: number | null; stress: number | null; motivation: number | null; note: string | null }
/** A reflection's longest text: one LifeBuckets cell (05's page 22, `MAX_CELL`). */
export const MAX_REFLECTION = 1000;
/** The LifeBuckets tab's cycle as the server reads it (UI model page 07). Unreadable times read as null. */
export interface Cycle {
  phase: CyclePhase; revision: number; changedAt: string | null; openedAt: string | null;
  lastClosedDay: string | null; closedAt: string | null; checkIn: CheckIn | null;
}
/** D5's outcome (UI model page 20): "Not today" turns the square white and records the outcome apart from its color,
 *  with the Day value before it, so a white Not today is never mistaken for a square never planned. */
export const NOT_TODAY = 'not today';
export type Outcome = typeof NOT_TODAY;
export interface ItemOutcome { outcome: Outcome; previous: CellColor | null }
/** `reflections` maps an Item ID to its reflection text for the open day (UI model page 07); `outcomes` maps it to its
 *  outcome (page 20). Both are empty with no day open. */
export interface TrackerData {
  openDay: string | null; cycle: Cycle; rows: TrackerRow[]; readAt: string; reflections: Record<string,string>;
  outcomes: Record<string,ItemOutcome>;
}
/** A row as the map shows it: the square belongs to the open day, so it is editable only while a day is open. An
 *  outcome exists only while the square is white; `previous` is the Day value before Not today. */
export interface MapRow {
  id: string; itemId: string; level: Level; name: string;
  status: CellColor; actionStatus: CellColor; actionAvailable: boolean; currentFocus: string;
  outcome: Outcome | null; previous: CellColor | null;
}
export interface Bucket extends MapRow { subBuckets: MapRow[] }
export interface MapGroup { category: MapRow; buckets: Bucket[] }
/** What the screens draw. `cycle` comes only from a tracker read, or offline from the trusted saved copy. */
export interface MapView { openDay: string | null; cycle: Cycle; groups: MapGroup[]; readAt: string }
/** One color choice: the cell's Item ID and column, the color the map showed, and the new color. */
export interface ColorEdit { itemId: string; field: ColorField; expected: Color; color: Color }

export function validDay(value: unknown): value is string {
  if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+'T12:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0,10)===value;
}
export function displayDay(value: string): string {
  if(!validDay(value))throw Error('Invalid business date');
  return new Intl.DateTimeFormat('en',{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z'));
}
/** The device's own calendar date, in its time zone: the date a new day opens with. */
export function localDay(now = new Date()): string {
  const pad=(n:number)=>String(n).padStart(2,'0');
  return now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
}
/** A calendar date moved by whole days, with no time zone involved. */
export function addDays(day: string, days: number): string {
  if(!validDay(day))throw Error('Invalid business date');
  const date=new Date(day+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+days);
  return date.toISOString().slice(0,10);
}
/** Whole days from one calendar date to a later one; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  if(!validDay(from)||!validDay(to))throw Error('Invalid business date');
  return Math.round((Date.parse(to+'T12:00:00Z')-Date.parse(from+'T12:00:00Z'))/86_400_000);
}
/** The color one tap asks for (GUI page 02): white → yellow → green → blue, and red → yellow. Blue is final and an
 *  unknown value can be changed only in the tracker, so both give null: the tap sends nothing. */
export function nextColor(color: CellColor): Color | null {
  return ({white:'yellow',yellow:'green',green:'blue',red:'yellow'} as Partial<Record<CellColor,Color>>)[color] ?? null;
}
/** The choice a row shows (UI model page 20): blue is done, white with an outcome is not today, red, yellow or green
 *  is still to do; a white square without an outcome, or an unknown one, shows none. */
export type Choice = 'done' | 'not-today' | 'still-to-do';
export function choiceOf(row: Pick<MapRow,'actionStatus'|'outcome'>): Choice | null {
  if(row.actionStatus==='blue')return 'done';
  if(row.actionStatus==='white')return row.outcome?'not-today':null;
  return row.actionStatus==='unknown'?null:'still-to-do';
}
/** The five counts Do and Close share, from the outcome and never from color (UI model page 20, S012-AC08): planned is
 *  every square that is not white plus every white square with an outcome; each planned item counts once. */
export interface DayCounts { planned: number; done: number; underControl: number; notToday: number; toResolve: number }
export function dayCounts(rows: readonly Pick<MapRow,'actionStatus'|'outcome'>[]): DayCounts {
  const n:DayCounts={planned:0,done:0,underControl:0,notToday:0,toResolve:0};
  for(const row of rows){
    const c=row.actionStatus;
    if(c==='white'){if(row.outcome){n.planned++;n.notToday++}continue}
    if(c==='unknown')continue;
    n.planned++;
    if(c==='blue')n.done++;else if(c==='green')n.underControl++;else n.toResolve++;
  }
  return n;
}
/** What Still to do today writes (page 20): the Day value before Not today when it was red or yellow, else yellow. */
export function stillToDoColor(previous: CellColor | null): Color {
  return previous==='red'||previous==='yellow'?previous:'yellow';
}
/** Which page opens (UI model page 06). The stored day and phase decide it; the device's date only says whether
 *  that day is today, earlier or later. Nothing here opens or closes a day. */
export type Opening =
  | { view: 'new-day'; day: string }
  | { view: 'day-closed'; closedDay: string; closedAt: string | null; tomorrow: string }
  | { view: 'resume'; day: string; phase: Phase }
  | { view: 'day-left-open'; day: string; phase: Phase; daysAgo: number; today: string }
  | { view: 'planned-ahead'; day: string; phase: Phase };
export function opening(view: { openDay: string | null; cycle: Cycle }, today = localDay()): Opening {
  const {openDay,cycle}=view;
  if(openDay===null){
    // Close day is final, so after closing today, or a day planned ahead, only the day after it is offered.
    const last=cycle.lastClosedDay;
    return last!==null && last>=today
      ? {view:'day-closed',closedDay:last,closedAt:cycle.closedAt,tomorrow:addDays(last,1)}
      : {view:'new-day',day:today};
  }
  const phase=cycle.phase as Phase;
  if(openDay===today)return {view:'resume',day:openDay,phase};
  if(openDay<today)return {view:'day-left-open',day:openDay,phase,daysAgo:daysBetween(openDay,today),today};
  return {view:'planned-ahead',day:openDay,phase};
}
/** The avatar's letter (page 27): the first letter or digit of the display name, else of the email before "@",
 *  in upper case; '' when neither has one. Only this letter is kept, never the name or the email. */
export function initialOf(displayName?: string | null, email?: string | null): string {
  const first=(value?: string | null)=>(value ?? '').normalize('NFC').trim().match(/[\p{L}\p{N}]/u)?.[0];
  const found=first(displayName) ?? first((email ?? '').split('@')[0]);
  return found ? Array.from(found.toUpperCase())[0] : '';
}
const levels: Level[] = ['category','bucket','sub-bucket'];
function cellColor(value: unknown): CellColor {
  if(value==='unknown' || colors.includes(value as Color))return value as CellColor;
  throw Error('Invalid color in the tracker answer');
}
function text(row: Record<string,unknown>, key: string, required=false): string {
  const value=row[key];
  if(typeof value!=='string' || (required && !value.trim()))throw Error('Invalid '+key+' in the tracker answer');
  return value;
}
const integer=(value: unknown, low: number, high=Infinity): value is number =>
  typeof value==='number' && Number.isInteger(value) && value>=low && value<=high;
const timeOrNull=(value: unknown): value is string | null =>
  value===null || (typeof value==='string' && Number.isFinite(Date.parse(value)));
function checkInShape(value: unknown, noteFits: (note: string) => boolean): value is CheckIn {
  if(!value || typeof value!=='object')return false;
  const answers=value as Record<string,unknown>;
  return Object.keys(answers).length===measures.length+1 &&
    measures.every(m=>answers[m]===null || integer(answers[m],MEASURE_MIN,MEASURE_MAX)) &&
    (answers.note===null || (typeof answers.note==='string' && noteFits(answers.note)));
}
/** What Feel's `next` may send (UI model page 07): the four measures, each 0 to 10 or null, and a note of up to 280
 *  characters or null. A longer note passes only when it equals the stored one, so a migrated note survives Back. */
export function validCheckIn(value: unknown, storedNote: string | null = null): value is CheckIn {
  return checkInShape(value,note=>note.length<=MAX_NOTE || note===storedNote);
}
function parseCycle(value: unknown, openDay: string | null): Cycle {
  if(!value || typeof value!=='object')throw Error('Invalid cycle');
  const cycle=value as Record<string,unknown>;
  const phase=cycle.phase as CyclePhase;
  if(phase!=='new-day' && !phases.includes(phase as Phase))throw Error('Invalid phase');
  if((openDay===null)!==(phase==='new-day'))throw Error('The phase does not match the open day');
  if(!integer(cycle.revision,0))throw Error('Invalid revision');
  if(![cycle.changedAt,cycle.openedAt,cycle.closedAt].every(timeOrNull))throw Error('Invalid cycle time');
  if(cycle.lastClosedDay!==null && !validDay(cycle.lastClosedDay))throw Error('Invalid last closed day');
  // The check-in belongs to the open day: none without one, and its answers checked when there is one.
  if(openDay===null ? cycle.checkIn!==null : !checkInShape(cycle.checkIn,()=>true))throw Error('Invalid check-in');
  const checkIn=cycle.checkIn as CheckIn | null;
  return {phase,revision:cycle.revision as number,changedAt:cycle.changedAt as string|null,openedAt:cycle.openedAt as string|null,
    lastClosedDay:cycle.lastClosedDay as string|null,closedAt:cycle.closedAt as string|null,
    checkIn:checkIn && {energy:checkIn.energy,mood:checkIn.mood,stress:checkIn.stress,motivation:checkIn.motivation,note:checkIn.note}};
}
/** The open day's reflections by Item ID. A missing field reads as none, and there are none with no day open. */
function parseReflections(value: unknown, openDay: string | null): Record<string,string> {
  if(value===undefined || value===null)return {};
  if(typeof value!=='object' || Array.isArray(value))throw Error('Invalid reflections');
  const entries=Object.entries(value as Record<string,unknown>);
  if(openDay===null && entries.length)throw Error('Reflections without an open day');
  if(entries.some(([itemId,text])=>!itemId.trim() || typeof text!=='string'))throw Error('Invalid reflection');
  return Object.fromEntries(entries) as Record<string,string>;
}
/** The open day's outcomes by Item ID. A missing field reads as none, and there are none with no day open. */
function parseOutcomes(value: unknown, openDay: string | null): Record<string,ItemOutcome> {
  if(value===undefined || value===null)return {};
  if(typeof value!=='object' || Array.isArray(value))throw Error('Invalid outcomes');
  const entries=Object.entries(value as Record<string,unknown>);
  if(openDay===null && entries.length)throw Error('Outcomes without an open day');
  return Object.fromEntries(entries.map(([itemId,raw])=>{
    const o=raw as Record<string,unknown>;
    if(!itemId.trim() || !o || typeof o!=='object' || o.outcome!==NOT_TODAY)throw Error('Invalid outcome');
    if(o.previous!==null && o.previous!==undefined && !(colors as readonly string[]).includes(o.previous as string)&&o.previous!=='unknown')
      throw Error('Invalid outcome');
    return [itemId,{outcome:NOT_TODAY,previous:(o.previous??null) as CellColor|null}];
  }));
}
/** Checks a server answer, or a saved copy of one, before anything is shown. */
export function parseTracker(value: unknown): TrackerData {
  if(!value || typeof value!=='object')throw Error('Invalid tracker answer');
  const data=value as Record<string,unknown>;
  if(data.openDay!==null && !validDay(data.openDay))throw Error('Invalid open day');
  const cycle=parseCycle(data.cycle,data.openDay as string|null);
  if(typeof data.readAt!=='string' || !Number.isFinite(Date.parse(data.readAt)))throw Error('Invalid read time');
  if(!Array.isArray(data.rows))throw Error('Invalid rows');
  const rows=data.rows.map((raw):TrackerRow=>{
    if(!raw || typeof raw!=='object')throw Error('Invalid row');
    const row=raw as Record<string,unknown>;
    if(!levels.includes(row.level as Level))throw Error('Invalid row level');
    return {itemId:text(row,'itemId',true),level:row.level as Level,category:text(row,'category',true),
      bucket:text(row,'bucket'),subBucket:text(row,'subBucket'),name:text(row,'name',true),
      status:cellColor(row.status),actionStatusDay:cellColor(row.actionStatusDay),currentFocus:text(row,'currentFocus')};
  });
  const openDay=data.openDay as string|null;
  return {openDay,cycle,rows,readAt:data.readAt,reflections:parseReflections(data.reflections,openDay),
    outcomes:parseOutcomes(data.outcomes,openDay)};
}
/** Categories, then buckets, then sub-buckets, each in sheet order; every square belongs to the open day. */
export function makeMapView(data: Omit<TrackerData,'reflections'|'outcomes'> & {outcomes?: Record<string,ItemOutcome>}): MapView {
  const open=data.openDay!==null,outcomes=data.outcomes??{};
  const row=(r:TrackerRow):MapRow=>{
    const kept=open&&r.actionStatusDay==='white'?outcomes[r.itemId]:undefined;
    return {id:r.itemId,itemId:r.itemId,level:r.level,name:r.name,status:r.status,actionStatus:r.actionStatusDay,
      actionAvailable:open,currentFocus:r.currentFocus,outcome:kept?.outcome??null,previous:kept?.previous??null};
  };
  if(new Set(data.rows.map(r=>r.itemId)).size!==data.rows.length)throw Error('Duplicate row codes');
  const groups=data.rows.filter(r=>r.level==='category').map(category=>({category:row(category),
    buckets:data.rows.filter(r=>r.level==='bucket'&&r.category===category.category).map(bucket=>({...row(bucket),
      subBuckets:data.rows.filter(r=>r.level==='sub-bucket'&&r.category===bucket.category&&r.bucket===bucket.bucket).map(row)}))}));
  const placed=groups.reduce((n,g)=>n+1+g.buckets.reduce((m,b)=>m+1+b.subBuckets.length,0),0);
  if(placed!==data.rows.length)throw Error('A tracker row has no parent');
  return {openDay:data.openDay,cycle:data.cycle,groups,readAt:data.readAt};
}

// ---- Legacy Firestore view --------------------------------------------------------------------------------
// The map no longer reads Firestore. These types and makeView remain only because local-colors.ts, which this
// sprint leaves unchanged, and its test still import them. Remove them together with local-colors.ts.
export type Status = Color | 'unknown' | null;
export interface Row {
  id: string; itemId: string; category: string; bucket: string; subBucket: string; subSubBucket: string;
  name: string; kind: 'category' | 'lucket'; sortOrder: number;
  status: Status; actionStatus: Status; actionDay: string | null; actionAvailable: boolean;
  description: string;
}
export interface Group { category: Row; children: Row[] }
export interface View { openDay: string | null; groups: Group[]; fixture: boolean }
function legacyStatus(value: unknown): Status {
  if(value == null)return null;
  return colors.includes(value as Color) ? value as Status : 'unknown';
}
function legacyText(data: Record<string,unknown>, key: string, optional=false): string {
  const value=data[key];
  if(optional && value == null)return '';
  if(typeof value!=='string' || (!optional && !value.trim()))throw Error('Invalid '+key+' in a stored row');
  return value;
}
export function makeView(uid: string, profile: Record<string,unknown> | undefined,
  records: {id:string; data:Record<string,unknown>}[]): View {
  const day=profile?.openDay;
  if(day!=null && !validDay(day))throw Error('Stored business date is invalid.');
  const openDay=validDay(day)?day:null;
  const rows=records.map(({id,data}):Row=>{
    if(data.ownerId!==uid)throw Error('Owner mismatch');
    const category=legacyText(data,'category'),bucket=legacyText(data,'bucket',true);
    const subBucket=legacyText(data,'subBucket',true),subSubBucket=legacyText(data,'subSubBucket',true);
    if((subBucket && !bucket)||(subSubBucket && !subBucket))throw Error('Hierarchy is missing an intermediate level.');
    if(data.kind!=='category' && data.kind!=='lucket')throw Error('Invalid row kind');
    if(data.kind==='category' && (bucket||subBucket||subSubBucket))throw Error('Category contains a child path');
    if(data.kind==='lucket' && !bucket)throw Error('Lucket has no bucket path');
    if(typeof data.sortOrder!=='number'||!Number.isFinite(data.sortOrder))throw Error('Invalid order');
    if(data.actionDay!=null && !validDay(data.actionDay))throw Error('Invalid action date');
    const actionDay=validDay(data.actionDay)?data.actionDay:null;
    return {id,itemId:legacyText(data,'itemId'),name:legacyText(data,'name'),category,bucket,subBucket,subSubBucket,
      kind:data.kind,sortOrder:data.sortOrder,status:legacyStatus(data.status),
      actionStatus:actionDay===openDay&&openDay!==null?legacyStatus(data.actionStatusDay):null,
      actionDay,actionAvailable:openDay!==null&&actionDay===openDay,description:legacyText(data,'description',true)};
  }).sort((a,b)=>a.sortOrder-b.sortOrder || a.itemId.localeCompare(b.itemId));
  if(new Set(rows.map(r=>r.itemId)).size!==rows.length)throw Error('Duplicate row codes');
  const categories=rows.filter(r=>r.kind==='category');
  if(new Set(categories.map(r=>r.category)).size!==categories.length)throw Error('Duplicate category paths');
  const groups=categories.map(category=>({category,children:rows.filter(r=>r.kind==='lucket'&&r.category===category.category)}));
  if(groups.reduce((n,g)=>n+g.children.length,0)!==rows.filter(r=>r.kind==='lucket').length)throw Error('Lucket has no category');
  return {openDay,groups,fixture:profile?.fixture===true};
}
