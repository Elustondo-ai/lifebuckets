import {test,expect,chromium,type Page,type Browser} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,setFailure,setDriveFailure,driveReport,HEADER,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// The browser DC scenarios of the UI model's page 08, for GUI v2.1. The browser runs in UTC with its clock fixed at noon
// of the real UTC date, because the test server has no clock hook and `open` accepts only 1 day before to 2 days after it.
const SHEET='sim-owner-tracker-sheet',BASE_URL='http://127.0.0.1:4173',BLOCK='LifeBuckets!A1:B13';
const VIEW={timezoneId:'UTC',viewport:{width:375,height:812}};
test.use(VIEW);
const dayOf=(date:Date)=>date.toISOString().slice(0,10);
const TODAY=dayOf(new Date());
const plus=(day:string,days:number)=>{const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+days);return dayOf(date)};
const at=(day:string,hour=12)=>new Date(day+'T'+String(hour).padStart(2,'0')+':00:00Z');
const long=(day:string)=>new Intl.DateTimeFormat('en',{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'}).format(at(day));
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Mood','Stress',
 'Motivation','Note','Reflections'];
type Cells={day?:string;phase?:string;revision?:number;lastClosed?:string;energy?:number;mood?:number;stress?:number;
 motivation?:number;note?:string;reflections?:[string,string][]};
/** A LifeBuckets tab in v2.1's layout (UI model page 03): thirteen labelled rows, then reflection rows from row 14. */
function cycleTab(v:Cells={}){
 const cells=[v.day,v.phase,v.revision??0,undefined,undefined,v.lastClosed,undefined,v.energy,v.mood,v.stress,v.motivation,v.note,undefined];
 return [...LABELS.map((label,i)=>cells[i]===undefined?[label]:[label,cells[i]]),...(v.reflections??[]).map(r=>[...r])];
}
const row=(item:string,category:string,bucket='',sub='',status:number|string|null=null,day:number|null=null,focus='')=>
 [item,category,bucket,sub,status,day,'','',focus,'','','',''];
/** GUI page 14's F-BASE, with Day cells set by Item ID. Its sheet rows: A 2, A1 3, A2 4, A21 5, B 6, B1 7, B2 8. */
function base(days:Record<string,number>={}){
 return [[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2),row('A2','A-Life','Body','',-1),row('A21','A-Life','Body','Fasting',1),
  row('B','B-Things'),row('B1','B-Things','Mastercard','',0),row('B2','B-Things','EmployInsurance','',-2,null,'Fill the report')]
  .map(r=>String(r[0]) in days?[...r.slice(0,5),days[String(r[0])],...r.slice(6)]:r);
}
const tracker=async()=>(await report()).sheets[SHEET].tabs;
const b=async(n:number)=>((await tracker()).LifeBuckets[n-1]??[])[1]??null;
const writes=async()=>(await report()).writes as any[];
/** SPRINT-012: the owner took the folder step, so Close day makes one verified copy in History instead of History rows. */
const copies=async()=>Object.entries((await driveReport()).files as Record<string,any>).map(([id,f])=>({id,...f})).filter(f=>f.appProperties?.role==='copy'&&!f.name.startsWith('(not verified)'));
const screen=(page:Page)=>page.locator('.cycle-screen');
const button=(page:Page,name:string|RegExp)=>page.getByRole('button',typeof name==='string'?{name,exact:true}:{name});
const loaded=(page:Page)=>expect(page.getByText(/^Tracker loaded /)).toBeVisible();
async function shows(page:Page,name:string){await expect(screen(page)).toHaveAttribute('data-screen',name)}
async function signIn(page:Page,{trusted=true,when=at(TODAY)}:{trusted?:boolean;when?:Date}={}){
 await page.clock.setFixedTime(when);
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 if(trusted)await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
}
async function device(browser:Browser,options:{trusted?:boolean}={}){
 const context=await browser.newContext(VIEW),page=await context.newPage();
 await signIn(page,options);
 return {context,page};
}
/** From any step of Plan, the end of detailed thinking, where Start Do sends `next` (GUI page 21). */
async function toDo(page:Page){
 await page.goto('/?step=thinking');await loaded(page);await shows(page,'thinking');
 await button(page,'Start Do').click();await shows(page,'do');
}
async function closeDay(page:Page,day:string){
 const close=button(page,'Close day, '+long(day));
 await expect(close).not.toHaveAttribute('aria-disabled','true');
 await close.click();
}
test.beforeEach(async()=>{
 await resetTracker();await resetLinks();
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({lastClosed:plus(TODAY,-1)})});
});

