import {test,expect,chromium,type Page,type BrowserContext,type Browser} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,setFailure,HEADER,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// The browser DC scenarios of the UI model's page 08. The browser runs in UTC with its clock fixed at noon of the real
// UTC date, because the test server has no clock hook and `open` accepts only 1 day before to 2 days after it.
const SHEET='sim-owner-tracker-sheet',BASE_URL='http://127.0.0.1:4173';
const VIEW={timezoneId:'UTC',viewport:{width:375,height:812}};
test.use(VIEW);
const dayOf=(date:Date)=>date.toISOString().slice(0,10);
const TODAY=dayOf(new Date());
const plus=(day:string,days:number)=>{const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+days);return dayOf(date)};
const at=(day:string,hour=12)=>new Date(day+'T'+String(hour).padStart(2,'0')+':00:00Z');
const long=(day:string)=>new Intl.DateTimeFormat('en',{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'}).format(at(day));
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Moods','Note'];
/** A LifeBuckets tab in the ten-row layout (UI model page 03); a missing value is a blank cell. */
function cycleTab(values:{day?:string;phase?:string;revision?:number;lastClosed?:string;energy?:number;moods?:string;note?:string}={}){
 const cells=[values.day,values.phase,values.revision??0,undefined,undefined,values.lastClosed,undefined,values.energy,values.moods,values.note];
 return LABELS.map((label,i)=>cells[i]===undefined?[label]:[label,cells[i]]);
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
const screen=(page:Page)=>page.locator('.cycle-screen');
const button=(page:Page,name:string|RegExp)=>page.getByRole('button',typeof name==='string'?{name,exact:true}:{name});
async function shows(page:Page,name:string){await expect(screen(page)).toHaveAttribute('data-screen',name)}
async function signIn(page:Page,{trusted=true,when=at(TODAY)}:{trusted?:boolean;when?:Date}={}){
 await page.clock.setFixedTime(when);
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 if(trusted)await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
}
async function device(browser:Browser,options:{trusted?:boolean}={}){
 const context=await browser.newContext(VIEW),page=await context.newPage();
 await signIn(page,options);
 return {context,page};
}
async function closeDay(page:Page,day:string){
 const close=button(page,'Close '+long(day));
 await expect(close).not.toHaveAttribute('aria-disabled','true');
 await close.click();
}
test.beforeEach(async()=>{
 await resetTracker();await resetLinks();
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({lastClosed:plus(TODAY,-1)})});
});

test('DC-01: a whole day writes only the LifeBuckets block, then Close day saves it to History in one request',async({page},info)=>{
 await signIn(page);await shows(page,'new-day');
 await page.getByRole('button',{name:'Open today, '+long(TODAY)}).click();await shows(page,'feel');
 await button(page,'Next: Check in').click();await shows(page,'check-in');
 await button(page,'Next: Plan').click();await shows(page,'plan');
 await button(page,'Next: Do').click();await shows(page,'do');
 await button(page,'Next: Close').click();await shows(page,'close');
 await page.screenshot({path:info.outputPath('close-375.png'),fullPage:true});
 await closeDay(page,TODAY);await shows(page,'day-closed');
 const all=await writes();
 expect(all.slice(0,-1).map(w=>[w.op,w.range])).toEqual(Array(4).fill(['update','LifeBuckets!A1:B10']));
 expect(all.slice(0,-1).map(w=>w.values[2][1])).toEqual([1,2,3,4]);
 expect(all.at(-1)).toMatchObject({op:'batchUpdate',requests:['addSheet','updateCells','updateCells','updateCells']});
 const tabs=await tracker();
 expect(tabs.History.slice(1).map((r:any[])=>r[2])).toEqual(['A','A1','A2','A21','B','B1','B2','Check-in']);
 expect([await b(1),await b(2),await b(3),await b(6)]).toEqual([null,null,5,TODAY]);
});

test('DC-02: with no day open, loading shows New day and writes nothing, after reloads and on a second device',async({page,browser})=>{
 await signIn(page);await shows(page,'new-day');
 await expect(page.locator('h2 time')).toHaveAttribute('datetime',TODAY);
 await page.reload();await expect(page.getByText(/^Tracker loaded /)).toBeVisible();await shows(page,'new-day');
 const second=await device(browser,{trusted:false});
 try{await shows(second.page,'new-day')}finally{await second.context.close()}
 expect(await writes()).toEqual([]);
});

test('DC-03: a day left open yesterday is reviewed and closed next morning, then today opens',async({page})=>{
 const yesterday=plus(TODAY,-1);
 await setTabs('owner',{Daily:base({A2:1}),LifeBuckets:cycleTab({day:yesterday,phase:'do',revision:5,lastClosed:plus(TODAY,-2)})});
 await signIn(page,{when:at(TODAY,8)});
 const card=page.getByRole('region',{name:long(yesterday)+' is still open'});
 await expect(card).toContainText('That was yesterday.');
 await expect(page.locator('.lucket-row')).toHaveCount(0);
 await page.getByRole('button',{name:'Review and close '+long(yesterday)}).click();await shows(page,'close');
 await expect(page.getByRole('heading',{level:2})).toHaveText('Review '+long(yesterday));
 await closeDay(page,yesterday);await shows(page,'new-day');
 await page.getByRole('button',{name:'Open today, '+long(TODAY)}).click();await shows(page,'feel');
 expect([await b(1),await b(2),await b(6)]).toEqual([TODAY,'feel',yesterday]);
});

test('DC-04: an open day three days old says so; Go back writes nothing, and after its Close day only today opens',async({page})=>{
 const old=plus(TODAY,-3);
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:old,phase:'plan',revision:3,lastClosed:plus(TODAY,-4)})});
 await signIn(page);
 await expect(page.getByRole('region',{name:long(old)+' is still open'})).toContainText('That was 3 days ago.');
 await page.getByRole('button',{name:'Go back to '+long(old)}).click();await shows(page,'plan');
 await expect(page.locator('.older-note')).toContainText(long(old)+' is still open, 3 days ago. Close it to start today.');
 expect(await writes()).toEqual([]);
 await page.reload();await expect(page.getByRole('region',{name:long(old)+' is still open'})).toBeVisible();
 await page.getByRole('button',{name:'Review and close '+long(old)}).click();await shows(page,'close');
 await closeDay(page,old);await shows(page,'new-day');
 await page.getByRole('button',{name:'Open today, '+long(TODAY)}).click();await shows(page,'feel');
 expect(new Set((await tracker()).History.slice(1).map((r:any[])=>r[0]))).toEqual(new Set([old]));
});

