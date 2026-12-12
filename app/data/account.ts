import type {CellColor,TrackerData} from './model';
import {DAILY_HEADER,trackerToSheets,type Snapshot,type SheetRows} from './local-store';
import type {Answer,ApiCall} from './registration';

/** Closing an account (UI model page 19, 05's page 25): the local-only member's download, built in the browser with no
 *  library and no server call, and the two server steps, start and confirm. The browser's copy is deleted only after
 *  the server confirms the membership ended, and by the caller, which holds the store. */

// ---- A stored ZIP and a minimal SpreadsheetML workbook ---------------------------------------------------------------

const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
export function crc32(data:Uint8Array):number{
 let c=0xffffffff;for(let i=0;i<data.length;i++)c=CRC_TABLE[(c^data[i])&0xff]^(c>>>8);
 return (c^0xffffffff)>>>0;
}
/** A ZIP of the given files, stored without compression, with UTF-8 names: what an `.xlsx` needs, and no library. */
export function zip(files:{name:string;data:Uint8Array}[]):Uint8Array{
 const enc=new TextEncoder(),parts:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0;
 const DOS_TIME=0,DOS_DATE=(2026-1980)<<9|1<<5|1;   // a fixed date, so the same tracker gives the same bytes
 for(const f of files){
  const name=enc.encode(f.name),crc=crc32(f.data),head=new DataView(new ArrayBuffer(30));
  head.setUint32(0,0x04034b50,true);head.setUint16(4,20,true);head.setUint16(6,0x0800,true);head.setUint16(8,0,true);
  head.setUint16(10,DOS_TIME,true);head.setUint16(12,DOS_DATE,true);head.setUint32(14,crc,true);
  head.setUint32(18,f.data.length,true);head.setUint32(22,f.data.length,true);head.setUint16(26,name.length,true);head.setUint16(28,0,true);
  parts.push(new Uint8Array(head.buffer),name,f.data);
  const dir=new DataView(new ArrayBuffer(46));
  dir.setUint32(0,0x02014b50,true);dir.setUint16(4,20,true);dir.setUint16(6,20,true);dir.setUint16(8,0x0800,true);dir.setUint16(10,0,true);
  dir.setUint16(12,DOS_TIME,true);dir.setUint16(14,DOS_DATE,true);dir.setUint32(16,crc,true);dir.setUint32(20,f.data.length,true);
  dir.setUint32(24,f.data.length,true);dir.setUint16(28,name.length,true);dir.setUint32(42,offset,true);
  central.push(new Uint8Array(dir.buffer),name);
  offset+=30+name.length+f.data.length;
 }
 const size=central.reduce((n,p)=>n+p.length,0),end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);
 end.setUint32(12,size,true);end.setUint32(16,offset,true);
 const all=[...parts,...central,new Uint8Array(end.buffer)],out=new Uint8Array(all.reduce((n,p)=>n+p.length,0));
 let at=0;for(const p of all){out.set(p,at);at+=p.length}
 return out;
}
export type Cell=string|number|null;
export interface Sheet {name:string;rows:Cell[][]}
const xml=(text:string)=>text.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export function columnName(index:number):string{let n=index+1,s='';while(n>0){const r=(n-1)%26;s=String.fromCharCode(65+r)+s;n=Math.floor((n-1)/26)}return s}
const sheetName=(name:string)=>name.replace(/[[\]:*?/\\]/g,' ').slice(0,31)||'Sheet';
function sheetXml(rows:Cell[][]):string{
 const body=rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,c)=>{
  if(v===null||v==='')return '';
  const ref=columnName(c)+(r+1);
  return typeof v==='number'?'<c r="'+ref+'"><v>'+v+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';
 }).join('')+'</row>').join('');
 return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+body+'</sheetData></worksheet>';
}
/** An `.xlsx` file with these sheets: inline strings, numbers as numbers, one minimal style. */
export function xlsx(sheets:Sheet[]):Uint8Array{
 const enc=new TextEncoder(),ns='http://schemas.openxmlformats.org';
 const files=[
  {name:'[Content_Types].xml',text:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="'+ns+'/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+
   sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'},
  {name:'_rels/.rels',text:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="'+ns+'/package/2006/relationships"><Relationship Id="rId1" Type="'+ns+'/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
  {name:'xl/workbook.xml',text:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="'+ns+'/spreadsheetml/2006/main" xmlns:r="'+ns+'/officeDocument/2006/relationships"><sheets>'+
   sheets.map((s,i)=>'<sheet name="'+xml(sheetName(s.name))+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'},
  {name:'xl/_rels/workbook.xml.rels',text:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="'+ns+'/package/2006/relationships">'+
   sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+ns+'/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+
   '<Relationship Id="rId'+(sheets.length+1)+'" Type="'+ns+'/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
  {name:'xl/styles.xml',text:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="'+ns+'/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs></styleSheet>'},
  ...sheets.map((s,i)=>({name:'xl/worksheets/sheet'+(i+1)+'.xml',text:sheetXml(s.rows)})),
 ];
 return zip(files.map(f=>({name:f.name,data:enc.encode(f.text)})));
}

// ---- The tracker as a workbook ----------------------------------------------------------------------------------------

const NUMBER:Partial<Record<CellColor,number>>={blue:2,green:1,white:0,yellow:-1,red:-2};
const dailyRow=(r:TrackerData['rows'][number]):Cell[]=>[r.itemId,r.category,r.bucket,r.subBucket,NUMBER[r.status]??null,NUMBER[r.actionStatusDay]??null,null,null,r.currentFocus,null,null,null,null];
/** The local-only member's download (05's page 25): the tracker's Daily and LifeBuckets tabs, and a History tab with
 *  every snapshot: per day, one row per Daily row with its reflection as Note and its outcome, then the check-in row. */
export function trackerWorkbook(tracker:TrackerData,snapshots:readonly Snapshot[],base?:SheetRows|null):Sheet[]{
 const history:Cell[][]=[['Day','Closed at',...DAILY_HEADER as Cell[],'Energy','Mood','Stress','Motivation','Note','Outcome']];
 for(const s of snapshots){
  const t=s.tracker;
  for(const r of t.rows)history.push([s.day,s.closedAt,...dailyRow(r),null,null,null,null,t.reflections[r.itemId]??null,t.outcomes[r.itemId]?'Not today':null]);
  const k=t.cycle.checkIn;
  if(k)history.push([s.day,s.closedAt,'Check-in',...Array<Cell>(12).fill(null),k.energy,k.mood,k.stress,k.motivation,k.note,null]);
 }
 const sheets=trackerToSheets(tracker,base);
 return [{name:'Daily',rows:sheets.daily as Cell[][]},{name:'LifeBuckets',rows:sheets.lifebuckets as Cell[][]},{name:'History',rows:history}];
}
/** The download's file name, such as "LifeBuckets-2026-12-12.xlsx". */
export const downloadName=(today:string)=>'LifeBuckets-'+today+'.xlsx';

// ---- Close account's two server steps ---------------------------------------------------------------------------------

export class CloseError extends Error{constructor(message:string,readonly code:string){super(message)}}
const fail=(answer:Answer)=>answer==='offline'?new CloseError('LifeBuckets cannot reach the server. Check your connection and try again.','offline'):
 new CloseError(typeof answer.body.error==='string'?answer.body.error:'Your account was not closed. Try again.',String(answer.body.code??'error'));
/** Start: a one-use challenge, valid `expiresIn` seconds (300), after a sign-in in the last 5 minutes (else
 *  `recent_sign_in_needed`). The body is an empty JSON object. */
export async function startClose(call:ApiCall):Promise<{challenge:string;expiresIn:number}>{
 const answer=await call('/api/account/close/start',{});
 if(answer==='offline'||!answer.ok||typeof answer.body.challenge!=='string')throw fail(answer);
 return {challenge:answer.body.challenge,expiresIn:typeof answer.body.expiresIn==='number'?answer.body.expiresIn:300};
}
/** Confirm with the challenge and the typed text: the server revokes the grant, then ends the membership. The answer
 *  says whether there was a grant and it was revoked, and whether the tracker is still shared with the service account.
 *  Codes: `challenge_invalid`, `confirmation_invalid` (the text), `challenge_expired` (start again) and `revoke_failed`
 *  (nothing deleted; try again with the same challenge). */
export interface Closed {closed:boolean;revoked:boolean;hadGrant:boolean;sharedTracker:boolean}
export async function confirmClose(call:ApiCall,challenge:string,text:string):Promise<Closed>{
 const answer=await call('/api/account/close/confirm',{challenge,text});
 if(answer==='offline'||!answer.ok||answer.body.closed!==true)throw answer!=='offline'&&answer.ok?new CloseError('Your account was not closed. Try again.','error'):fail(answer);
 return {closed:true,revoked:answer.body.revoked===true,hadGrant:answer.body.hadGrant===true,sharedTracker:answer.body.sharedTracker===true};
}