test('DC-01: a whole day writes only the LifeBuckets block, then Close day saves it to History in one request',async({page},info)=>{
 await signIn(page);await shows(page,'new-day');
 await button(page,'Open today, '+long(TODAY)).click();await shows(page,'awareness');
 await button(page,'Continue to Feel').click();await shows(page,'check-in');
 await button(page,'Start planning').click();await shows(page,'overview');
 await toDo(page);
 await button(page,'Go to Close').click();await shows(page,'close');
 await page.screenshot({path:info.outputPath('close-375.png'),fullPage:true});
 await closeDay(page,TODAY);await shows(page,'closed');
 const all=await writes();
 const moves=all.filter(w=>w.op==='update'),resets=all.filter(w=>w.op==='batchUpdate');
 expect(moves.map(w=>[w.op,w.range])).toEqual(Array(4).fill(['update',BLOCK]));
 expect(moves.map(w=>w.values[2][1])).toEqual([1,2,3,4]);
 // One reset request, after a verified copy; no History tab is made or appended to (S012-AC05).
 expect(resets).toHaveLength(1);
 expect(resets[0].requests).not.toContain('addSheet');expect(resets[0].requests).not.toContain('appendCells');
 const [copy]=await copies();
 expect(copy.name.startsWith(TODAY+' — LifeBuckets — ')).toBe(true);
 expect((await tracker()).History).toBeUndefined();
 expect([await b(1),await b(2),await b(3),await b(6)]).toEqual([null,null,5,TODAY]);
});

test('DC-02: with no day open, loading shows New day and writes nothing, after reloads and on a second device',async({page,browser})=>{
 await signIn(page);await shows(page,'new-day');
 await expect(page.locator('h2 time')).toHaveAttribute('datetime',TODAY);
 await expect(page.locator('.lucket-row')).toHaveCount(0);
 await page.reload();await loaded(page);await shows(page,'new-day');
 const second=await device(browser,{trusted:false});
 try{await shows(second.page,'new-day')}finally{await second.context.close()}
 expect(await writes()).toEqual([]);
});

test('DC-03: a day left open yesterday is reviewed and closed next morning, then today opens at Awareness',async({page})=>{
 const yesterday=plus(TODAY,-1);
 await setTabs('owner',{Daily:base({A2:1}),LifeBuckets:cycleTab({day:yesterday,phase:'do',revision:5,lastClosed:plus(TODAY,-2)})});
 await signIn(page,{when:at(TODAY,8)});await shows(page,'day-left-open');
 const card=page.getByRole('region',{name:long(yesterday)+' is still open'});
 await expect(card).toContainText('That was yesterday.');
 await expect(page.locator('.lucket-row')).toHaveCount(0);
 await button(page,'Review and close '+long(yesterday)).click();await shows(page,'close');
 await closeDay(page,yesterday);await shows(page,'new-day');
 await button(page,'Open today, '+long(TODAY)).click();await shows(page,'awareness');
 expect([await b(1),await b(2),await b(6)]).toEqual([TODAY,'feel',yesterday]);
});

test('DC-04: an open day three days old says so; Go back writes nothing, and after its Close day only today opens',async({page})=>{
 const old=plus(TODAY,-3);
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:old,phase:'plan',revision:3,lastClosed:plus(TODAY,-4)})});
 await signIn(page);
 await expect(page.getByRole('region',{name:long(old)+' is still open'})).toContainText('That was 3 days ago.');
 await button(page,'Go back to '+long(old)).click();await shows(page,'overview');
 expect(await writes()).toEqual([]);
 await page.goto('/');await loaded(page);await expect(page.getByRole('region',{name:long(old)+' is still open'})).toBeVisible();
 await button(page,'Review and close '+long(old)).click();await shows(page,'close');
 await closeDay(page,old);await shows(page,'new-day');
 await button(page,'Open today, '+long(TODAY)).click();await shows(page,'awareness');
 expect((await copies()).map(f=>f.name.slice(0,10))).toEqual([old]);
});

