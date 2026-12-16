import type {LocalMarkers} from './local-store';

/** A LifeBuckets account is a registration, apart from the Google sign-in (UI model page 14, 05's page 25). A sign-in
 *  alone writes nothing: the page reads the registration, and only Register creates one. Every later request carries
 *  the regId the page holds; an answer that the membership is gone or changed signs the page out. */
export type RegistrationState='none'|'local'|'linked'|'linked_no_folder';
export interface Registration {
 state:RegistrationState;regId:string|null;
 /** Connect Google Drive is open to this account (the allowlist; "Anyone locally" registers). */
 driveAllowed:boolean;
 /** A linked user who was not migrated, until they register: their Sheet is untouched and no longer opened. */
 formerLink:boolean;
 /** What the membership remembers about the local store, with no content (`local`, ec4500f); null for a non-member. */
 local:LocalMarkers|null;
 /** SPRINT-013's Connect: the user shares a folder with `integrationAddress` and pastes its link. Absent: the old one. */
 flow?:'four_steps';integrationAddress?:string;
}
/** One call to the server: the client adds the ID token and the regId header. 'offline' is a network failure. */
export type Answer={ok:boolean;status:number;body:Record<string,any>}|'offline';
export type ApiCall=(path:string,body?:unknown)=>Promise<Answer>;
/** The header that carries the page's regId on every request after Register (T2, `54814b4`). */
export const REG_HEADER='X-LifeBuckets-Registration';
/** Answers that end the page's registration: the page signs out, so an old tab never writes into a new one. */
export const SIGN_OUT_CODES=['not_registered','membership_changed'] as const;
export class RegistrationError extends Error{constructor(message:string,readonly code:string){super(message)}}
const UNREACHABLE='LifeBuckets cannot reach the server. Check your connection and try again.';
const STATES:RegistrationState[]=['none','local','linked','linked_no_folder'];

/** The membership's local markers, as GET /api/registration, POST /api/register and POST /api/registration/local
 *  answer them (ec4500f): `{started, snapshotDay, snapshots}`, two YYYY-MM-DD days and a whole number, each null until
 *  posted. */
export function parseMarkers(value:unknown):LocalMarkers|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Record<string,unknown>;
 const text=(x:unknown)=>typeof x==='string'&&x?x:null;
 return {startedAt:text(v.started),snapshotDay:text(v.snapshotDay),
  snapshotCount:typeof v.snapshots==='number'&&Number.isInteger(v.snapshots)&&v.snapshots>=0?v.snapshots:null};
}
/** Checks a registration answer: a known state, a regId exactly when registered. */
export function parseRegistration(value:unknown):Registration{
 const v=(value&&typeof value==='object'?value:{}) as Record<string,unknown>;
 if(!STATES.includes(v.state as RegistrationState))throw new RegistrationError('Something went wrong. Reload and try again.','invalid_answer');
 const state=v.state as RegistrationState,regId=typeof v.regId==='string'&&v.regId?v.regId:null;
 if((state==='none')!==(regId===null))throw new RegistrationError('Something went wrong. Reload and try again.','invalid_answer');
 return {state,regId,driveAllowed:v.driveAllowed===true,formerLink:v.formerLink===true,local:parseMarkers(v.local),
  ...(v.flow==='four_steps'?{flow:v.flow,...(typeof v.integrationAddress==='string'&&v.integrationAddress?{integrationAddress:v.integrationAddress}:{})}:{})};
}
function failure(answer:Answer):RegistrationError{
 if(answer==='offline')return new RegistrationError(UNREACHABLE,'offline');
 return new RegistrationError(typeof answer.body.error==='string'?answer.body.error:'Something went wrong. Try again.',String(answer.body.code??'error'));
}
/** `GET /api/registration`, read after every sign-in and before anything else. */
export async function readRegistration(call:ApiCall):Promise<Registration>{
 const answer=await call('/api/registration');
 if(answer==='offline'||!answer.ok)throw failure(answer);
 return parseRegistration(answer.body);
}
/** Register with a request key made once per tap, so a repeat returns the same regId. A member gets 409
 *  `already_registered` with the state, and the page continues as Log in (`already: true`). */
export async function register(call:ApiCall,requestKey:string):Promise<{registration:Registration;already:boolean}>{
 const answer=await call('/api/register',{requestKey});
 if(answer!=='offline'&&answer.ok)return {registration:parseRegistration(answer.body),already:false};
 if(answer!=='offline'&&answer.status===409&&answer.body.code==='already_registered')
  return {registration:parseRegistration(answer.body),already:true};
 throw failure(answer);
}
/** What the page tells the membership about its local store, with no content: `started` on the first local write,
 *  and after each local close the snapshot day and count. `{}` only reads the markers. */
export interface LocalReport {started?:string;snapshotDay?:string;snapshots?:number}
/** `POST /api/registration/local`, best effort: it answers the membership's markers, which the page compares with its
 *  IndexedDB, or null when the call failed; the next close or load sends it again. */
export async function recordLocal(call:ApiCall,report:LocalReport):Promise<LocalMarkers|null>{
 try{const answer=await call('/api/registration/local',report);return answer!=='offline'&&answer.ok?parseMarkers(answer.body):null}catch{return null}
}
/** A request key for one tap of Register. */
export const requestKey=()=>crypto.randomUUID();
