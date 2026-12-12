import {test,expect,chromium,type Page,type Locator,type Route} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,HEADER,PASSWORD,driveReport} from '../../scripts/fixtures/seed.mjs';

// The queue on the device and its batches: DC-25 to DC-29 of the UI model's page 08, and GS-15 to GS-19 of GUI page 15,
// for S010-AC27 to AC29, with the network cut of AC27. Timing is 05's page 21: a batch 2 s after the last change and
// within 5 s of the oldest, at most 25 changes, one in flight and 4 s apart; retries at 5 to 80 s, 60 s after a 429.
const SHEET='sim-owner-tracker-sheet',BASE_URL='http://127.0.0.1:4173';
const VIEW={timezoneId:'UTC',viewport:{width:375,height:812}};
test.use(VIEW);
const dayOf=(date:Date)=>date.toISOString().slice(0,10);
const TODAY=dayOf(new Date());
const NOON=new Date(TODAY+'T12:00:00Z');
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Mood','Stress',
 'Motivation','Note','Reflections'];
const cycleTab=(phase:string)=>LABELS.map((label,i)=>i===0?[label,TODAY]:i===1?[label,phase]:i===2?[label,1]:[label]);
const row=(item:string,category:string,bucket='',sub='',status:number|string|null=null,day:number|null=null)=>
 [item,category,bucket,sub,status,day,'','','','','','',''];
function base(days:Record<string,number>={}){
 return [[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2),row('A2','A-Life','Body','',-1),row('A21','A-Life','Body','Fasting',1),
  row('B','B-Things'),row('B1','B-Things','Mastercard','',0),row('B2','B-Things','EmployInsurance','',-2)]
  .map(r=>String(r[0]) in days?[...r.slice(0,5),days[String(r[0])],...r.slice(6)]:r);
}
const V21:[string,string,number][]=[['A0','Awareness',-1],['A1','Mind',-2],['A2','Body',-1],['A3','We',-1],['A4','Home',-1],
 ['A5','Spirits',-1],['A6','Look',-1],['A7','LifeBuckets',-1],['A8','Rest',0]];
function v21(days:Record<string,number>={}){
 return [[...HEADER],row('A','A-Life'),...V21.map(([code,name,status])=>row(code,'A-Life',code+'-'+name,'',status,days[code]??null))];
}
const F_PLAN=()=>({Daily:base(),LifeBuckets:cycleTab('plan')});
const F_V21=()=>({Daily:v21(),LifeBuckets:cycleTab('plan')});
const F_V21P=()=>({Daily:v21({A0:1,A1:-1,A3:-1,A4:1}),LifeBuckets:cycleTab('plan')});
const F_CLOSE=()=>({Daily:base({A1:-2,A2:-1,A21:1,B1:2}),LifeBuckets:cycleTab('close')});
const screen=(page:Page)=>page.locator('.cycle-screen');
const chip=(page:Page)=>page.locator('.sync-chip');
const button=(page:Page|Locator,name:string|RegExp)=>page.getByRole('button',typeof name==='string'?{name,exact:true}:{name});
/** SPRINT-012: each Close row's Done is the "Done for today" choice of its For today group (GUI pages 09 and 20). */
const done=(page:Page,item:string)=>page.locator('.lucket-row[data-code="'+item+'"]').getByRole('radio',{name:'Done for today',exact:true});
const lucket=(page:Page,code:string)=>page.locator('.lucket-row[data-code="'+code+'"]');
const loaded=(page:Page)=>expect(page.getByText(/^Tracker loaded /)).toBeVisible();
const cell=async(code:string,column:number)=>((await report()).sheets[SHEET].tabs.Daily.find((r:any[])=>r[0]===code)??[])[column]??null;
async function shows(page:Page,name:string){await expect(screen(page)).toHaveAttribute('data-screen',name)}
/** Every batch the page sends, with the time it left, by the test's own clock. */
function batches(page:Page){
 const sent:{at:number;changes:any[]}[]=[];
 page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/tracker/changes'))sent.push({at:Date.now(),changes:r.postDataJSON().changes})});
 return sent;
}
const json=(route:Route,status:number,body:object,headers:Record<string,string>={})=>
 route.fulfill({status,contentType:'application/json',headers,body:JSON.stringify(body)});
