import {describe,it,expect} from 'vitest';
import {ask,askBody,transcribe,AssistantError,MAX_AUDIO_BYTES,type AssistantDeps} from './assistant';

const none={energy:null,mood:null,stress:null,motivation:null,note:null};
function fake(reply:(path:string,body:any)=>{status:number;body:unknown}|'fail',online=true){
 const calls:{path:string;init:RequestInit;body:any}[]=[],order:string[]=[];
 const deps:AssistantDeps={
  token:async()=>{order.push('token');return 'test-token'},
  regId:()=>'reg-a',
  saveQueue:async()=>{order.push('queue');return 'saved'},
  online:()=>online,
  fetch:async(path,init)=>{
   const body=JSON.parse(String(init.body));order.push('fetch');calls.push({path,init,body});
   const answer=reply(path,body);
   if(answer==='fail')throw TypeError('Failed to fetch');
   return new Response(JSON.stringify(answer.body),{status:answer.status,headers:{'Content-Type':'application/json'}});
  }};
 return {deps,calls,order};
}
const failsWith=async(work:Promise<unknown>,message:string)=>{
 const error=await work.then(()=>undefined,(e:unknown)=>e);
 expect(error).toBeInstanceOf(AssistantError);expect((error as AssistantError).message).toBe(message);
};

describe('asking the assistant',()=>{
 it('sends the queue first, then the question with the screen, its step, the Item IDs shown and the check-in',async()=>{
  const f=fake(()=>({status:200,body:{answer:'A5, A6 and A7 are white.'}}));
  const reply=await ask({question:'  What is left?  ',screen:'feel',step:'check-in',itemIds:['A1','A1','A2'],
   checkIn:{...none,energy:6,note:'Slept badly'}},f.deps);
  expect(reply).toBe('A5, A6 and A7 are white.');
  expect(f.order).toEqual(['queue','token','fetch']);
  expect(f.calls[0].path).toBe('/api/chatkit/ask');
  // The membership's regId goes with every call, as client.ts sends it (09's T8 run: GS-26, R1 M3).
  expect((f.calls[0].init.headers as Record<string,string>)['X-LifeBuckets-Registration']).toBe('reg-a');
  expect(f.calls[0].body).toEqual({question:'What is left?',screen:'feel',step:'check-in',itemIds:['A1','A2'],
   checkIn:{...none,energy:6,note:'Slept badly'}});
  expect(f.calls[0].init).toMatchObject({method:'POST',cache:'no-store',credentials:'same-origin'});
  expect((f.calls[0].init.headers as Record<string,string>).Authorization).toBe('Bearer test-token');
 });
 it('names the one row whose focus or reflection the screen shows, and keeps it in the Item IDs (10’s R1, M3)',()=>{
  expect(askBody({question:'Why?',screen:'workspace',item:'A2',itemIds:['A21']})).toEqual({question:'Why?',screen:'workspace',step:null,itemIds:['A2','A21'],item:'A2'});
  expect(askBody({question:'Why?',screen:'thinking',item:'A21',itemIds:['A21']})).toEqual({question:'Why?',screen:'thinking',step:null,itemIds:['A21'],item:'A21'});
  expect(()=>askBody({question:'Why?',screen:'workspace',item:' ',itemIds:[]})).toThrow(AssistantError);
 });
 it('sends no check-in off Feel, and refuses what the server would refuse before sending anything',()=>{
  expect(askBody({question:'Why?',screen:'do',itemIds:['A1']})).toEqual({question:'Why?',screen:'do',step:null,itemIds:['A1']});
  for(const bad of [{question:'   ',screen:'do',itemIds:[]},{question:'x'.repeat(2001),screen:'do',itemIds:[]},
   {question:'Why?',screen:' ',itemIds:[]},{question:'Why?',screen:'Do',itemIds:[]},{question:'Why?',screen:'plan',step:'A to G',itemIds:[]},
   {question:'Why?',screen:'do',itemIds:['']},{question:'Why?',screen:'feel',itemIds:[],checkIn:{...none,mood:11}},
   {question:'Why?',screen:'do',itemIds:[],checkIn:none},
   {question:'Why?',screen:'plan',itemIds:Array.from({length:900},(_,i)=>'A-long-item-id-'+i)}])
   expect(()=>askBody(bad)).toThrow(AssistantError);
 });
 it('says the assistant needs a connection, Not sent on a failed request, and the server message on a refusal',async()=>{
  const question={question:'Why?',screen:'do',itemIds:['A1']};
  await failsWith(ask(question,fake(()=>({status:200,body:{answer:'x'}}),false).deps),'The assistant needs a connection.');
  await failsWith(ask(question,fake(()=>'fail').deps),'Not sent. Try again.');
  await failsWith(ask(question,fake(()=>({status:403,body:{error:'Assistant is available only to the personal owner.'}})).deps),
   'Assistant is available only to the personal owner.');
  await failsWith(ask(question,fake(()=>({status:502,body:{}})).deps),'Not sent. Try again.');
  await failsWith(ask(question,fake(()=>({status:200,body:{answer:'  '}})).deps),'No reply received. Please try again.');
 });
});

