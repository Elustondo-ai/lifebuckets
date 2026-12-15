/** SPRINT-013 phase 1: the hidden proof page's calls to `/api/proof/*` (09's brief; server/proof.py). Each call sends
 *  the Firebase ID token as `Authorization: Bearer`, as the other /api calls do. No Google token reaches the browser,
 *  and the server answers no file ID or email, so nothing here asks for or shows one. */

export type ProofKind='unavailable'|'not_allowed'|'sign_in'|'offline'|'refused';
export const PROOF_TEXT={
 unavailable:'The proof isn’t available here.',
 not_allowed:'This account can’t use the proof.',
 sign_in:'Sign in to use the proof.',
 offline:'LifeBuckets can’t reach the server. Check your connection and try again.',
} as const;
export class ProofError extends Error{
 constructor(message:string,readonly kind:ProofKind,readonly code:string,readonly status:number){super(message)}
}

export interface ProofDeps{
 /** The signed-in account's ID token, or null when no one is signed in. */
 token():Promise<string|null>;
 fetch(path:string,init:RequestInit):Promise<Response>;
}

export type ProofStep={id:string;label:string};
export interface ProofStatus{
 enabled:boolean;consented:boolean;second:boolean;root:string|null;items:string[];named:string[];
 steps:ProofStep[];evidence:string[];peaks:{accountSheetsPerMinute:number;accountCallsPerMinute:number};
}
export interface ProofRow{
 at:string;step:string;identity:string;api:string;item:string|null;status:number|null;reason:string|null;
 ownedByMe?:boolean;isAppAuthorized?:boolean;capabilities?:Record<string,boolean>;note?:unknown;
}
export interface RunResult{step:string;verdict?:string;rows:ProofRow[];extra:Record<string,unknown>}
export interface RunInput{link?:string;name?:string;target?:string}
export interface RunSwitches{withhold?:string;scanLimit?:number;aside?:boolean;cutAfterCreate?:boolean;mismatch?:boolean}
export interface RunBody{step:string;input:RunInput;switches:RunSwitches}

const object=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const names=(v:unknown)=>Array.isArray(v)?v.filter((s):s is string=>typeof s==='string'):[];
const count=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:0;

/** One call. 404 means the flag is off; 401, or no one signed in, asks to sign in; 403 `proof_not_allowed` refuses
 *  the account; any other `{code}` is a refusal shown with its code and status. */
async function call(deps:ProofDeps,path:string,body?:unknown):Promise<Record<string,any>>{
 const token=await deps.token();
 if(!token)throw new ProofError(PROOF_TEXT.sign_in,'sign_in','sign_in_required',401);
 let response:Response;
 try{
  response=await deps.fetch(path,{method:body===undefined?'GET':'POST',cache:'no-store',credentials:'same-origin',
   headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},
   body:body===undefined?undefined:JSON.stringify(body)});
 }catch{throw new ProofError(PROOF_TEXT.offline,'offline','offline',0)}
 if(response.status===404)throw new ProofError(PROOF_TEXT.unavailable,'unavailable','not_found',404);
 let value:unknown;
 try{value=await response.json()}catch{value=undefined}
 if(response.ok&&object(value))return value;
 const code=object(value)&&typeof value.code==='string'?value.code:'';
 if(response.status===401)throw new ProofError(PROOF_TEXT.sign_in,'sign_in',code||'sign_in_required',401);
 if(response.status===403&&code==='proof_not_allowed')throw new ProofError(PROOF_TEXT.not_allowed,'not_allowed',code,403);
 if(!code)throw new ProofError(PROOF_TEXT.offline,'offline','offline',response.status);
 throw new ProofError(`Refused: ${code} (${response.status}).`,'refused',code,response.status);
}

export function parseStatus(v:Record<string,any>):ProofStatus{
 const peaks=object(v.peaks)?v.peaks:{};
 return {enabled:v.enabled===true,consented:v.consented===true,second:v.second===true,
  root:typeof v.root==='string'?v.root:null,items:names(v.items),named:names(v.named),
  steps:Array.isArray(v.steps)?v.steps.filter(s=>object(s)&&typeof s.id==='string').map(s=>({id:s.id,label:typeof s.label==='string'?s.label:s.id})):[],
  evidence:names(v.evidence),
  peaks:{accountSheetsPerMinute:count(peaks.accountSheetsPerMinute),accountCallsPerMinute:count(peaks.accountCallsPerMinute)}};
}
export function parseRun(v:Record<string,any>):RunResult{
 const {step,verdict,rows,...extra}=v;
 return {step:typeof step==='string'?step:'',...(typeof verdict==='string'?{verdict}:{}),
  rows:Array.isArray(rows)?rows.filter(object) as ProofRow[]:[],extra};
}