async function signIn(page:Page,{trusted=true,install=false}:{trusted?:boolean;install?:boolean}={}){
 // A queue test that waits minutes installs a fake clock it can move; the others only fix the date.
 if(install)await page.clock.install({time:NOON});else await page.clock.setFixedTime(NOON);
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 if(trusted)await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
}
async function load(page:Page,tabs:{Daily:any[][];LifeBuckets:any[][]},path:string,options={}){
 await setTabs('owner',tabs);await signIn(page,options);
 await page.goto(path);await loaded(page);
}
const tap=(page:Page,code:string,kind:'Action'|'Status')=>button(lucket(page,code),new RegExp('^'+kind+' for ')).click();
/** The sync panel under the chip, opened if it isn't (GUI page 24), and closed with its own Close button. */
async function panel(page:Page){
 const dialog=page.getByRole('dialog',{name:'Sync'});
 if(!await dialog.isVisible())await chip(page).click();
 await expect(dialog).toBeVisible();return dialog;
}
async function closePanel(page:Page){const dialog=page.getByRole('dialog',{name:'Sync'});if(await dialog.isVisible())await button(dialog,'Close').click()}
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('DC-25 and GS-15: eighteen quick taps show at once and go in at most three batches, 4 s apart, with no 429',async({page})=>{
 const sent=batches(page),answers:number[]=[];
 page.on('response',r=>{if(r.url().endsWith('/api/tracker/changes'))answers.push(r.status())});
 await load(page,F_V21(),'/?step=planning&category=a');
 let reads=0;page.on('request',r=>{if(r.method()==='GET'&&r.url().endsWith('/api/tracker'))reads++});
 for(const [code] of V21){await tap(page,code,'Action');await expect(lucket(page,code).locator('[data-waiting]').first()).toBeVisible()}
 for(const [code] of V21)await tap(page,code,'Status');
 await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:30_000});
 await expect(page.getByText('Too many requests. Wait a minute and try again.')).toHaveCount(0);
 expect(sent.length).toBeLessThanOrEqual(3);
 expect(sent.flatMap(b=>b.changes)).toHaveLength(18);
 for(let i=1;i<sent.length;i++)expect(sent[i].at-sent[i-1].at).toBeGreaterThanOrEqual(3_900);
 expect(answers.every(status=>status===200)).toBe(true);
 expect(reads).toBe(0);
 for(const [code] of V21)expect(await cell(code,5)).toBe(-1);
});

test('DC-26 and GS-16: a change whose cell moved elsewhere is refused, the tracker wins, and it is never retried',async({page})=>{
 const sent=batches(page);
 await load(page,F_V21P(),'/?step=planning&category=a');
 await page.route('**/api/tracker/changes',async route=>{
  // Before the batch lands, another device sets Mind's square to blue.
  await setTabs('owner',{Daily:v21({A0:1,A1:2,A3:-1,A4:1}),LifeBuckets:cycleTab('plan')});await route.continue();
 },{times:1});
 await tap(page,'A1','Action');
 await expect(button(lucket(page,'A1'),/^Action for Mind: green/)).toBeVisible();
 await expect(button(lucket(page,'A1'),'Action for Mind: blue, done.')).toBeVisible({timeout:10_000});
 await expect(lucket(page,'A1').getByRole('alert')).toHaveText('Not saved. Your tracker shows blue.');
 await expect(chip(page)).toHaveText(/1 not saved/);
 await expect(await panel(page)).toContainText("1 change didn't apply: A1 Mind today.");
 await page.waitForTimeout(6_000);
 expect(sent).toHaveLength(1);
 expect(await cell('A1',5)).toBe(2);
});

test('DC-27 and GS-19: Close day sends the queue first, then checks, then closes',async({page})=>{
 const order:string[]=[];
 page.on('request',r=>{if(r.method()==='POST'&&/\/api\/tracker\/(changes|cycle)$/.test(r.url()))order.push(r.url().endsWith('changes')?'changes':r.postDataJSON().event)});
 await load(page,F_CLOSE(),'/');await shows(page,'close');
 await done(page,'A1').click();await done(page,'A2').click();
 await expect(page.getByText('2 changes are waiting. Close day sends them first.')).toBeVisible();
 await button(page,/^Close day, /).click();
 await expect(page.getByText('Saving your changes…')).toBeVisible();   // GUI page 29's first stage
 await shows(page,'closed');
 expect(order).toEqual(['changes','close']);
 // SPRINT-012: the day went into a verified copy, which holds both blue squares from before the reset.
 const copy=Object.entries((await driveReport()).files as Record<string,any>).map(([id,f])=>({id,...f})).find(f=>f.appProperties?.role==='copy')!;
 const kept=(await report()).sheets[copy.id].tabs.Daily;
 expect(kept.filter((r:any[])=>['A1','A2'].includes(r[0])).map((r:any[])=>r[5])).toEqual([2,2]);
 expect((await report()).sheets[SHEET].tabs.History).toBeUndefined();
});

