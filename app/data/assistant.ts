import {validCheckIn,type CheckIn} from './model';
import {REG_HEADER} from './registration';
import {commandSteps,NOT_UNDERSTOOD,type CommandAnswer} from './commands';
import type {Color} from './model';

/** The assistant's two calls in the data layer (GUI pages 12 and 25): the read-only question of the round microphone,
 *  `POST /api/chatkit/ask` (05's page 23), and dictation, the existing `input.transcribe` request of `POST /api/chatkit`
 *  (08's page 08), which the field microphones and the round one share. Neither keeps anything. */

export const MAX_QUESTION=2000,MAX_ASK_BYTES=8*1024,MAX_AUDIO_BYTES=1_000_000;
/** The command route's limit, sized on the seed's tree with every row open (SPRINT-015, C2); the ask keeps 8 KB. */
export const MAX_COMMAND_BYTES=24*1024,MAX_CONTROLS=200;
export const AUDIO_TYPES=['audio/webm','audio/ogg','audio/mp4'];
/** Asking first sends the queue, so the tracker holds what the screen shows; it waits at most this long. */
export const SAVE_FIRST_MS=10_000;
const NOT_SENT='Not sent. Try again.';
const NO_CONNECTION='The assistant needs a connection.';
const NO_REPLY='No reply received. Please try again.';
const NO_DICTATION="Dictation isn't available right now. Type instead.";
const BAD_RECORDING='Use a supported recording up to 1 MB.';
const NOT_SAVED_YET='Your latest changes haven’t reached your tracker yet, so the assistant can’t read this screen. Try again once Sync says Saved.';
/** Sends the queue first and waits for a confirmed save (Codex's review, finding E): the server reads the tracker, so a
 *  queue that times out, fails, pauses or is offline would let it read something other than the screen. */
async function savedFirst(d:AssistantDeps){
 let result:unknown;
 try{result=await d.saveQueue()}catch{result='failed'}
 if(result==='timeout'||result==='failed'||result==='paused'||result==='offline')throw new AssistantError(NOT_SAVED_YET);
}

/** What the page sends with a question: the screen's name and step, the Item IDs it shows, and on Feel only the
 *  check-in not yet sent. The server reads those rows from the tracker itself. Names are lowercase, such as `feel`,
 *  `do`, `workspace` or `thinking`. `item` names the one row whose page or step shows its Current Focus or reflection:
 *  the workspace's own bucket, or a thinking step's; the server sends those for that row only (10's R1, M3). */
export interface AskRequest {question:string;screen:string;step?:string|null;itemIds:string[];item?:string;checkIn?:CheckIn;storedNote?:string|null}
/** The server's rule for a screen or step name (T6's `SCREEN_NAME`). */
const SCREEN_NAME=/^[a-z][a-z0-9-]{0,39}$/;
/** A question or a recording that was not answered: `message` is what the sheet or the field shows. */
export class AssistantError extends Error{constructor(message:string,readonly status?:number){super(message)}}
export interface AssistantDeps {
 token():Promise<string>;
 /** The membership's regId, sent as REG_HEADER: the server refuses a call without it (409 `membership_changed`). */
 regId():string|null;
 saveQueue():Promise<unknown>;
 fetch(input:string,init:RequestInit):Promise<Response>;
 online():boolean;
}
async function resolve(deps:Partial<AssistantDeps>):Promise<AssistantDeps>{
 if(deps.token&&deps.regId&&deps.saveQueue&&deps.fetch&&deps.online)return deps as AssistantDeps;
 const client=await import('./client');
 return {token:client.getChatToken,regId:client.regId,saveQueue:()=>client.saveNow(SAVE_FIRST_MS),
  fetch:(input,init)=>fetch(input,init),online:()=>navigator.onLine,...deps};
}
/** The body of `POST /api/chatkit/ask`, checked before anything is sent; throws AssistantError when it cannot go.
 *  `step` is always present, null when the screen has none; `checkIn` only on `feel`. */