/** `GET /api/proof/status`. */
export async function proofStatus(deps:ProofDeps):Promise<ProofStatus>{return parseStatus(await call(deps,'/api/proof/status'))}
/** `POST /api/proof/start {second?: true}`: Google's consent URL, for a full-page `location.assign`. */
export async function proofStart(deps:ProofDeps,second=false):Promise<string>{
 const answer=await call(deps,'/api/proof/start',second?{second:true}:{});
 if(typeof answer.url!=='string'||!/^(https:\/\/|\/)/.test(answer.url))throw new ProofError('Something went wrong. Try again.','refused','invalid_answer',200);
 return answer.url;
}
/** `POST /api/proof/disconnect {grant?: 2}`. */
export async function proofDisconnect(deps:ProofDeps,grant:1|2=1):Promise<Record<string,unknown>>{
 return call(deps,'/api/proof/disconnect',grant===2?{grant:2}:{});
}

/** What the page's forms hold; `runBody` keeps only what the step uses. */
export interface ProofForm{link?:string;name?:string;target?:string;withhold?:string;scanLimit?:string|number;aside?:boolean;cutAfterCreate?:boolean;mismatch?:boolean}
/** The run request: bind takes the link, withhold and scan limit; name the link and name; aside its switch, sent as
 *  true or false; C6 the target and cut-after-create; C4b and C4c `mismatch`, only when ticked (06's page 24, finding 4).
 *  Empty fields are left out, and the scan limit only when it is a whole number above 0. */
export function runBody(step:string,form:ProofForm={}):RunBody{
 const text=(v?:string)=>v?.trim()||undefined;
 const input:RunInput={},switches:RunSwitches={};
 const link=text(form.link),name=text(form.name),target=text(form.target),withhold=text(form.withhold);
 if((step==='bind'||step==='name')&&link)input.link=link;
 if(step==='name'&&name)input.name=name;
 if(step==='bind'){
  if(withhold)switches.withhold=withhold;
  const limit=typeof form.scanLimit==='string'&&!form.scanLimit.trim()?NaN:Number(form.scanLimit);
  if(Number.isInteger(limit)&&limit>0)switches.scanLimit=limit;
 }
 if(step==='aside')switches.aside=form.aside===true;
 if(step==='C6'){if(target)input.target=target;if(form.cutAfterCreate)switches.cutAfterCreate=true}
 if((step==='C4b'||step==='C4c')&&form.mismatch)switches.mismatch=true;
 return {step,input,switches};
}
/** `POST /api/proof/run`. */
export async function proofRun(deps:ProofDeps,step:string,form:ProofForm={}):Promise<RunResult>{
 return parseRun(await call(deps,'/api/proof/run',runBody(step,form)));
}

// ---- ?proof=<outcome>, where the static callback page sends the browser ---------------------------------------------

export const OUTCOME_TEXT:Record<string,string>={
 connected:'Connected. Google’s grant is kept on the server.',
 denied:'You declined on Google’s screen. Nothing was connected.',
 account_mismatch:'Google answered for a different account from the one signed in here. Connect again with this account.',
 scope_refused:'The grant included full Drive access, which the proof refuses. Nothing was kept.',
 scope_missing:'Google didn’t grant the Drive permission. Tick it on Google’s screen and connect again.',
 state_invalid:'That connection attempt expired or was already used. Connect again.',
 consent_needed:'Google needs your consent again. Connect again.',
 google_unavailable:'Google couldn’t be reached. Try again.',
};
export const outcomeText=(outcome:string)=>OUTCOME_TEXT[outcome]??`Connection outcome: ${outcome}.`;
interface Place {location:{pathname:string;search:string;hash:string};history:{state:unknown;replaceState(data:unknown,unused:string,url?:string):void}}
/** Reads `?proof=` once and removes it from the address, keeping any other parameter. Null when absent or malformed. */
export function takeOutcome(place:Place):string|null{
 const params=new URLSearchParams(place.location.search);
 if(!params.has('proof'))return null;
 const value=params.get('proof')??'';
 params.delete('proof');
 const rest=params.toString();
 place.history.replaceState(place.history.state,'',place.location.pathname+(rest?'?'+rest:'')+place.location.hash);
 return /^[a-z_]{1,40}$/.test(value)?value:null;
}

// ---- repeat every 30 s, for F3 and G1 -------------------------------------------------------------------------------

export const REPEAT_EVERY_MS=30_000,REPEAT_FOR_MS=10*60_000;
interface Timers {setInterval(fn:()=>void,ms:number):unknown;clearInterval(id:unknown):void}
/** Runs `run` now, then every 30 s, and stops by itself after 10 minutes (at most 21 runs) or when the returned
 *  function is called. A tick is skipped while the last run is still going. `stopped` is told once, either way. */
export function repeat(run:()=>Promise<unknown>,stopped:()=>void=()=>{},timers:Timers=globalThis as unknown as Timers,
 every=REPEAT_EVERY_MS,limit=REPEAT_FOR_MS):()=>void{
 let busy=false,done=false,ticks=0;
 const total=Math.floor(limit/every)+1;
 const once=()=>{
  if(done)return;
  ticks++;
  if(!busy){busy=true;void run().catch(()=>{}).finally(()=>{busy=false})}
  if(ticks>=total)stop();
 };
 const id=timers.setInterval(once,every);
 function stop(){if(done)return;done=true;timers.clearInterval(id);stopped()}
 once();
 return stop;
}