test('DC-27: a refused change stops Close day at Not saved, and a yellow left after the batch answers still_open',async({page})=>{
 await load(page,F_CLOSE(),'/');await shows(page,'close');
 await page.route('**/api/tracker/changes',async route=>{
  await setTabs('owner',{Daily:base({A1:-2,A2:1,A21:1,B1:2}),LifeBuckets:cycleTab('close')});await route.continue();
 },{times:1});
 await done(page,'A1').click();await done(page,'A2').click();
 await button(page,/^Close day, /).click();
 // A2 is green now, so Close no longer lists it. The refusal stops this attempt and says so; the next tap on Close
 // day runs the checks again on the fresh rows (UI model page 13).
 await expect(page.getByRole('alert').filter({hasText:'A change was not saved. Check it, then close the day.'})).toBeVisible();
 await shows(page,'close');
 expect((await report()).sheets[SHEET].tabs.History).toBeUndefined();
 // A fresh start with nothing left open, so only the server's still_open check can refuse the close.
 await setTabs('owner',{Daily:base({A1:2,A2:1,A21:1,B1:2}),LifeBuckets:cycleTab('close')});
 await page.goto('/');await loaded(page);await shows(page,'close');
 // The refusal is kept on this trusted device until the user has seen it: opening the panel clears it (GUI page 24).
 await panel(page);await closePanel(page);
 await expect(button(page,/^Close day, /)).not.toHaveAttribute('aria-disabled','true');
 await page.route('**/api/tracker/cycle',async route=>{
  // Between the empty queue and the close, another device leaves B2 yellow.
  await setTabs('owner',{Daily:base({A1:2,A2:1,A21:1,B1:2,B2:-1}),LifeBuckets:cycleTab('close')});await route.continue();
 },{times:1});
 await button(page,/^Close day, /).click();
 await expect(page.getByRole('alert').filter({hasText:'A planned lucket is still red or yellow. Resolve it, then close.'})).toBeVisible();
 await shows(page,'close');
});

test('DC-28: five failed batches retry at 5, 10, 20, 40 and 80 s, then pause; Sync now resumes and nothing is dropped',async({page})=>{
 const sent=batches(page);
 await load(page,F_PLAN(),'/?step=planning&category=a',{install:true});
 await page.route('**/api/tracker/changes',route=>json(route,502,{error:'Google Sheets is unavailable right now. Try again.',code:'google_unavailable'}),{times:6});
 await tap(page,'A1','Action');
 await page.clock.fastForward(3_000);await expect.poll(()=>sent.length).toBe(1);
 for(const [i,wait] of [6_000,12_000,24_000,48_000,96_000].entries()){
  await page.clock.fastForward(wait);await expect.poll(()=>sent.length).toBe(i+2);
 }
 await expect(chip(page)).toHaveAttribute('data-state','paused');await expect(chip(page)).toHaveText(/Paused · 1/);
 await page.clock.fastForward(200_000);expect(sent).toHaveLength(6);
 await page.unrouteAll();
 await button(await panel(page),'Sync now').click();
 await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:10_000});
 expect(await cell('A1',5)).toBe(-1);
});

test('GS-18 and DC-28: a 429 waits 60 s, Sync now waits too, and three in a row pause',async({page})=>{
 const sent=batches(page);
 await load(page,F_PLAN(),'/?step=planning&category=a',{install:true});
 const limited=(route:Route)=>json(route,429,{error:'Too many requests. Wait a minute and try again.',code:'rate_limited'},{'Retry-After':'60'});
 await page.route('**/api/tracker/changes',limited,{times:1});
 await tap(page,'A1','Action');
 await page.clock.fastForward(3_000);await expect.poll(()=>sent.length).toBe(1);
 await expect(chip(page)).toHaveText(/retry in \d+ s/i);
 await button(await panel(page),'Sync now').click();await closePanel(page);
 await page.clock.fastForward(30_000);expect(sent).toHaveLength(1);
 await page.clock.fastForward(31_000);
 await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:10_000});
 expect(sent).toHaveLength(2);expect(await cell('A1',5)).toBe(-1);
 // Three 429s in a row pause the queue.
 await page.route('**/api/tracker/changes',limited,{times:3});
 await tap(page,'A2','Action');
 await page.clock.fastForward(3_000);await expect.poll(()=>sent.length).toBe(3);
 await page.clock.fastForward(61_000);await expect.poll(()=>sent.length).toBe(4);
 await page.clock.fastForward(61_000);await expect.poll(()=>sent.length).toBe(5);
 await expect(chip(page)).toHaveAttribute('data-state','paused');
});