describe('dictation',()=>{
 it('posts the recording as input.transcribe and answers only the text',async()=>{
  const f=fake(()=>({status:200,body:{text:'Spoken priorities.'}}));
  const text=await transcribe(new Blob([new Uint8Array([1,2,3,250])],{type:'audio/webm;codecs=opus'}),f.deps);
  expect(text).toBe('Spoken priorities.');
  expect(f.order).toEqual(['token','fetch']);
  expect(f.calls[0].path).toBe('/api/chatkit');
  expect(f.calls[0].body).toEqual({type:'input.transcribe',params:{audio_base64:'AQID+g==',mime_type:'audio/webm;codecs=opus'}});
 });
 it('refuses an unsupported or too large recording before sending, and says when dictation is unavailable',async()=>{
  const f=fake(()=>({status:200,body:{text:'x'}}));
  await failsWith(transcribe(new Blob(['x'],{type:'audio/wav'}),f.deps),'Use a supported recording up to 1 MB.');
  await failsWith(transcribe(new Blob([new Uint8Array(MAX_AUDIO_BYTES+1)],{type:'audio/ogg'}),f.deps),'Use a supported recording up to 1 MB.');
  expect(f.calls).toHaveLength(0);
  const clip=new Blob(['x'],{type:'audio/mp4'});
  await failsWith(transcribe(clip,fake(()=>'fail').deps),"Dictation isn't available right now. Type instead.");
  await failsWith(transcribe(clip,fake(()=>({status:200,body:{text:''}})).deps),"Dictation isn't available right now. Type instead.");
  await failsWith(transcribe(clip,fake(()=>({status:503,body:{error:'Dictation is unavailable. Please type instead.'}})).deps),
   'Dictation is unavailable. Please type instead.');
 });
});

// Codex's review of 5e8789d, finding E: neither call goes on while the queue reports changes not saved, since the server
// would read a tracker that differs from the screen. Written to fail first.
describe('a question waits for a confirmed save (Codex, finding E)',()=>{
 it('stops, sending nothing, when the queue times out, fails, pauses or is offline',async()=>{
  for(const result of ['timeout','failed','paused','offline']){
   const f=fake(()=>({status:200,body:{answer:'An answer.'}}));
   f.deps.saveQueue=async()=>{f.order.push('queue');return result};
   const error=await ask({question:'What is red?',screen:'do',itemIds:['A1']},f.deps).then(()=>undefined,(e:unknown)=>e);
   expect(error,result).toBeInstanceOf(AssistantError);
   expect((error as Error).message,result).toMatch(/haven’t reached your tracker yet/);
   expect(f.calls,result).toEqual([]);
  }
 });
});