test('DC-05: after Close day only tomorrow is offered; a day planned ahead resumes next morning at its phase',async({page})=>{
 const tomorrow=plus(TODAY,1);
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'close',revision:7,lastClosed:plus(TODAY,-1)})});
 await signIn(page,{when:at(TODAY,22)});await shows(page,'close');
 await closeDay(page,TODAY);await shows(page,'day-closed');
 await expect(page.locator('.chip')).toHaveText(/^Closed at \d{2}:\d{2}$/);
 await expect(page.getByRole('button',{name:/^Open today/})).toHaveCount(0);
 await page.getByRole('button',{name:'Plan '+long(tomorrow)+' now'}).click();await shows(page,'feel');
 await expect(page.locator('.cycle-heading')).toContainText('Planned ahead');
 await button(page,'Next: Check in').click();await button(page,'Next: Plan').click();await shows(page,'plan');
 await page.clock.setFixedTime(at(tomorrow,7));await page.reload();
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();await shows(page,'plan');
 await expect(page.locator('.cycle-heading')).not.toContainText('Planned ahead');
});

test('DC-06 and DC-07: another device shows the move once shown again, and a stale move is refused with no write',async({page,browser})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'plan',revision:3})});
 await signIn(page);await shows(page,'plan');
 const shown=await device(browser),stale=await device(browser);
 try{
  await shows(shown.page,'plan');await shows(stale.page,'plan');
  await button(page,'Next: Do').click();await shows(page,'do');
  // DC-06: shown again after more than 10 seconds, the page reads the tracker and shows Do.
  await shown.page.clock.setFixedTime(new Date(at(TODAY).getTime()+11_000));
  await shown.page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await shows(shown.page,'do');
  // DC-07: the third device still shows Plan at revision 3; its Next is refused and it then shows Do.
  const count=(await writes()).length;
  await button(stale.page,'Next: Do').click();
  await expect(stale.page.getByText('Your tracker changed elsewhere. This is where your day stands now.')).toBeVisible();
  await shows(stale.page,'do');
  expect((await writes()).length).toBe(count);
 }finally{await shown.context.close();await stale.context.close()}
});

