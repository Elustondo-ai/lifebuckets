import {describe,it,expect} from 'vitest';
import {crc32,zip,xlsx,columnName,trackerWorkbook,downloadName,startClose,confirmClose,CloseError} from './account';
import type {TrackerData} from './model';
import type {Answer,ApiCall} from './registration';

/** Reads a stored ZIP back: every local header, checked against its CRC and the central directory. */
function unzip(bytes:Uint8Array){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),dec=new TextDecoder(),files=new Map<string,string>();
 let at=0;
 while(view.getUint32(at,true)===0x04034b50){
  const crc=view.getUint32(at+14,true),size=view.getUint32(at+18,true),nameLength=view.getUint16(at+26,true);
  expect(view.getUint16(at+8,true)).toBe(0);   // stored
  const name=dec.decode(bytes.subarray(at+30,at+30+nameLength)),data=bytes.subarray(at+30+nameLength,at+30+nameLength+size);
  expect(crc32(data)).toBe(crc);files.set(name,dec.decode(data));at+=30+nameLength+size;
 }
 let entries=0;while(view.getUint32(at,true)===0x02014b50){entries++;at+=46+view.getUint16(at+28,true)}
 expect(view.getUint32(at,true)).toBe(0x06054b50);expect(view.getUint16(at+10,true)).toBe(entries);expect(entries).toBe(files.size);
 return files;
}
const tracker=(openDay:string|null):TrackerData=>({openDay,readAt:'2026-12-12T09:00:00Z',
 reflections:openDay?{A1:'Wrote <a> page & more'}:{},outcomes:openDay?{A2:{outcome:'not today',previous:'red'}}:{},
 cycle:{phase:openDay?'close':'new-day',revision:4,changedAt:null,openedAt:null,lastClosedDay:'2026-12-11',closedAt:null,
  checkIn:openDay?{energy:6,mood:null,stress:2,motivation:null,note:'Slept well'}:null},
 rows:[{itemId:'A',level:'category',category:'A-Life',bucket:'',subBucket:'',name:'A-Life',status:'white',actionStatusDay:'white',currentFocus:''},
  {itemId:'A1',level:'bucket',category:'A-Life',bucket:'Mind',subBucket:'',name:'Mind',status:'red',actionStatusDay:'blue',currentFocus:'Read'},
  {itemId:'A2',level:'bucket',category:'A-Life',bucket:'Body',subBucket:'',name:'Body',status:'unknown',actionStatusDay:'white',currentFocus:''}]});

describe('the local download (05’s page 25)',()=>{
 it('computes CRC-32 and writes a stored ZIP any reader can walk',()=>{
  expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  const files=unzip(zip([{name:'a.txt',data:new TextEncoder().encode('hello')},{name:'dir/b.xml',data:new TextEncoder().encode('<x/>')}]));
  expect([...files]).toEqual([['a.txt','hello'],['dir/b.xml','<x/>']]);
 });
 it('names columns past Z, as AA and beyond',()=>{
  expect([0,25,26,27,51,52,701,702].map(columnName)).toEqual(['A','Z','AA','AB','AZ','BA','ZZ','AAA']);
 });
 it('builds an .xlsx of the tracker’s tabs and a History of every snapshot, numbers as numbers and text escaped',()=>{
  const sheets=trackerWorkbook(tracker('2026-12-12'),[{id:'s1',day:'2026-12-11',closedAt:'2026-12-11T21:00:00Z',tracker:tracker('2026-12-11')}]);
  expect(sheets.map(s=>s.name)).toEqual(['Daily','LifeBuckets','History']);
  expect(sheets[0].rows[2]).toEqual(['A1','A-Life','Mind','',-2,2,null,null,'Read',null,null,null,null]);
  expect(sheets[0].rows[3].slice(4,6)).toEqual([null,0]);
  const kept=trackerWorkbook(tracker('2026-12-12'),[],{daily:[['Item ID','','','','','','Description'],['A1','','','','','','Read slowly']],lifebuckets:[]});
  expect([kept[0].rows[0][6],kept[0].rows[2][6]]).toEqual(['Description','Read slowly']);
  expect(sheets[1].rows.slice(13)).toEqual([['A1','Wrote <a> page & more',null,null],['A2',null,'Not today',-2]]);
  const history=sheets[2].rows;
  expect(history[0].slice(0,3)).toEqual(['Day','Closed at','Item ID']);expect(history[0].at(-1)).toBe('Outcome');
  expect(history.slice(1).map(r=>r[2])).toEqual(['A','A1','A2','Check-in']);
  expect(history[2].at(-2)).toBe('Wrote <a> page & more');expect(history[3].at(-1)).toBe('Not today');
  expect(history[4].slice(15,20)).toEqual([6,null,2,null,'Slept well']);
  const files=unzip(xlsx(sheets));
  expect([...files.keys()]).toEqual(['[Content_Types].xml','_rels/.rels','xl/workbook.xml','xl/_rels/workbook.xml.rels','xl/styles.xml',
   'xl/worksheets/sheet1.xml','xl/worksheets/sheet2.xml','xl/worksheets/sheet3.xml']);
  expect(files.get('xl/workbook.xml')).toContain('<sheet name="History" sheetId="3" r:id="rId3"/>');
  const life=files.get('xl/worksheets/sheet2.xml')!;
  expect(life).toContain('<c r="B14" t="inlineStr"><is><t xml:space="preserve">Wrote &lt;a&gt; page &amp; more</t></is></c>');
  expect(life).toContain('<c r="D15"><v>-2</v></c>');
  expect(downloadName('2026-12-12')).toBe('LifeBuckets-2026-12-12.xlsx');
 });
});

describe('Close account’s server steps (UI model page 19)',()=>{
 const server=(reply:(path:string)=>Answer)=>{const calls:{path:string;body:unknown}[]=[];const call:ApiCall=async(path,body)=>{calls.push({path,body});return reply(path)};return {call,calls}};
 it('starts for a challenge, then confirms with it and the typed text',async()=>{
  const s=server(path=>path.endsWith('/start')?{ok:true,status:200,body:{challenge:'c-1',expiresIn:300}}:
   {ok:true,status:200,body:{closed:true,revoked:true,hadGrant:true,sharedTracker:true,state:'none'}});
  expect(await startClose(s.call)).toEqual({challenge:'c-1',expiresIn:300});
  expect(await confirmClose(s.call,'c-1','CLOSE')).toEqual({closed:true,revoked:true,hadGrant:true,sharedTracker:true});
  expect(s.calls).toEqual([{path:'/api/account/close/start',body:{}},{path:'/api/account/close/confirm',body:{challenge:'c-1',text:'CLOSE'}}]);
 });
 it('passes each refusal on with its code, so the screen can say which',async()=>{
  for(const [status,code] of [[403,'recent_sign_in_needed'],[400,'challenge_invalid'],[400,'confirmation_invalid'],[410,'challenge_expired'],[502,'revoke_failed']] as const){
   const s=server(()=>({ok:false,status,body:{code,error:'Refused.'}}));
   const error=await confirmClose(s.call,'c','CLOSE').catch(e=>e);
   expect(error).toBeInstanceOf(CloseError);expect(error.code).toBe(code);
  }
  await expect(startClose(server(()=>'offline').call)).rejects.toMatchObject({code:'offline'});
  // A 200 that doesn't say the account closed is not taken as closed.
  await expect(confirmClose(server(()=>({ok:true,status:200,body:{}})).call,'c','CLOSE')).rejects.toBeInstanceOf(CloseError);
 });
});