test('DC-05: after Close day only tomorrow is offered; a day planned ahead resumes next morning at its phase',async({page})=>{
 const tomorrow=plus(TODAY,1);
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'close',revision:7,lastClosed:plus(TODAY,-1)})});
 await signIn(page,{when:at(TODAY,22)});await shows(page,'close');
 await closeDay(page,TODAY);await shows(page,'closed');
 await expect(page.getByText(/^Closed at \d{2}:\d{2}$/)).toBeVisible();
 await expect(page.getByText(/^Saved to History as /)).toBeVisible();
 await expect(button(page,/^Open today/)).toHaveCount(0);
 await button(page,'Plan '+long(tomorrow)+' now').click();await shows(page,'awareness');
 await expect(page.getByText('Planned ahead')).toBeVisible();
 await button(page,'Continue to Feel').click();await button(page,'Start planning').click();await shows(page,'overview');
 await page.clock.setFixedTime(at(tomorrow,7));await page.goto('/');
 await loaded(page);await shows(page,'overview');
 await expect(page.getByText('Planned ahead')).toHaveCount(0);
});

test('DC-06 and DC-07: another device shows the move once shown again, and a stale move is refused with no write',async({page,browser})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'plan',revision:3})});
 await signIn(page);await shows(page,'overview');
 const shown=await device(browser),stale=await device(browser);
 try{
  await shows(shown.page,'overview');
  await stale.page.goto('/?step=thinking');await loaded(stale.page);await shows(stale.page,'thinking');
  await toDo(page);
  // DC-06: shown again after more than 10 seconds, the page reads the tracker and shows Do.
  await shown.page.clock.setFixedTime(new Date(at(TODAY).getTime()+11_000));
  await shown.page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await shows(shown.page,'do');
  // DC-07: the third device still shows Plan at revision 3; its Start Do is refused and it then shows Do.
  const count=(await writes()).length;
  await button(stale.page,'Start Do').click();
  await expect(stale.page.getByText('Your tracker changed elsewhere. This is where your day stands now.')).toBeVisible();
  await shows(stale.page,'do');
  expect((await writes()).length).toBe(count);
 }finally{await shown.context.close();await stale.context.close()}
});

test('DC-09: Back from Do to Plan writes only the phase, lands at the end of thinking, and keeps every done mark',async({page})=>{
 await setTabs('owner',{Daily:base({A1:2,B1:2}),LifeBuckets:cycleTab({day:TODAY,phase:'do',revision:6,reflections:[['A1','Kept going']]})});
 await signIn(page);await shows(page,'do');
 await button(page,'Back to Plan').click();await shows(page,'thinking');
 await expect(button(page,'Start Do')).toBeVisible();
 expect((await writes()).map(w=>w.range)).toEqual([BLOCK]);
 expect((await tracker()).LifeBuckets[13]).toEqual(['A1','Kept going']);
 await page.goto('/?step=planning&category=a');await loaded(page);await shows(page,'planning');
 await expect(button(page,'Action for Mind: blue, done.')).toBeVisible();
 await page.goto('/?step=planning&category=b');await loaded(page);
 await expect(button(page,'Action for Mastercard: blue, done.')).toBeVisible();
});

test('DC-11: Undo opening on Awareness cancels the day only while no Day cell is colored',async({page})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'feel',revision:1,energy:4,note:'Up early'})});
 await signIn(page);await shows(page,'awareness');
 await button(page,'Undo opening; today will not be open').click();await shows(page,'new-day');
 expect([await b(1),await b(2),await b(3),await b(8),await b(12)]).toEqual([null,null,2,null,null]);
 await setTabs('owner',{Daily:base({A2:-1}),LifeBuckets:cycleTab({day:TODAY,phase:'feel',revision:1})});
 await page.goto('/');await loaded(page);await shows(page,'awareness');
 await expect(button(page,/^Undo opening/)).toHaveCount(0);
 await expect(button(page,'Continue to Feel')).toBeVisible();
});

test('DC-12: a trusted device offline keeps its saved phase, disables every phase event, and shows the stored phase back online',async({browser},info)=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'plan',revision:3})});
 // The project's browser channel, if it sets one, so a persistent profile runs in the same browser as the rest.
 const channel=(info.project.use as {channel?:string}).channel;
 const context=await chromium.launchPersistentContext(info.outputPath('profile'),{headless:true,baseURL:BASE_URL,channel,...VIEW});
 try{
  const page=await context.newPage();await signIn(page);await shows(page,'overview');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);await page.reload();
  await expect(page.getByText("You're offline. Your changes are kept on this device and go to your tracker when you're back. A dot marks each one.")).toBeVisible();
  await shows(page,'overview');
  await expect(button(page,'Back to Feel')).toHaveAttribute('aria-disabled','true');
  await page.goto('/?step=thinking');await shows(page,'thinking');
  await expect(button(page,'Start Do')).toHaveAttribute('aria-disabled','true');
  await expect(page.getByText('Moving the day needs a connection.')).toBeVisible();
  await page.screenshot({path:info.outputPath('offline-thinking-375.png'),fullPage:true});
  const other=await device(browser);
  try{await toDo(other.page)}finally{await other.context.close()}
  const count=(await writes()).length;
  await context.setOffline(false);
  await shows(page,'do');
  expect((await writes()).length).toBe(count);
 }finally{await context.close()}
});