test('DC-09: Back from Do to Plan writes only the phase and keeps every done mark',async({page})=>{
 await setTabs('owner',{Daily:base({A1:2,B1:2}),LifeBuckets:cycleTab({day:TODAY,phase:'do',revision:6})});
 await signIn(page);await shows(page,'do');
 await button(page,'Back to Plan').click();await shows(page,'plan');
 expect((await writes()).map(w=>w.range)).toEqual(['LifeBuckets!A1:B10']);
 for(const name of ['A-Life','B-Things'])await button(page,name).click();
 await expect(page.getByRole('button',{name:'Action for Mind: blue, done.'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Action for Mastercard: blue, done.'})).toBeVisible();
});

test('DC-11: Back on Feel cancels the opening only while no Day cell is colored',async({page})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'feel',revision:1})});
 await signIn(page);await shows(page,'feel');
 await page.getByRole('button',{name:'Back to New day; today will not be open'}).click();await shows(page,'new-day');
 expect([await b(1),await b(2),await b(3)]).toEqual([null,null,2]);
 await setTabs('owner',{Daily:base({A2:-1}),LifeBuckets:cycleTab({day:TODAY,phase:'feel',revision:1})});
 await page.reload();await shows(page,'feel');
 await expect(page.getByRole('button',{name:/^Back to New day/})).toHaveCount(0);
 await expect(button(page,'Next: Check in')).toBeVisible();
});

test('DC-12: a trusted device offline shows its saved phase read-only, writes nothing, and shows the stored phase back online',async({browser},info)=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'plan',revision:3})});
 // The project's browser channel, if it sets one, so a persistent profile runs in the same browser as the rest.
 const channel=(info.project.use as {channel?:string}).channel;
 const context=await chromium.launchPersistentContext(info.outputPath('profile'),{headless:true,baseURL:BASE_URL,channel,...VIEW});
 try{
  const page=await context.newPage();await signIn(page);await shows(page,'plan');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);await page.reload();
  await expect(page.getByText(/^Offline · loaded .+ · read-only$/).first()).toBeVisible();
  await shows(page,'plan');
  await expect(button(page,'Next: Do')).toHaveAttribute('aria-disabled','true');
  await expect(page.getByRole('button',{name:'Go back to Feel'})).toHaveAttribute('aria-disabled','true');
  await button(page,'A-Life').click();
  expect(await page.locator('.color-trigger:visible').evaluateAll(n=>n.every(e=>e.getAttribute('aria-disabled')==='true'))).toBe(true);
  await page.screenshot({path:info.outputPath('offline-plan-375.png'),fullPage:true});
  const other=await device(browser);
  try{await button(other.page,'Next: Do').click();await shows(other.page,'do')}finally{await other.context.close()}
  const count=(await writes()).length;
  await context.setOffline(false);
  await shows(page,'do');
  expect((await writes()).length).toBe(count);
 }finally{await context.close()}
});

test('DC-13: a device not marked trusted says it cannot reach the server and keeps no cycle or row data',async({page,context})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'plan',revision:3,energy:2,note:'Canary-Note-91c2'})});
 await signIn(page,{trusted:false});await shows(page,'plan');
 await context.setOffline(true);
 await button(page,'Next: Do').click();
 await expect(page.getByText('LifeBuckets cannot reach the server. Check your connection and try again.')).toBeVisible();
 await expect(page.locator('.lucket-row')).toHaveCount(0);
 const stored=await page.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage}));
 for(const text of ['tracker-cache','Canary-Note-91c2','EmployInsurance'])expect(stored).not.toContain(text);
});

test('DC-17: a mark from a device still on Do after another closed the day is refused, and it shows Closed',async({page,browser})=>{
 await setTabs('owner',{Daily:base({A2:1}),LifeBuckets:cycleTab({day:TODAY,phase:'do',revision:4})});
 await signIn(page);await shows(page,'do');
 const late=await device(browser);
 try{
  await shows(late.page,'do');
  await button(page,'Next: Close').click();await shows(page,'close');
  await closeDay(page,TODAY);await shows(page,'day-closed');
  const count=(await writes()).length;
  await late.page.getByRole('button',{name:'Mark A2 Body done'}).click();
  await shows(late.page,'day-closed');
  expect((await writes()).length).toBe(count);
 }finally{await late.context.close()}
});

test('DC-20: the check-in is stored with the move to Plan, as text, and every device shows it',async({page,browser})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'feel',revision:1})});
 await signIn(page);await button(page,'Next: Check in').click();
 await page.getByRole('radio',{name:'3',exact:true}).click();
 for(const mood of ['Tired','Calm'])await button(page,mood).click();
 await button(page,'Next: Plan').click();await shows(page,'plan');
 expect([await b(2),await b(8),await b(9),await b(10)]).toEqual(['plan',3,'Calm, Tired',null]);
 expect((await writes()).length).toBe(1);
 await page.getByRole('button',{name:'Go back to Feel'}).click();await shows(page,'feel');
 await button(page,'Next: Check in').click();
 await expect(page.getByRole('radio',{name:'3',exact:true})).toHaveAttribute('aria-checked','true');
 for(const mood of ['Calm','Tired'])await expect(button(page,mood)).toHaveAttribute('aria-pressed','true');
 const other=await device(browser);
 try{
  await shows(other.page,'feel');await button(other.page,'Next: Check in').click();
  await expect(other.page.getByRole('radio',{name:'3',exact:true})).toHaveAttribute('aria-checked','true');
  await expect(button(other.page,'Calm')).toHaveAttribute('aria-pressed','true');
 }finally{await other.context.close()}
 await page.getByRole('radio',{name:'3',exact:true}).click();
 await page.getByLabel('Anything weighing on you? (optional)').fill('=SUM(A1:A9)');
 await button(page,'Next: Plan').click();await shows(page,'plan');
 expect([await b(8),await b(9),await b(10)]).toEqual([null,'Calm, Tired','=SUM(A1:A9)']);
});

