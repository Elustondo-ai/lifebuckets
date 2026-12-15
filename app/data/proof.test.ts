import {describe,it,expect,vi} from 'vitest';
import {proofStatus,proofStart,proofRun,proofDisconnect,runBody,takeOutcome,outcomeText,repeat,ProofError,PROOF_TEXT,
 REPEAT_EVERY_MS,REPEAT_FOR_MS,type ProofDeps} from './proof';

/** A faked fetch: each call is kept with its init; `reply` gives the status and JSON body (or text). */
function server(reply:(path:string,body:any)=>{status:number;body?:unknown;text?:string},token:string|null='id-token-1'){
 const calls:{path:string;init:RequestInit;body:any}[]=[];
 const deps:ProofDeps={
  token:async()=>token,
  fetch:async(path,init)=>{
   const body=typeof init.body==='string'?JSON.parse(init.body):undefined;
   calls.push({path,init,body});
   const r=reply(path,body);
   return new Response(r.text??JSON.stringify(r.body??{}),{status:r.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
  },
 };
 return {deps,calls};
}
const STATUS={enabled:true,consented:true,second:false,root:'LB013-root',items:['Existing Doc','Nested'],named:['Private Doc'],
 steps:[{id:'bind',label:'Register a folder by its link (F4, F6)'},{id:'A',label:'Discovery'}],
 evidence:['folder','capabilities','owner','member','scan'],peaks:{accountSheetsPerMinute:3,accountCallsPerMinute:12}};
const refusal=async(work:Promise<unknown>)=>{try{await work}catch(e){return e as ProofError}throw Error('expected a refusal')};

describe('status and refusals',()=>{
 it('reads the status with the ID token as Bearer, by GET, never cached',async()=>{
  const {deps,calls}=server(()=>({status:200,body:STATUS}));
  expect(await proofStatus(deps)).toEqual(STATUS);
  expect(calls[0].path).toBe('/api/proof/status');
  expect(calls[0].init).toMatchObject({method:'GET',cache:'no-store',credentials:'same-origin',headers:{Authorization:'Bearer id-token-1'}});
  expect(calls[0].init.body).toBeUndefined();
 });
 it('fills a thin status safely',async()=>{
  const {deps}=server(()=>({status:200,body:{enabled:true,steps:[{id:'A'},{label:'no id'}],items:['x',3]}}));
  expect(await proofStatus(deps)).toMatchObject({consented:false,second:false,root:null,items:['x'],named:[],
   steps:[{id:'A',label:'A'}],evidence:[],peaks:{accountSheetsPerMinute:0,accountCallsPerMinute:0}});
 });
 it('404: the flag is off, whatever the body',async()=>{
  for(const r of [{status:404,body:{detail:'Not Found'}},{status:404,text:'Not found'}]){
   const e=await refusal(proofStatus(server(()=>r).deps));
   expect(e).toBeInstanceOf(ProofError);
   expect([e.kind,e.message]).toEqual(['unavailable','The proof isn’t available here.']);
  }
 });
 it('403 proof_not_allowed refuses this account',async()=>{
  const e=await refusal(proofStatus(server(()=>({status:403,body:{code:'proof_not_allowed'}})).deps));
  expect([e.kind,e.message,e.status]).toEqual(['not_allowed','This account can’t use the proof.',403]);
 });
 it('401, or no one signed in, asks to sign in; nothing is sent without a token',async()=>{
  const e=await refusal(proofStatus(server(()=>({status:401,body:{code:'sign_in_required'}})).deps));
  expect([e.kind,e.message]).toEqual(['sign_in',PROOF_TEXT.sign_in]);
  const none=server(()=>({status:200,body:STATUS}),null);
  expect((await refusal(proofStatus(none.deps))).kind).toBe('sign_in');
  expect(none.calls).toHaveLength(0);
 });
 it('other refusals keep their code and status; a broken fetch or a codeless answer is offline',async()=>{
  for(const [status,code] of [[400,'invalid_request'],[409,'item_unknown'],[413,'too_large'],[403,'other']] as const){
   const e=await refusal(proofRun(server(()=>({status,body:{code}})).deps,'A'));
   expect([e.kind,e.code,e.status,e.message]).toEqual(['refused',code,status,`Refused: ${code} (${status}).`]);
  }
  const broken:ProofDeps={token:async()=>'t',fetch:async()=>{throw TypeError('network')}};
  expect((await refusal(proofStatus(broken))).kind).toBe('offline');
  expect((await refusal(proofStatus(server(()=>({status:503,body:{error:'down'}})).deps))).kind).toBe('offline');
 });
});

describe('start, run and disconnect',()=>{
 it('start: {} or {second:true}, and only a safe URL',async()=>{
  const {deps,calls}=server(()=>({status:200,body:{url:'https://accounts.google.com/o/oauth2/v2/auth?x=1'}}));
  expect(await proofStart(deps)).toMatch(/^https:\/\//);
  await proofStart(deps,true);
  expect(calls.map(c=>[c.path,c.init.method,c.body])).toEqual([['/api/proof/start','POST',{}],['/api/proof/start','POST',{second:true}]]);
  expect(calls[0].init.headers).toMatchObject({'Content-Type':'application/json'});
  expect((await refusal(proofStart(server(()=>({status:200,body:{url:'javascript:alert(1)'}})).deps))).code).toBe('invalid_answer');
 });
 it('run: the request shape, and the answer split into verdict, rows and extra fields',async()=>{
  const row={at:'2026-12-14T10:00:00Z',step:'A',identity:'account',api:'get',item:'Existing Doc',status:200,reason:null,ownedByMe:false};
  const {deps,calls}=server(()=>({status:200,body:{step:'A',verdict:'pass',rows:[row,'junk'],missing:[],ownerEmailVisible:false}}));
  expect(await proofRun(deps,'A')).toEqual({step:'A',verdict:'pass',rows:[row],extra:{missing:[],ownerEmailVisible:false}});
  expect(calls[0]).toMatchObject({path:'/api/proof/run',body:{step:'A',input:{},switches:{}}});
  await proofRun(deps,'bind',{link:' https://drive.google.com/drive/folders/abc ',withhold:'owner',scanLimit:'5',name:'ignored'});
  expect(calls[1].body).toEqual({step:'bind',input:{link:'https://drive.google.com/drive/folders/abc'},switches:{withhold:'owner',scanLimit:5}});
 });
 it('disconnect: the first grant by default, the second with grant 2',async()=>{
  const {deps,calls}=server(()=>({status:200,body:{revoked:'revoked'}}));
  expect(await proofDisconnect(deps)).toEqual({revoked:'revoked'});
  await proofDisconnect(deps,2);
  expect(calls.map(c=>c.body)).toEqual([{},{grant:2}]);
 });
});

describe('runBody keeps only what the step uses',()=>{
 const form={link:'L',name:'Private Doc',target:'Nested',withhold:'scan',scanLimit:3,aside:true,cutAfterCreate:true};
 it('per step',()=>{
  expect(runBody('bind',form)).toEqual({step:'bind',input:{link:'L'},switches:{withhold:'scan',scanLimit:3}});
  expect(runBody('name',form)).toEqual({step:'name',input:{link:'L',name:'Private Doc'},switches:{}});
  expect(runBody('aside',form)).toEqual({step:'aside',input:{},switches:{aside:true}});
  expect(runBody('aside',{})).toEqual({step:'aside',input:{},switches:{aside:false}});
  expect(runBody('C6',form)).toEqual({step:'C6',input:{target:'Nested'},switches:{cutAfterCreate:true}});
  expect(runBody('C6',{target:'  '})).toEqual({step:'C6',input:{},switches:{}});
  expect(runBody('F3',form)).toEqual({step:'F3',input:{},switches:{}});
 });
 it('mismatch: sent for C4b and C4c when ticked, never for other steps or when unticked',()=>{
  for(const step of ['C4b','C4c']){
   expect(runBody(step,{mismatch:true})).toEqual({step,input:{},switches:{mismatch:true}});
   expect(runBody(step,{mismatch:false}).switches).toEqual({});
   expect(runBody(step,{}).switches).toEqual({});
  }
  for(const step of ['C6','C1','A','bind','aside'])expect(runBody(step,{mismatch:true}).switches).not.toHaveProperty('mismatch');
 });
 it('drops empty fields and a scan limit that is not a whole number above 0',()=>{
  for(const scanLimit of ['', ' ', '0', '-2', '2.5', 'ten', 0])
   expect(runBody('bind',{link:'',withhold:'',scanLimit}).switches).toEqual({});
  expect(runBody('bind',{scanLimit:' 12 '}).switches).toEqual({scanLimit:12});
 });
});

describe('?proof= outcome',()=>{
 const place=(search:string,hash='')=>{
  const replaced:string[]=[];
  return {replaced,location:{pathname:'/proof',search,hash},history:{state:{k:1},replaceState:(_:unknown,__:string,url?:string)=>{replaced.push(url??'')}}};
 };
 it('reads it once and clears it, keeping other parameters and the hash',()=>{
  const p=place('?proof=connected&x=1','#top');
  expect(takeOutcome(p)).toBe('connected');
  expect(p.replaced).toEqual(['/proof?x=1#top']);
  const q=place('?proof=denied');
  expect(takeOutcome(q)).toBe('denied');
  expect(q.replaced).toEqual(['/proof']);
 });
 it('nothing to do without it; a malformed value is cleared and ignored',()=>{
  const p=place('?x=1');
  expect(takeOutcome(p)).toBeNull();
  expect(p.replaced).toEqual([]);
  const bad=place('?proof=%3Cscript%3E');
  expect(takeOutcome(bad)).toBeNull();
  expect(bad.replaced).toEqual(['/proof']);
 });
 it('words each outcome, and an unknown one plainly',()=>{
  for(const o of ['connected','denied','account_mismatch','scope_refused','scope_missing','state_invalid','consent_needed','google_unavailable'])
   expect(outcomeText(o)).not.toMatch(/^Connection outcome/);
  expect(outcomeText('revoke_failed')).toBe('Connection outcome: revoke_failed.');
 });
});

describe('repeat every 30 s for 10 minutes',()=>{
 it('runs now, then every 30 s, and stops by itself after 10 minutes',async()=>{
  vi.useFakeTimers();
  try{
   const run=vi.fn(async()=>{}),stopped=vi.fn();
   repeat(run,stopped);
   expect(run).toHaveBeenCalledTimes(1);
   await vi.advanceTimersByTimeAsync(REPEAT_EVERY_MS);
   expect(run).toHaveBeenCalledTimes(2);
   await vi.advanceTimersByTimeAsync(REPEAT_FOR_MS);
   expect(run).toHaveBeenCalledTimes(21);
   expect(stopped).toHaveBeenCalledTimes(1);
   expect(vi.getTimerCount()).toBe(0);
  }finally{vi.useRealTimers()}
 });
 it('stops when asked, and skips a tick while the last run is still going',async()=>{
  vi.useFakeTimers();
  try{
   let finish:()=>void=()=>{};
   const run=vi.fn(()=>new Promise<void>(r=>{finish=r})),stopped=vi.fn();
   const stop=repeat(run,stopped);
   await vi.advanceTimersByTimeAsync(REPEAT_EVERY_MS);
   expect(run).toHaveBeenCalledTimes(1);
   finish();
   await vi.advanceTimersByTimeAsync(REPEAT_EVERY_MS);
   expect(run).toHaveBeenCalledTimes(2);
   stop();stop();
   expect(stopped).toHaveBeenCalledTimes(1);
   await vi.advanceTimersByTimeAsync(REPEAT_FOR_MS);
   expect(run).toHaveBeenCalledTimes(2);
  }finally{vi.useRealTimers()}
 });
});