test('DC-13: a device not marked trusted makes no change offline, says it cannot reach the server, and keeps nothing',async({page,context})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'plan',revision:3,energy:2,note:'Canary-Note-91c2'})});
 await signIn(page,{trusted:false});await shows(page,'overview');
 // A session-only sign-in ends at a reload, so the step is reached inside the app.
 await button(page,'Continue to A–G planning').click();await shows(page,'planning');
 await context.setOffline(true);
 // Offline, an untrusted device makes no change: its marks are disabled, with today's message.
 await expect(page.getByText('LifeBuckets cannot reach the server. Check your connection and try again.')).toBeVisible();
 await expect(button(page,/^Action for Mind: white/)).toBeDisabled();
 await expect(page.locator('[data-waiting]')).toHaveCount(0);
 const stored=await page.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage}));
 for(const text of ['tracker-cache','Canary-Note-91c2','EmployInsurance','"changes"'])expect(stored).not.toContain(text);
});

test('DC-17: a Done from a device still on Do after another closed the day is refused, and it shows Closed',async({page,browser})=>{
 await setTabs('owner',{Daily:base({A2:1}),LifeBuckets:cycleTab({day:TODAY,phase:'do',revision:4})});
 await signIn(page);await shows(page,'do');
 const late=await device(browser);
 try{
  await shows(late.page,'do');
  await button(page,'Go to Close').click();await shows(page,'close');
  await closeDay(page,TODAY);await shows(page,'closed');
  const count=(await writes()).length;
  await button(late.page,'Mark A2 Body done').click();
  await shows(late.page,'closed');
  expect((await writes()).length).toBe(count);
 }finally{await late.context.close()}
});

test('DC-20: the four sliders and the note are stored with the move to Plan, as text, and every device shows them',async({page,browser})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'feel',revision:1})});
 await signIn(page);await button(page,'Continue to Feel').click();await shows(page,'check-in');
 await button(page,'Energy, not set').click();await page.keyboard.press('ArrowLeft');
 await button(page,'Mood, not set').click();await page.keyboard.press('ArrowRight');
 await page.getByLabel('In your own words',{exact:true}).fill('Slept badly');
 await button(page,'Start planning').click();await shows(page,'overview');
 expect([await b(2),await b(8),await b(9),await b(10),await b(11),await b(12)]).toEqual(['plan',4,6,null,null,'Slept badly']);
 expect((await writes()).length).toBe(1);
 await button(page,'Back to Feel').click();await shows(page,'check-in');
 await expect(page.getByRole('slider',{name:'Energy'})).toHaveAttribute('aria-valuetext','4 of 10');
 await expect(page.getByRole('slider',{name:'Mood'})).toHaveAttribute('aria-valuetext','6 of 10');
 await expect(button(page,'Stress, not set')).toBeVisible();
 const other=await device(browser);
 try{
  await shows(other.page,'awareness');await button(other.page,'Continue to Feel').click();
  await expect(other.page.getByRole('slider',{name:'Energy'})).toHaveAttribute('aria-valuetext','4 of 10');
  await expect(other.page.getByLabel('In your own words',{exact:true})).toHaveValue('Slept badly');
 }finally{await other.context.close()}
 await button(page,'Clear Energy').click();
 await page.getByLabel('In your own words',{exact:true}).fill('=SUM(A1:A9)');
 await button(page,'Start planning').click();await shows(page,'overview');
 expect([await b(8),await b(9),await b(12)]).toEqual([null,6,'=SUM(A1:A9)']);
});