test('DC-28: a 401 refreshes the sign-in once, then pauses with Sign in again; a 422 pauses with the server message',async({page})=>{
 const sent=batches(page);
 await load(page,F_PLAN(),'/?step=planning&category=a',{install:true});
 await page.route('**/api/tracker/changes',route=>json(route,401,{error:'Sign in again to use your tracker.',code:'signed_out'}),{times:2});
 await tap(page,'A1','Action');
 await page.clock.fastForward(3_000);await expect.poll(()=>sent.length).toBe(2);
 await expect(chip(page)).toHaveAttribute('data-state','paused');
 await expect(button(await panel(page),'Sign in again')).toBeVisible();await closePanel(page);
 await page.unrouteAll();
 const message="Your tracker's layout has changed. Check the Daily headings and the LifeBuckets tab.";
 await page.route('**/api/tracker/changes',route=>json(route,422,{error:message,code:'layout_changed'}),{times:1});
 await button(await panel(page),'Sync now').click();
 await expect.poll(()=>sent.length).toBe(3);
 await expect(page.getByRole('dialog',{name:'Sync'})).toContainText(message);
 await page.clock.fastForward(120_000);expect(sent).toHaveLength(3);
 await expect(lucket(page,'A1').locator('[data-waiting]')).toHaveCount(1);
});

test('DC-29 and GS-17: a trusted device keeps making marks offline, survives a reload, and sends them in one batch back online',async({browser},info)=>{
 await setTabs('owner',F_V21P());
 const channel=(info.project.use as {channel?:string}).channel;
 const context=await chromium.launchPersistentContext(info.outputPath('profile'),{headless:true,baseURL:BASE_URL,channel,...VIEW});
 try{
  let page=await context.newPage();await signIn(page);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await page.goto('/?step=planning&category=a');await loaded(page);
  await tap(page,'A5','Action');await tap(page,'A6','Action');
  await context.setOffline(true);
  await tap(page,'A7','Action');await tap(page,'A8','Action');await tap(page,'A0','Status');
  await expect(chip(page)).toHaveAttribute('data-state','offline');
  await page.reload();await shows(page,'planning');
  await expect(page.locator('[data-waiting]')).toHaveCount(5);
  await expect(page.getByText("You're offline. Your changes are kept on this device and go to your tracker when you're back. A dot marks each one.")).toBeVisible();
  await page.goto('/?step=thinking&item=A1');await shows(page,'thinking');
  await page.getByLabel("Today's engagement with Mind",{exact:true}).fill('Offline thoughts');
  await expect(chip(page)).toHaveText(/Offline · 6/);
  await button(page,'Skip the rest and see the list').click();
  await expect(button(page,'Start Do')).toHaveAttribute('aria-disabled','true');
  await page.close();
  await context.setOffline(false);
  page=await context.newPage();
  const sent=batches(page);
  await page.goto('/');await loaded(page);
  await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:15_000});
  expect(sent).toHaveLength(1);expect(sent[0].changes).toHaveLength(6);
  const tabs=(await report()).sheets[SHEET].tabs;
  expect(['A5','A6','A7','A8'].map(code=>tabs.Daily.find((r:any[])=>r[0]===code)[5])).toEqual([-1,-1,-1,-1]);
  expect(tabs.LifeBuckets[13]).toEqual(['A1','Offline thoughts']);
 }finally{await context.close()}
});

