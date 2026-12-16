import {describe,it,expect,vi} from 'vitest';
import {checkFolderLink,keepLink,takeLink,connectConsent,relayConsentOutcome,outcomeIn,listFolders,setupFolder,disconnectDrive,uploadSnapshots,DriveError,MAX_SETUP_BYTES,UPLOAD_SPACING_MS,RATE_WAIT_MS} from './drive';
import {LocalStore,memoryBackend} from './local-store';
import type {TrackerData} from './model';
import type {Answer,ApiCall} from './registration';

function server(reply:(path:string,body:any)=>Answer){
 const calls:{path:string;body:any}[]=[];
 const call:ApiCall=async(path,body)=>{calls.push({path,body});return reply(path,body)};
 return {call,calls};
}
const ok=(body:Record<string,unknown>):Answer=>({ok:true,status:200,body});
const no=(status:number,code:string,extra:Record<string,unknown>={}):Answer=>({ok:false,status,body:{code,error:'Refused.',...extra}});
const tracker=(openDay:string|null):TrackerData=>({openDay,readAt:'2026-12-12T09:00:00Z',reflections:{},outcomes:{},
 cycle:{phase:openDay?'do':'new-day',revision:1,changedAt:null,openedAt:null,lastClosedDay:null,closedAt:null,
  checkIn:openDay?{energy:null,mood:null,stress:null,motivation:null,note:null}:null},
 rows:[{itemId:'A',level:'category',category:'A-Life',bucket:'',subBucket:'',name:'A-Life',status:'white',actionStatusDay:'white',currentFocus:''}]});
/** A pop-up host: `send` delivers a message as the page loaded in the pop-up would; `land` puts the pop-up back here. */
function host(){
 let listener:((e:MessageEvent)=>void)|undefined;
 const popup={closed:false,close(){this.closed=true},location:undefined as undefined|{origin:string;search:string}};
 return {popup,opened:[] as string[],
  open(url:string){this.opened.push(url);return popup},
  addEventListener(_:string,fn:(e:MessageEvent)=>void){listener=fn},removeEventListener(){listener=undefined},
  location:{origin:'https://app.example'},
  send:(data:unknown,origin='https://app.example')=>listener?.({data,origin} as MessageEvent)};
}

describe('Connect Google Drive’s consent (UI model page 16, T3)',()=>{
 it('opens the server’s Google URL in a pop-up and takes the outcome the page there relays, only from this origin',async()=>{
  const s=server(()=>ok({url:'https://accounts.google.com/o/oauth2/v2/auth?x=1'})),h=host();
  const outcome=connectConsent(s.call,'connect',h,5);
  await vi.waitFor(()=>expect(h.opened).toHaveLength(1));
  h.send({lifebuckets:'drive',outcome:'connected'},'https://evil.example');
  h.send({lifebuckets:'drive',outcome:'account_mismatch'});
  expect(await outcome).toBe('account_mismatch');expect(h.popup.closed).toBe(true);
  expect(s.calls).toEqual([{path:'/api/drive/connect',body:{purpose:'connect'}}]);
 });
 it('also reads /?drive= from the pop-up once it is back on this origin, and counts a closed pop-up as a cancel',async()=>{
  const h=host(),landing=connectConsent(server(()=>ok({url:'https://accounts.google.com/x'})).call,'folder',h,5);
  await vi.waitFor(()=>expect(h.opened).toHaveLength(1));
  h.popup.location={origin:'https://app.example',search:'?drive=connected'};
  expect(await landing).toBe('connected');
  const c=host(),closing=connectConsent(server(()=>ok({url:'https://accounts.google.com/x'})).call,'reconnect',c,5);
  await vi.waitFor(()=>expect(c.opened).toHaveLength(1));c.popup.close();
  expect(await closing).toBe('closed');
 });
 it('refuses a blocked pop-up, a bad URL, not_invited and wrong_state',async()=>{
  await expect(connectConsent(server(()=>ok({url:'https://accounts.google.com/x'})).call,'connect',{...host(),open:()=>null},5)).rejects.toMatchObject({code:'popup_blocked'});
  await expect(connectConsent(server(()=>ok({url:'javascript:alert(1)'})).call,'connect',host(),5)).rejects.toMatchObject({code:'invalid_answer'});
  for(const [status,code] of [[403,'not_invited'],[409,'wrong_state']] as const)
   await expect(connectConsent(server(()=>no(status,code)).call,'connect',host(),5)).rejects.toMatchObject({code});
 });
 it('reads only known outcomes from an address, and relays one from a pop-up to its opener',()=>{
  expect([outcomeIn('?drive=connected'),outcomeIn('?drive=consent_needed&x=1'),outcomeIn('?drive=hacked'),outcomeIn('')]).toEqual(['connected','consent_needed',null,null]);
  const sent:unknown[]=[];let closed=false;
  const win={opener:{postMessage:(m:unknown,o:string)=>sent.push([m,o])},location:{search:'?drive=denied',origin:'https://app.example'},close:()=>{closed=true}};
  expect(relayConsentOutcome(win)).toBe(true);expect(sent).toEqual([[{lifebuckets:'drive',outcome:'denied'},'https://app.example']]);expect(closed).toBe(true);
  expect(relayConsentOutcome({...win,opener:null})).toBe(false);
  expect(relayConsentOutcome({...win,location:{search:'',origin:'https://app.example'}})).toBe(false);
 });
});