test('DC-21: Close day keeps the check-in and a reflection in the day\'s copy, resets them, and offers only tomorrow',async({page})=>{
 await setTabs('owner',{Daily:base({A1:2}),LifeBuckets:cycleTab({day:TODAY,phase:'close',revision:4,energy:4,mood:6,note:'Good day',
  reflections:[['A1','Read two chapters']]})});
 await signIn(page);await shows(page,'close');
 await closeDay(page,TODAY);await shows(page,'closed');
 const tabs=await tracker();
 // SPRINT-012: the copy holds the day as it was; the History tab is never made (S012-AC05).
 const [copy]=await copies();
 const kept=(await report()).sheets[copy.id].tabs;
 expect([kept.LifeBuckets[7][1],kept.LifeBuckets[8][1],kept.LifeBuckets[11][1]]).toEqual([4,6,'Good day']);
 expect(kept.LifeBuckets[13].slice(0,2)).toEqual(['A1','Read two chapters']);
 expect(kept.Daily.find((r:any[])=>r[0]==='A1')[5]).toBe(2);
 expect(tabs.History).toBeUndefined();
 expect([await b(8),await b(9),await b(12)]).toEqual([null,null,null]);
 expect(tabs.LifeBuckets.slice(13).every((r:any[])=>r.every(v=>v===null||v===undefined))).toBe(true);
 expect(tabs.Daily.slice(1).every((r:any[])=>r[5]===null||r[5]===undefined)).toBe(true);
 await expect(button(page,'Plan '+long(plus(TODAY,1))+' now')).toBeVisible();
 await expect(button(page,/^Open today/)).toHaveCount(0);
});

test('Close day that does not finish keeps the day open and says why (GUI pages 09 and 29)',async({page})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'close',revision:4})});
 await signIn(page);await shows(page,'close');
 // A refused copy first: page 29's words, nothing reset, no copy kept.
 await setDriveFailure(['copy_refused']);
 try{
  await closeDay(page,TODAY);
  await expect(page.getByRole('alert').filter({hasText:/Your day is still open\. The copy couldn.t be saved\./})).toBeVisible();
  await shows(page,'close');
 }finally{await setDriveFailure([])}
 expect([await b(1),(await copies()).length]).toEqual([TODAY,0]);
 // Then a refused reset after the verified copy: the day stays open, and the retry resumes from that same copy.
 await setFailure('batch_rejected');
 try{
  await closeDay(page,TODAY);
  await expect(page.getByRole('alert').filter({hasText:'Close day did not finish. Nothing changed, and the day is still open. Try again.'})).toBeVisible();
  await shows(page,'close');
 }finally{await setFailure(null)}
 expect(await b(1)).toBe(TODAY);
 await closeDay(page,TODAY);await shows(page,'closed');
 expect(await copies()).toHaveLength(1);
});

test('a move the server cannot confirm says so and shows what the tracker holds, with no retry (S010-AC04)',async({page})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'plan',revision:3})});
 await signIn(page);await shows(page,'overview');
 let sent=0;
 const message='Google Sheets did not answer in time, so this change may not have been saved. Reload in a minute to check your tracker.';
 await page.route('**/api/tracker/cycle',route=>{sent++;return route.fulfill({status:502,contentType:'application/json',body:JSON.stringify({error:message,code:'unconfirmed',shareWith:'x'})})});
 await button(page,'Back to Feel').click();
 await expect(page.getByRole('alert').filter({hasText:message})).toBeVisible();
 await shows(page,'overview');
 expect(sent).toBe(1);expect(await writes()).toEqual([]);
});

test('the switchover: an old tab still holding a day shows New day, and Open today ends that day silently (S010-AC12)',async({page})=>{
 const old=plus(TODAY,-2);
 await setTabs('owner',{Daily:base({A1:-1,A2:-2,B1:2}),LifeBuckets:[['Open day',old]]});
 await signIn(page);await shows(page,'new-day');
 await expect(page.getByRole('region',{name:/is still open/})).toHaveCount(0);
 await button(page,'Open today, '+long(TODAY)).click();await shows(page,'awareness');
 const tabs=await tracker();
 // SPRINT-012 (DC-53): the old day goes into a copy in History, with no still_open check and no History tab.
 expect((await copies()).map(f=>f.name.slice(0,10))).toEqual([old]);
 expect(tabs.History).toBeUndefined();
 expect([await b(1),await b(2),await b(6)]).toEqual([TODAY,'feel',old]);
 expect(tabs.LifeBuckets.map((r:any[])=>r[0])).toEqual(LABELS);
 expect(tabs.Daily.slice(1).every((r:any[])=>r[5]===null||r[5]===undefined)).toBe(true);
});
