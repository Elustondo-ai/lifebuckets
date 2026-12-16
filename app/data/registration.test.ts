import {describe,it,expect} from 'vitest';
import {parseRegistration,parseMarkers,readRegistration,register,recordLocal,RegistrationError,REG_HEADER,type Answer,type ApiCall} from './registration';

function server(reply:(path:string,body:unknown)=>Answer){
 const calls:{path:string;body:unknown}[]=[];
 const call:ApiCall=async(path,body)=>{calls.push({path,body});return reply(path,body)};
 return {call,calls};
}
const ok=(body:Record<string,unknown>):Answer=>({ok:true,status:200,body});
const no=(status:number,code:string,error='Refused.'):Answer=>({ok:false,status,body:{code,error}});
const LOCAL={state:'local',regId:'reg-a',driveAllowed:false,formerLink:false};
const MARKERS={started:'2026-12-10',snapshotDay:'2026-12-11',snapshots:3};

describe('registration (UI model page 14)',()=>{
 it('reads the four states, a regId exactly when registered, under the header T2 names',()=>{
  expect(REG_HEADER).toBe('X-LifeBuckets-Registration');
  expect(parseRegistration(LOCAL)).toEqual({...LOCAL,local:null});
  // SPRINT-013's flow and the address to share with; an answer without them keeps the old Connect.
  expect(parseRegistration({...LOCAL,flow:'four_steps',integrationAddress:'a@b.test'})).toMatchObject({flow:'four_steps',integrationAddress:'a@b.test'});
  expect(parseRegistration({...LOCAL,flow:'other',integrationAddress:'a@b.test'})).toEqual({...LOCAL,local:null});
  // GET /api/registration and POST /api/register carry the markers as `local` (ec4500f), each null until posted.
  expect(parseRegistration({...LOCAL,local:MARKERS}).local).toEqual({startedAt:'2026-12-10',snapshotDay:'2026-12-11',snapshotCount:3});
  expect(parseRegistration({...LOCAL,local:{started:null,snapshotDay:null,snapshots:null}}).local).toEqual({startedAt:null,snapshotDay:null,snapshotCount:null});
  expect(parseRegistration({state:'none',regId:null,formerLink:true})).toEqual({state:'none',regId:null,driveAllowed:false,formerLink:true,local:null});
  for(const bad of [{state:'later',regId:'r'},{state:'none',regId:'r'},{state:'linked',regId:null},null])
   expect(()=>parseRegistration(bad)).toThrow(RegistrationError);
 });
 it('reads the registration first, and says when the server cannot be reached',async()=>{
  const s=server(()=>ok(LOCAL));
  expect((await readRegistration(s.call)).regId).toBe('reg-a');expect(s.calls).toEqual([{path:'/api/registration',body:undefined}]);
  await expect(readRegistration(server(()=> 'offline').call)).rejects.toMatchObject({code:'offline'});
  await expect(readRegistration(server(()=>no(409,'membership_changed')).call)).rejects.toMatchObject({code:'membership_changed'});
 });
 it('registers with the tap’s request key, and continues as Log in for a member (409 already_registered)',async()=>{
  const fresh=server(()=>ok(LOCAL));
  expect(await register(fresh.call,'key-1')).toEqual({registration:parseRegistration(LOCAL),already:false});
  expect(fresh.calls).toEqual([{path:'/api/register',body:{requestKey:'key-1'}}]);
  const member=server(()=>({ok:false,status:409,body:{code:'already_registered',error:'You already have an account.',state:'linked',regId:'reg-a'}}));
  expect(await register(member.call,'key-2')).toMatchObject({already:true,registration:{state:'linked'}});
  await expect(register(server(()=>'offline').call,'key-3')).rejects.toMatchObject({code:'offline'});
 });
 it('reports and reads the local markers best effort, never failing the page',async()=>{
  const s=server(()=>ok(MARKERS));
  expect(await recordLocal(s.call,{snapshotDay:'2026-12-12',snapshots:3})).toEqual({startedAt:'2026-12-10',snapshotDay:'2026-12-11',snapshotCount:3});
  expect(await recordLocal(s.call,{})).toEqual({startedAt:'2026-12-10',snapshotDay:'2026-12-11',snapshotCount:3});
  expect(s.calls).toEqual([{path:'/api/registration/local',body:{snapshotDay:'2026-12-12',snapshots:3}},{path:'/api/registration/local',body:{}}]);
  expect(parseMarkers({})).toEqual({startedAt:null,snapshotDay:null,snapshotCount:null});
  expect(parseMarkers({localStarted:'2026-12-10',lastSnapshotDay:'2026-12-11'})).toEqual({startedAt:null,snapshotDay:null,snapshotCount:null});
  expect(await recordLocal(server(()=>'offline').call,{started:'2026-12-12'})).toBe(null);
  expect(await recordLocal(async()=>{throw Error('down')},{started:'2026-12-12'})).toBe(null);
 });
});