test('AC27: a device not marked trusted keeps no queue, makes no change offline, and sends its taps on leaving the app',async({page,context})=>{
 // A session-only sign-in ends at a reload, so every step is reached inside the app.
 const toPlanning=async()=>{await signIn(page,{trusted:false});await button(page,'Continue to A–G planning').click();await shows(page,'planning')};
 await setTabs('owner',F_PLAN());await toPlanning();
 await tap(page,'A1','Action');
 // A trusted device saves its queue as lifebuckets.queue.v1.{uid}, with its entries by Item ID; this one keeps no
 // queue and no tracker copy in any storage (10's R1, L2).
 const stored=await page.evaluate(()=>({keys:[...Object.keys(localStorage),...Object.keys(sessionStorage)],
  text:JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage})}));
 expect(stored.keys.filter(k=>k.startsWith('lifebuckets.queue.')||k.startsWith('lifebuckets.tracker-cache.'))).toEqual([]);
 for(const text of ['"entries"','"itemId":"A1"','"notSaved"','Mind'])expect(stored.text).not.toContain(text);
 // Leaving the app sends the batch at once, without waiting the 2 s.
 await page.goto('about:blank');
 await expect.poll(()=>cell('A1',5),{timeout:5_000}).toBe(-1);
 await toPlanning();
 await context.setOffline(true);
 await expect(page.getByText('LifeBuckets cannot reach the server. Check your connection and try again.')).toBeVisible();
 await expect(button(lucket(page,'A2'),/^Action for /)).toBeDisabled();
 await expect(page.locator('[data-waiting]')).toHaveCount(0);
});

test('R1 M1: a change made elsewhere while Close day sends the queue stops the close, shows the new counts, and the next tap closes',async({page})=>{
 const events:string[]=[];
 page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/tracker/cycle'))events.push(r.postDataJSON().event)});
 await load(page,F_CLOSE(),'/');await shows(page,'close');
 await page.route('**/api/tracker/changes',async route=>{
  // While the batch is on its way, another device turns Fasting's green square blue.
  await setTabs('owner',{Daily:base({A1:-2,A2:-1,A21:2,B1:2}),LifeBuckets:cycleTab('close')});await route.continue();
 },{times:1});
 await done(page,'A1').click();await done(page,'A2').click();
 await expect(page.locator('dl.tiles')).toHaveAttribute('aria-label','Planned 4, done 3, under control 1, not today 0, to resolve 0');
 await button(page,/^Close day, /).click();
 await expect(page.locator('dl.tiles')).toHaveAttribute('aria-label','Planned 4, done 4, under control 0, not today 0, to resolve 0');
 await shows(page,'close');
 expect(events).toEqual([]);
 await button(page,/^Close day, /).click();await shows(page,'closed');
 expect(events).toEqual(['close']);
});

test('R1 L3: while a refusal is unseen, the chip still shows how many changes wait',async({page})=>{
 await load(page,F_V21P(),'/?step=planning&category=a');
 await page.route('**/api/tracker/changes',async route=>{
  await setTabs('owner',{Daily:v21({A0:1,A1:2,A3:-1,A4:1}),LifeBuckets:cycleTab('plan')});await route.continue();
 },{times:1});
 await tap(page,'A1','Action');
 await expect(chip(page)).toHaveText(/1 not saved/,{timeout:10_000});
 await tap(page,'A5','Action');
 await expect(chip(page)).toHaveText(/1 not saved/);await expect(chip(page)).toHaveText(/1 waiting/);
 await expect(chip(page)).toHaveAttribute('aria-label',/1 change not saved/);
 await expect(chip(page)).toHaveAttribute('aria-label',/1 change waiting/);
});

test('R1 L4: Sync now after the third 429 still waits out the 60 s, and a phase move does not lift a pause',async({page})=>{
 const sent=batches(page);
 await load(page,F_PLAN(),'/?step=planning&category=a',{install:true});
 const limited=(route:Route)=>json(route,429,{error:'Too many requests. Wait a minute and try again.',code:'rate_limited'},{'Retry-After':'60'});
 await page.route('**/api/tracker/changes',limited,{times:3});
 await tap(page,'A1','Action');
 await page.clock.fastForward(3_000);await expect.poll(()=>sent.length).toBe(1);
 await page.clock.fastForward(61_000);await expect.poll(()=>sent.length).toBe(2);
 await page.clock.fastForward(61_000);await expect.poll(()=>sent.length).toBe(3);
 await expect(chip(page)).toHaveAttribute('data-state','paused');
 await button(await panel(page),'Sync now').click();await closePanel(page);
 await page.clock.fastForward(30_000);expect(sent).toHaveLength(3);
 await page.clock.fastForward(31_000);
 await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:10_000});
 expect(sent).toHaveLength(4);
 // A 422 pauses; Back to Feel, a phase move, sends nothing more and leaves the queue paused.
 await page.route('**/api/tracker/changes',route=>json(route,422,{error:"Your tracker's layout has changed. Check the Daily headings and the LifeBuckets tab.",code:'layout_changed'}),{times:1});
 await tap(page,'A2','Action');
 await page.clock.fastForward(3_000);await expect.poll(()=>sent.length).toBe(5);
 await expect(chip(page)).toHaveAttribute('data-state','paused');
 // Reached inside the app: a reload would reopen the app, which rightly resumes the queue (05's page 21).
 await button(page,'Overview, done').click();await shows(page,'overview');
 await button(page,'Back to Feel').click();await shows(page,'check-in');
 await page.clock.fastForward(30_000);
 expect(sent).toHaveLength(5);await expect(chip(page)).toHaveAttribute('data-state','paused');
});

