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
export interface TrackerData { openDay: string | null; rows: TrackerRow[]; readAt: string }
/** A row as the map shows it: the square belongs to the open day, so it is editable only while a day is open. */
export interface MapRow {
  id: string; itemId: string; level: Level; name: string;
  status: CellColor; actionStatus: CellColor; actionAvailable: boolean; currentFocus: string;
}
export interface Bucket extends MapRow { subBuckets: MapRow[] }
export interface MapGroup { category: MapRow; buckets: Bucket[] }
export interface MapView { openDay: string | null; groups: MapGroup[]; readAt: string }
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
/** Checks a server answer, or a saved copy of one, before anything is shown. */
export function parseTracker(value: unknown): TrackerData {
  if(!value || typeof value!=='object')throw Error('Invalid tracker answer');
  const data=value as Record<string,unknown>;
  if(data.openDay!==null && !validDay(data.openDay))throw Error('Invalid open day');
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
  return {openDay:data.openDay as string|null,rows,readAt:data.readAt};
}
/** Categories, then buckets, then sub-buckets, each in sheet order; every square belongs to the open day. */
export function makeMapView(data: TrackerData): MapView {
  const open=data.openDay!==null;
  const row=(r:TrackerRow):MapRow=>({id:r.itemId,itemId:r.itemId,level:r.level,name:r.name,status:r.status,
    actionStatus:r.actionStatusDay,actionAvailable:open,currentFocus:r.currentFocus});
  if(new Set(data.rows.map(r=>r.itemId)).size!==data.rows.length)throw Error('Duplicate row codes');
  const groups=data.rows.filter(r=>r.level==='category').map(category=>({category:row(category),
    buckets:data.rows.filter(r=>r.level==='bucket'&&r.category===category.category).map(bucket=>({...row(bucket),
      subBuckets:data.rows.filter(r=>r.level==='sub-bucket'&&r.category===bucket.category&&r.bucket===bucket.bucket).map(row)}))}));
  const placed=groups.reduce((n,g)=>n+1+g.buckets.reduce((m,b)=>m+1+b.subBuckets.length,0),0);
  if(placed!==data.rows.length)throw Error('A tracker row has no parent');
  return {openDay:data.openDay,groups,readAt:data.readAt};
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