describe('the folder browser and setup (UI model pages 16 and 24, T3)',()=>{
 it('lists My Drive’s folders by parent, the top without one',async()=>{
  const s=server(()=>ok({parent:{id:'f1',name:'Life'},folders:[{id:'f2',name:'Daily'}]}));
  expect(await listFolders(s.call,'f1')).toEqual({parent:{id:'f1',name:'Life'},folders:[{id:'f2',name:'Daily'}]});
  await listFolders(s.call);
  expect(s.calls.map(c=>c.path)).toEqual(['/api/drive/folders?parent=f1','/api/drive/folders']);
 });
 it('sends the local tracker as Sheet rows, and answers choose with the trackers a root already holds',async()=>{
  const s=server((_,body)=>body.choice?ok({state:'linked',rootId:'f1',historyId:'h1',trackerId:body.choice==='new'?'t9':body.choice,created:body.choice==='new',trackerOutside:false}):
   no(409,'choose_tracker',{trackers:[{id:'t1',name:'My tracker'}]}));
  expect(await setupFolder(s.call,'f1',{tracker:tracker('2026-12-12')})).toEqual({kind:'choose',trackers:[{id:'t1',name:'My tracker'}]});
  expect(s.calls[0].body.tracker.daily[0][0]).toBe('Item ID');expect(s.calls[0].body.tracker.lifebuckets[0]).toEqual(['Open day','2026-12-12',null,null]);
  expect(await setupFolder(s.call,'f1',{choice:'t1',tracker:tracker('2026-12-12')})).toMatchObject({kind:'linked',linked:{trackerId:'t1',created:false}});
  expect(s.calls[1].body).toEqual({folderId:'f1',choice:'t1'});   // a found tracker is used as it is: no local work sent
  expect(await setupFolder(s.call,'f1',{choice:'new',tracker:tracker('2026-12-12')})).toMatchObject({kind:'linked',linked:{trackerId:'t9',created:true}});
  // The starter's other columns go with the tracker (09's answer 7).
  const base={daily:[['Item ID','x','x','x','x','x','Description'],['A1',null,null,null,null,null,'Kept']],lifebuckets:[]};
  await setupFolder(s.call,'f1',{choice:'new',tracker:tracker('2026-12-12'),base});
  expect(s.calls.at(-1)!.body.tracker.daily[0][6]).toBe('Description');
  expect(Object.keys(s.calls[2].body)).toEqual(['folderId','choice','tracker']);
 });
 it('sends only the folder for D3, keeps the body under 300 KB, and passes refusals on with their reason',async()=>{
  const s=server(()=>ok({state:'linked',rootId:'f1',historyId:'h1',trackerId:'t0',created:false,trackerOutside:true}));
  expect(await setupFolder(s.call,'f1')).toMatchObject({kind:'linked',linked:{trackerOutside:true}});expect(s.calls[0].body).toEqual({folderId:'f1'});
  const huge={...tracker('2026-12-12'),reflections:{A:'x'.repeat(MAX_SETUP_BYTES)}};
  await expect(setupFolder(s.call,'f1',{tracker:huge})).rejects.toBeInstanceOf(DriveError);
  for(const [status,code] of [[400,'folder_invalid'],[502,'verify_failed'],[403,'not_invited']] as const)
   await expect(setupFolder(server(()=>no(status,code)).call,'f1')).rejects.toMatchObject({code});
  await expect(setupFolder(server(()=>no(403,'grant_ended',{reason:'disconnected'})).call,'f1')).rejects.toMatchObject({code:'grant_ended',reason:'disconnected'});
 });
 it('disconnects, passing on revoke_failed',async()=>{
  expect(await disconnectDrive(server(()=>ok({disconnected:true,state:'linked'})).call)).toEqual({disconnected:true,state:'linked'});
  await expect(disconnectDrive(server(()=>no(502,'revoke_failed')).call)).rejects.toMatchObject({code:'revoke_failed'});
 });
});