export function askBody(request:AskRequest,limit=MAX_ASK_BYTES):Record<string,unknown>{
 const question=request.question.trim();
 if(!question||question.length>MAX_QUESTION)throw new AssistantError('Ask in 1 to '+MAX_QUESTION+' characters.');
 const step=request.step??null;
 if(!SCREEN_NAME.test(request.screen)||(step!==null&&!SCREEN_NAME.test(step)))throw new AssistantError(NOT_SENT);
 if(request.itemIds.some(id=>typeof id!=='string'||!id.trim()))throw new AssistantError(NOT_SENT);
 if(request.item!==undefined&&(typeof request.item!=='string'||!request.item.trim()))throw new AssistantError(NOT_SENT);
 if(request.checkIn!==undefined&&(request.screen!=='feel'||!validCheckIn(request.checkIn,request.storedNote??null)))
  throw new AssistantError(NOT_SENT);
 const ids=[...new Set(request.item?[request.item,...request.itemIds]:request.itemIds)];
 const body:Record<string,unknown>={question,screen:request.screen,step,itemIds:ids,...(request.item?{item:request.item}:{}),
  ...(request.checkIn?{checkIn:request.checkIn}:{})};
 if(new TextEncoder().encode(JSON.stringify(body)).length>limit)throw new AssistantError('This screen is too large to ask about.');
 return body;
}
async function post(deps:AssistantDeps,path:string,body:unknown,fallback:string):Promise<Record<string,unknown>>{
 let response:Response;
 try{
  const token=await deps.token(),reg=deps.regId();
  response=await deps.fetch(path,{method:'POST',cache:'no-store',credentials:'same-origin',
   headers:{Authorization:'Bearer '+token,...(reg?{[REG_HEADER]:reg}:{}),'Content-Type':'application/json'},body:JSON.stringify(body)});
 }catch(error){
  // The session check of getChatToken has its own message; a failed request has the screen's.
  throw new AssistantError(error instanceof Error&&/sign in/i.test(error.message)?error.message:fallback);
 }
 let value:unknown;
 try{value=await response.json()}catch{value=undefined}
 const answer=value&&typeof value==='object'?value as Record<string,unknown>:{};
 if(!response.ok)throw new AssistantError(typeof answer.error==='string'?answer.error:fallback,response.status);
 return answer;
}
/** Asks the read-only question (S010-AC31). Sends the queue first, then the question with what the screen shows, and
 *  answers the reply text. Nothing is kept; the answer carries no action. */
export async function ask(request:AskRequest,deps:Partial<AssistantDeps>={}):Promise<string>{
 const body=askBody(request),d=await resolve(deps);
 if(!d.online())throw new AssistantError(NO_CONNECTION);
 await savedFirst(d);
 const answer=(await post(d,'/api/chatkit/ask',body,NOT_SENT)).answer;
 if(typeof answer!=='string'||!answer.trim())throw new AssistantError(NO_REPLY);
 return answer;
}
/** One control the screen shows and lets you use, as the command route takes it (C2): its stable name, and a value
 *  only for a measure (0 to 10, or null for Not set) or a mark (its color). */
export interface ListedControl {name:string;enabled:true;value?:number|null|Color}
/** The command route's body: a question's, plus the controls, with every row a control names among the Item IDs, so
 *  the server reads it: a mark, a name, a row's children, reflection or today. Throws AssistantError when it cannot go. */
export function commandBody(request:AskRequest,controls:ListedControl[]):Record<string,unknown>{
 if(!controls.length||controls.length>MAX_CONTROLS||new Set(controls.map(c=>c.name)).size!==controls.length)throw new AssistantError(NOT_SENT);
 const rows=controls.map(c=>/^(square|circle|name|children|reflection|today):(.+)$/s.exec(c.name)?.[2]).filter((id):id is string=>!!id);
 const body={...askBody({...request,itemIds:[...new Set([...request.itemIds,...rows])]},Infinity),controls};
 if(new TextEncoder().encode(JSON.stringify(body)).length>MAX_COMMAND_BYTES)throw new AssistantError('This screen is too large for a command.');
 return body;
}
/** A voice command (SPRINT-014, widened by SPRINT-015): a question's body and checks, with the screen's controls, sent
 *  to `POST /api/chatkit/command`. The answer is the server's checked steps and a short answer; steps that fail the
 *  shape check become "not understood", with no step (page 55, C8). The page checks them again against what is
 *  shown and runs them; nothing here changes the screen. */
export async function command(request:AskRequest,controls:ListedControl[],deps:Partial<AssistantDeps>={}):Promise<CommandAnswer>{
 const body=commandBody(request,controls),d=await resolve(deps);
 if(!d.online())throw new AssistantError(NO_CONNECTION);
 await savedFirst(d);
 const value=await post(d,'/api/chatkit/command',body,NOT_SENT);
 const steps=commandSteps(value.steps),answer=typeof value.answer==='string'?value.answer.trim():'';
 if(steps===null)return {steps:[],answer:NOT_UNDERSTOOD,refused:true};
 if(!steps.length&&!answer)throw new AssistantError(NO_REPLY);
 return {steps,answer,...(!steps.length&&value.refused===true?{refused:true}:{})};
}
async function base64(audio:Blob):Promise<string>{
 const bytes=new Uint8Array(await audio.arrayBuffer());
 let binary='';
 for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
 return btoa(binary);
}
/** Turns a recording into text for one field, or for the round microphone's words (GUI page 25). The text is only
 *  returned: the field shows it, editable, and nothing is sent anywhere else. */
export async function transcribe(audio:Blob,deps:Partial<AssistantDeps>={}):Promise<string>{
 const mime=audio.type;
 if(!AUDIO_TYPES.includes(mime.split(';',1)[0].toLowerCase())||!audio.size||audio.size>MAX_AUDIO_BYTES)
  throw new AssistantError(BAD_RECORDING);
 const d=await resolve(deps);
 if(!d.online())throw new AssistantError(NO_DICTATION);
 const answer=await post(d,'/api/chatkit',{type:'input.transcribe',params:{audio_base64:await base64(audio),mime_type:mime}},NO_DICTATION);
 if(typeof answer.text!=='string'||!answer.text.trim())throw new AssistantError(NO_DICTATION);
 return answer.text;
}