test('DC-21: Close day with the check-in answered creates History and offers only tomorrow',async({page})=>{
 await setTabs('owner',{Daily:base({A1:2}),LifeBuckets:cycleTab({day:TODAY,phase:'close',revision:4,energy:4,moods:'Calm, Tired',note:'Good day'})});
 await signIn(page);await shows(page,'close');
 await closeDay(page,TODAY);await shows(page,'day-closed');
 const tabs=await tracker();
 expect(tabs.History[0]).toEqual(['Day','Closed at',...HEADER,'Energy','Moods','Note']);
 const checkIn=tabs.History.at(-1);
 expect([checkIn[0],checkIn[2],...checkIn.slice(15)]).toEqual([TODAY,'Check-in',4,'Calm, Tired','Good day']);
 expect(tabs.History.find((r:any[])=>r[2]==='A1')[7]).toBe(2);
 expect([await b(8),await b(9),await b(10)]).toEqual([null,null,null]);
 expect(tabs.Daily.slice(1).every((r:any[])=>r[5]===null||r[5]===undefined)).toBe(true);
 await expect(page.getByRole('button',{name:'Plan '+long(plus(TODAY,1))+' now'})).toBeVisible();
 await expect(page.getByRole('button',{name:/^Open today/})).toHaveCount(0);
});

test('Close day that does not finish keeps the day open and says why (GUI page 09)',async({page})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'close',revision:4})});
 await signIn(page);await shows(page,'close');
 await setFailure('batch_rejected');
 try{
  await closeDay(page,TODAY);
  await expect(page.locator('.bar-error')).toHaveText('Close day did not finish. Nothing changed, and the day is still open. Try again.');
  await shows(page,'close');
 }finally{await setFailure(null)}
 const tabs=await tracker();
 await setTabs('owner',{...tabs,History:[['Date','Item'],[plus(TODAY,-1),'A1']]});
 await closeDay(page,TODAY);
 await expect(page.locator('.bar-error')).toHaveText("Your tracker's History tab already holds rows under other headings. Rename that tab, then close the day.");
 expect(await b(1)).toBe(TODAY);
});

test('a move the server cannot confirm says so and shows what the tracker holds, with no retry (S009-AC04)',async({page})=>{
 await setTabs('owner',{Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'plan',revision:3})});
 await signIn(page);await shows(page,'plan');
 let sent=0;
 const message='Google Sheets did not answer in time, so this change may not have been saved. Reload in a minute to check your tracker.';
 await page.route('**/api/tracker/cycle',route=>{sent++;return route.fulfill({status:502,contentType:'application/json',body:JSON.stringify({error:message,code:'unconfirmed',shareWith:'x'})})});
 await button(page,'Next: Do').click();
 await expect(page.locator('.bar-error')).toHaveText(message);
 await shows(page,'plan');
 expect(sent).toBe(1);expect(await writes()).toEqual([]);
});

test('the switchover: an old tab still holding a day shows New day, and Open today ends that day silently (S009-AC12)',async({page})=>{
 const old=plus(TODAY,-2);
 await setTabs('owner',{Daily:base({A1:-1,A2:-2,B1:2}),LifeBuckets:[['Open day',old]]});
 await signIn(page);await shows(page,'new-day');
 await expect(page.getByRole('region',{name:/is still open/})).toHaveCount(0);
 await page.getByRole('button',{name:'Open today, '+long(TODAY)}).click();await shows(page,'feel');
 const tabs=await tracker();
 expect(new Set(tabs.History.slice(1).map((r:any[])=>r[0]))).toEqual(new Set([old]));
 expect(tabs.History.some((r:any[])=>r[2]==='Check-in')).toBe(false);
 expect([await b(1),await b(2),await b(6)]).toEqual([TODAY,'feel',old]);
 expect(tabs.Daily.slice(1).every((r:any[])=>r[5]===null||r[5]===undefined)).toBe(true);
});