describe('uploading earlier snapshots (D6, T3)',()=>{
 async function storeWith(n:number){
  const store=new LocalStore(memoryBackend());await store.seed(tracker(null),new Date(),{daily:[['Item ID','','','','','','Description']],lifebuckets:[]});
  for(let i=0;i<n;i++)await store.close({day:'2026-12-0'+(i+1),closedAt:'2026-12-0'+(i+1)+'T21:00:00Z',tracker:tracker('2026-12-0'+(i+1))},tracker(null),()=>'s'+i);
  return store;
 }
 const done=(body:any):Answer=>ok({snapshotId:body.snapshotId,fileId:'f-'+body.snapshotId,status:'done',created:true});
 it('sends one at a time as Sheet rows, at most 10 a minute, marks each only when done, and keeps it in the browser',async()=>{
  const store=await storeWith(3),waits:number[]=[];let clock=0;
  const s=server((_,body)=>done(body)),states:string[]=[];
  const result=await uploadSnapshots(s.call,store,p=>states.push(p.items.map(i=>i.state[0]).join('')),async ms=>{waits.push(ms);clock+=ms},()=>clock);
  expect(result).toMatchObject({done:3,total:3});expect(waits).toEqual([UPLOAD_SPACING_MS,UPLOAD_SPACING_MS]);
  expect(s.calls.map(c=>[c.body.snapshotId,c.body.day,c.body.tracker.daily[0][6]])).toEqual([['s0','2026-12-01','Description'],['s1','2026-12-02','Description'],['s2','2026-12-03','Description']]);
  expect(states.slice(0,4)).toEqual(['www','uww','cww','dww']);
  expect((await store.snapshots()).every(x=>x.uploaded&&x.tracker)).toBe(true);
 });
 it('waits 60 s after rate_limited and tries again; stops at another failure, and resumes with the rest',async()=>{
  const store=await storeWith(3),waits:number[]=[];let n=0;
  const limited=server((_,body)=>++n===1?no(429,'rate_limited'):done(body));
  expect(await uploadSnapshots(limited.call,store,()=>{},async ms=>{waits.push(ms)})).toMatchObject({done:3});
  expect(waits[0]).toBe(RATE_WAIT_MS);
  const fresh=await storeWith(3);let m=0;
  const flaky=server((_,body)=>++m===2?no(502,'google_unavailable'):done(body));
  const first=await uploadSnapshots(flaky.call,fresh,()=>{},async()=>{});
  expect([first.done,first.items.map(i=>i.state),first.error]).toEqual([1,['done','failed','waiting'],'Refused.']);
  const rest=server((_,body)=>done(body));
  expect(await uploadSnapshots(rest.call,fresh,()=>{},async()=>{})).toMatchObject({done:3,total:3});
  expect(rest.calls.map(c=>c.body.snapshotId)).toEqual(['s1','s2']);
  expect((await uploadSnapshots(server(()=>ok({status:'pending'})).call,await storeWith(1),()=>{},async()=>{})).items[0].state).toBe('failed');
 });
});

describe('a shared folder (SPRINT-013)',()=>{
 const link='https://drive.google.com/drive/folders/abcdefghijkl';
 it('checks the pasted link, then sends the link and never a folder ID to setup',async()=>{
  const s=server(path=>path==='/api/drive/folder'?ok({shared:true}):ok({state:'linked',rootId:'root',historyId:'h',trackerId:'t',created:true,trackerOutside:false}));
  await checkFolderLink(s.call,link);
  const answer=await setupFolder(s.call,{link},{tracker:tracker('2026-12-12')});
  expect(answer).toMatchObject({kind:'linked',linked:{rootId:'root',trackerId:'t'}});
  expect(s.calls.map(c=>[c.path,c.body.link??c.body.folderLink,c.body.folderId])).toEqual([['/api/drive/folder',link,undefined],['/api/drive/setup',link,undefined]]);
 });
 it('passes on what the server says is wrong with the share',async()=>{
  await expect(checkFolderLink(server(()=>no(409,'folder_unreachable')).call,link)).rejects.toMatchObject({code:'folder_unreachable'});
 });
 it('keeps the link across Google’s page for this tab, and reads it once',()=>{
  const kept=new Map<string,string>(),store={setItem:(k:string,v:string)=>void kept.set(k,v),getItem:(k:string)=>kept.get(k)??null,removeItem:(k:string)=>void kept.delete(k)};
  keepLink(link,store);expect(takeLink(store)).toBe(link);expect(takeLink(store)).toBe('');
 });
});