test('R1 L5: back online, a batch refused whole still ends with a fresh read, so the page leaves its offline copy',async({browser},info)=>{
 // Sign-out and the read back online each wait up to 15 s for the queue, so this test gets more time.
 test.setTimeout(120_000);
 await setTabs('owner',F_V21P());
 const channel=(info.project.use as {channel?:string}).channel;
 const context=await chromium.launchPersistentContext(info.outputPath('profile'),{headless:true,baseURL:BASE_URL,channel,...VIEW});
 try{
  const page=await context.newPage();await signIn(page);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await page.goto('/?step=overview');await loaded(page);await shows(page,'overview');
  await context.setOffline(true);
  await page.goto('/?step=planning&category=a');await shows(page,'planning');
  await tap(page,'A5','Action');
  await expect(page.getByText(/^You're offline\./)).toBeVisible();
  // Meanwhile the day moves to Do elsewhere, and the batch will be refused whole.
  await setTabs('owner',{Daily:v21({A0:1,A1:-1,A3:-1,A4:1}),LifeBuckets:cycleTab('do')});
  await page.route('**/api/tracker/changes',route=>json(route,422,{error:"Your tracker's layout has changed. Check the Daily headings and the LifeBuckets tab.",code:'layout_changed'}));
  await context.setOffline(false);
  // The page reads the tracker once the batch hasn't saved within 15 s (client.ts).
  await expect(page.getByText(/^You're offline\./)).toHaveCount(0,{timeout:25_000});
  await shows(page,'do');
  await expect(chip(page)).toHaveAttribute('data-state','paused');
 }finally{await context.close()}
});

test('R1 L2: signing out sends the queue first, and asks before losing what it cannot send',async({page,context})=>{
 // Sign-out and the read back online each wait up to 15 s for the queue, so this test gets more time.
 test.setTimeout(120_000);
 await load(page,F_PLAN(),'/?step=planning&category=a');
 await tap(page,'A1','Action');
 // Online, sign-out waits for the batch: the change reaches the tracker before the session ends.
 await button(page,'Account').click();await page.locator('#account-panel').getByRole('button',{name:'Sign out',exact:true}).click();
 await expect(page.getByRole('button',{name:'Log in with your Google account'})).toBeVisible();
 expect(await cell('A1',5)).toBe(-1);
 // Offline, it can't send, so it asks; Stay signed in keeps the change, Sign out and lose it drops it.
 await signIn(page);await page.goto('/?step=planning&category=a');await loaded(page);
 await context.setOffline(true);
 await tap(page,'A2','Action');
 await button(page,'Account').click();await page.locator('#account-panel').getByRole('button',{name:'Sign out',exact:true}).click();
 // Sign-out first tries to send the queue for up to 15 s, then asks.
 await expect(page.getByText("1 change hasn't reached your tracker. Sign out and lose it?")).toBeVisible({timeout:25_000});
 await page.getByRole('button',{name:'Stay signed in',exact:true}).click();
 await expect(lucket(page,'A2').locator('[data-waiting]')).toHaveCount(1);
 const signOut=page.locator('#account-panel').getByRole('button',{name:'Sign out',exact:true});
 if(!await signOut.isVisible())await button(page,'Account').click();
 await signOut.click();
 await page.getByRole('button',{name:/^Sign out and lose/}).click();
 await expect(page.getByRole('button',{name:'Log in with your Google account'})).toBeVisible();
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('lifebuckets.queue.')))).toEqual([]);
 await context.setOffline(false);
 expect(await cell('A2',5)).toBeNull();
});
