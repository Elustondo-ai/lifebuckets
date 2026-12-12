import {test,expect,type Page,type Locator,type Browser} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,HEADER,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// GUI v2.1's guided day: DC-23 and DC-24 of the UI model's page 08, and GS-20 to GS-25 and GS-29 of GUI page 16, for
// S010-AC21 to AC26, AC30 and AC32. Setup follows GUI page 14: 375 x 812, the simulated Google, the owner account, the
// browser in UTC at noon of the real UTC date.
const SHEET='sim-owner-tracker-sheet';
const VIEW={timezoneId:'UTC',viewport:{width:375,height:812}};
test.use(VIEW);
const dayOf=(date:Date)=>date.toISOString().slice(0,10);
const TODAY=dayOf(new Date());
const YESTERDAY=(()=>{const date=new Date(TODAY+'T12:00:00Z');date.setUTCDate(date.getUTCDate()-1);return dayOf(date)})();
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Mood','Stress',
 'Motivation','Note','Reflections'];
function cycleTab(values:{day?:string;phase?:string;lastClosed?:string}={}){
 const cells=[values.day,values.phase,values.day?1:0,undefined,undefined,values.lastClosed];
 return LABELS.map((label,i)=>cells[i]===undefined?[label]:[label,cells[i]]);
}
const row=(item:string,category:string,bucket='',sub='',status:number|string|null=null,day:number|null=null,focus='')=>
 [item,category,bucket,sub,status,day,'','',focus,'','','',''];
/** F-BASE and F-FOUR (GUI page 14). */
function base(days:Record<string,number>={},focus:Record<string,string>={}){
 return [[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2),row('A2','A-Life','Body','',-1),row('A21','A-Life','Body','Fasting',1),
  row('B','B-Things'),row('B1','B-Things','Mastercard','',0),row('B2','B-Things','EmployInsurance','',-2,null,'Fill the report')]
  .map(r=>{const code=String(r[0]),next=[...r];if(code in days)next[5]=days[code];if(code in focus)next[8]=focus[code];return next});
}
const F_NEW=()=>({Daily:base(),LifeBuckets:cycleTab({lastClosed:YESTERDAY})});
const F_FOUR=()=>({Daily:base({A1:-2,A2:-1,A21:1,B1:2},{A1:'Call the bank'}),LifeBuckets:cycleTab({day:TODAY,phase:'do'})});
/** F-V21: v2.1's example A-Life, with names stored as DEV stores them ("A1-Mind"); F-V21P adds today's plan. */
const V21_BUCKETS:[string,string,number][]=[['A0','Awareness',-1],['A1','Mind',-2],['A2','Body',-1],['A3','We',-1],['A4','Home',-1],
 ['A5','Spirits',-1],['A6','Look',-1],['A7','LifeBuckets',-1],['A8','Rest',0]];
const V21_SUBS:[string,string,string,number][]=[['A21','A2','Fasting',-1],['A22','A2','Walk',1],['A23','A2','Yoga',1],
 ['A31','A3','Lelia',-2],['A34','A3','Family',-1]];
function v21(days:Record<string,number>={}){
 const daily:any[][]=[[...HEADER],row('A','A-Life')];
 for(const [code,name,status] of V21_BUCKETS){
  daily.push(row(code,'A-Life',code+'-'+name,'',status,days[code]??null));
  for(const [sub,parent,subName,subStatus] of V21_SUBS)if(parent===code)daily.push(row(sub,'A-Life',code+'-'+name,sub+'-'+subName,subStatus,days[sub]??null));
 }
 return daily;
}
const F_V21=()=>({Daily:v21(),LifeBuckets:cycleTab({day:TODAY,phase:'plan'})});
const F_V21P=()=>({Daily:v21({A0:1,A1:-1,A3:-1,A4:1,A21:-1,A22:1,A34:1}),LifeBuckets:cycleTab({day:TODAY,phase:'plan'})});
const screen=(page:Page)=>page.locator('.cycle-screen');
const button=(page:Page|Locator,name:string|RegExp)=>page.getByRole('button',typeof name==='string'?{name,exact:true}:{name});
const lucket=(page:Page,code:string)=>page.locator('.lucket-row[data-code="'+code+'"]');
const loaded=(page:Page)=>expect(page.getByText(/^Tracker loaded /)).toBeVisible();
const tracker=async()=>(await report()).sheets[SHEET].tabs;
const cycleWrites=async()=>((await report()).writes as any[]).filter(w=>w.range==='LifeBuckets!A1:B13').length;
async function shows(page:Page,name:string){await expect(screen(page)).toHaveAttribute('data-screen',name)}
function events(page:Page){
 const sent:any[]=[];
 page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/tracker/cycle'))sent.push(r.postDataJSON())});
 return sent;
}
function batches(page:Page){
 const sent:any[][]=[];
 page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/tracker/changes'))sent.push(r.postDataJSON().changes)});
 return sent;
}
async function signIn(page:Page){
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
}
async function load(page:Page,tabs:{Daily:any[][];LifeBuckets:any[][]},path='/'){
 await setTabs('owner',tabs);await signIn(page);
 if(path!=='/'){await page.goto(path);await loaded(page)}
}
async function device(browser:Browser){
 const context=await browser.newContext(VIEW),page=await context.newPage();
 await signIn(page);
 return {context,page};
}
async function expandAll(page:Page){
 for(let toggle=page.locator('.cycle-screen [aria-expanded="false"]').first();await toggle.count();toggle=page.locator('.cycle-screen [aria-expanded="false"]').first())
  await toggle.click();
}
const params=(page:Page)=>new URL(page.url()).searchParams;
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('DC-23: Open today shows Awareness, read-only; the step to Feel and a reload write nothing, and keep the step',async({page,browser})=>{
 await load(page,F_NEW());
 await page.getByRole('button',{name:/^Open today/}).click();await shows(page,'awareness');
 await expect(page.getByRole('heading',{level:2,name:'What should I know about today?'})).toBeVisible();
 await expect(page.getByText('2 areas have a red status.')).toBeVisible();
 const card=page.getByRole('region',{name:'In poor condition now'});
 await expect(card).toContainText('A-Life');await expect(card).toContainText('B-Things');
 await button(page,'Show the 2 red areas').click();
 // The first category group starts open and the others closed (GUI page 17).
 await expect(lucket(page,'A1')).toBeVisible();await expect(lucket(page,'B2')).toBeHidden();
 await button(page,'B-Things, 1 red').click();await expect(lucket(page,'B2')).toBeVisible();
 await expect(lucket(page,'A1')).toContainText('No reason recorded');
 await expect(button(page,/^(Status|Action) for /)).toHaveCount(0);
 const writes=await cycleWrites();
 await button(page,'Back to the summary').first().click();
 await button(page,'Continue to Feel').click();await shows(page,'check-in');
 expect(params(page).get('step')).toBe('check-in');
 await page.reload();await loaded(page);await shows(page,'check-in');
 expect(await cycleWrites()).toBe(writes);
 const second=await device(browser);
 try{await shows(second.page,'awareness')}finally{await second.context.close()}
});

test('DC-24 and GS-21: a chain of views returns one step at a time, to Do at the same scroll, and writes nothing',async({page})=>{
 await load(page,F_FOUR());await shows(page,'do');
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 const scrolled=await page.evaluate(()=>window.scrollY);
 const before=(await report()).writes.length;
 await button(page,"Open A2 Body's page").click();await shows(page,'workspace');
 await expect(page.getByText('‹ A2 Body').first()).toBeVisible();
 await expect(button(page,'‹ Return to Do')).toBeVisible();
 await expect(button(page,'Go to Close')).toHaveCount(0);
 await expect(page.getByRole('heading',{level:3,name:'Within Body'})).toBeVisible();
 await button(page,"Open A21 Fasting's page").click();await shows(page,'workspace');
 await expect(page.getByText('‹ A21 Fasting').first()).toBeVisible();
 await button(page,/^‹ Return to /).click();await shows(page,'workspace');
 await expect(page.getByText('‹ A2 Body').first()).toBeVisible();
 await button(page,'‹ Return to Do').click();await shows(page,'do');
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(scrolled);
 // A link to a step of another phase opens it as a view; with nothing behind it, Return goes to the stored phase.
 await page.goto('/?step=planning&category=a');await loaded(page);
 await expect(button(page,'‹ Return to Do')).toBeVisible();
 await expect(button(page,/^Next: /)).toHaveCount(0);
 await button(page,'‹ Return to Do').click();await shows(page,'do');
 expect((await report()).writes.length).toBe(before);
});

test('GS-20: Feel offers four sliders that start unset, set at 5, move by arrow keys and clear',async({page})=>{
 const cycle=events(page);
 await load(page,F_NEW());
 await page.getByRole('button',{name:/^Open today/}).click();
 await button(page,'Continue to Feel').click();await shows(page,'check-in');
 await expect(page.getByRole('heading',{level:2,name:'How am I arriving today?'})).toBeVisible();
 await button(page,'Energy, not set').click();
 const energy=page.getByRole('slider',{name:'Energy'});
 await expect(energy).toHaveAttribute('aria-valuetext','5 of 10');await expect(energy).toBeFocused();
 await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');
 await expect(energy).toHaveAttribute('aria-valuetext','7 of 10');
 await button(page,'Mood, not set').click();await expect(page.getByRole('slider',{name:'Mood'})).toBeVisible();
 await button(page,'Clear Mood').click();await expect(button(page,'Mood, not set')).toBeFocused();
 await button(page,'Start planning').click();await shows(page,'overview');
 expect(cycle.at(-1)).toMatchObject({event:'next',checkIn:{energy:7,mood:null,stress:null,motivation:null,note:null}});
 expect((await tracker()).LifeBuckets.slice(7,12).map((r:any[])=>r[1]??null)).toEqual([7,null,null,null,null]);
});

test('GS-22: detailed thinking lists the selected buckets in tracker order, keeps its step on reload, and other devices start Plan',async({page,browser})=>{
 await load(page,F_V21P(),'/?step=planning&category=g');
 await button(page,'Continue: Detailed thinking').click();await shows(page,'thinking');
 await expect(page.getByRole('heading',{level:2,name:'Your 7 selected buckets'})).toBeVisible();
 const order=['A0 Awareness','A1 Mind','A21 Fasting','A22 Walk','A3 We','A34 Family','A4 Home'];
 for(const [i,name] of order.entries())await expect(button(page,'Go to '+name+', '+(i+1)+' of 7')).toBeVisible();
 await expect(page.getByText('A2 Body · not selected, so not visited')).toBeVisible();
 await button(page,'Start: A0 Awareness').click();
 await button(page,/^Next: /).click();await button(page,/^Next: /).click();
 await expect(page.getByText('Selected bucket 3 of 7')).toBeVisible();
 const crumb='A-Life › A2 Body › A21 Fasting · Body isn\'t selected, so Fasting comes in its place';
 await expect(page.getByText(crumb)).toBeVisible();
 expect(params(page).get('item')).toBe('A21');
 await page.reload();await loaded(page);await shows(page,'thinking');
 await expect(page.getByText(crumb)).toBeVisible();
 const second=await device(browser);
 try{await shows(second.page,'overview')}finally{await second.context.close()}
});

test('GS-23: a reflection changes no color; Done for today writes blue and the circle stays as it was (AC24, AC30)',async({page})=>{
 const sent=batches(page);
 await load(page,F_V21P(),'/?step=thinking&item=A1');await shows(page,'thinking');
 await page.getByLabel("Today's engagement with Mind",{exact:true}).fill('Wrote a page');
 await button(page,/^Next: /).click();await button(page,'‹ Previous').click();
 await expect(button(lucket(page,'A1'),/^Action for Mind: yellow/)).toBeVisible();
 await expect(page.getByLabel("Today's engagement with Mind",{exact:true})).toHaveValue('Wrote a page');
 await page.getByRole('radiogroup',{name:'For today, Mind'}).getByRole('radio',{name:'Done for today',exact:true}).click();
 await expect(button(lucket(page,'A1'),'Action for Mind: blue, done.')).toBeVisible();
 await expect(page.getByText(/Status stays red/)).toBeVisible();
 await expect(page.locator('.sync-chip')).toHaveAttribute('data-state','saved',{timeout:15_000});
 const changes=sent.flat();
 expect(changes.filter(c=>c.field==='status')).toEqual([]);
 expect(changes.filter(c=>c.field==='day')).toEqual([{itemId:'A1',field:'day',from:'yellow',to:'blue',openDay:TODAY}]);
 expect(changes.filter(c=>c.field==='reflection').at(-1)).toMatchObject({itemId:'A1',to:'Wrote a page'});
 const tabs=await tracker();
 expect(tabs.LifeBuckets[13]).toEqual(['A1','Wrote a page']);
 expect(tabs.Daily.find((r:any[])=>r[0]==='A1').slice(4,6)).toEqual([-2,2]);
 await button(lucket(page,'A1'),"Open A1 Mind's page").or(button(page,"Open A1 Mind's page")).first().click();await shows(page,'workspace');
 await expect(page.getByText("Done today. Mind's condition is still red: today's work doesn't change it.")).toBeVisible();
});

test('GS-24: A · Life shows its nine pairs at 375 px on the overview and in the tree',async({page})=>{
 await load(page,F_V21P());await shows(page,'overview');
 const life=page.locator('.cycle-screen .category-row').first();
 await expect(life.locator('.pair')).toHaveCount(9);
 await expect(life).toContainText('7 planned');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
 await page.goto('/?view=tree');await loaded(page);await shows(page,'tree');
 await expect(page.locator('.cycle-screen .category-row').first().locator('.pair')).toHaveCount(9);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('GS-25: names drop their repeated code on screen only',async({page})=>{
 await load(page,F_V21(),'/?step=planning&category=a');
 await expect(lucket(page,'A1')).toContainText('A1');await expect(lucket(page,'A1')).toContainText('Mind');
 await expect(screen(page)).not.toContainText('A1-Mind');
 await page.goto('/?view=tree');await loaded(page);await expandAll(page);
 await expect(screen(page)).not.toContainText('A1-Mind');await expect(screen(page)).not.toContainText('A21-Fasting');
 await button(page,"Open A1 Mind's page").click();await shows(page,'workspace');
 await expect(page.getByText('‹ A1 Mind').first()).toBeVisible();
 expect((await tracker()).Daily.find((r:any[])=>r[0]==='A1')[2]).toBe('A1-Mind');
});

test('GS-29: Undo opening shows only while the day has no marks',async({page})=>{
 const cycle=events(page),sent=batches(page);
 await load(page,F_NEW());
 await page.getByRole('button',{name:/^Open today/}).click();await shows(page,'awareness');
 await button(page,'Undo opening; today will not be open').click();await shows(page,'new-day');
 await page.getByRole('button',{name:/^Open today/}).click();await shows(page,'awareness');
 await button(page,'Continue to Feel').click();await button(page,'Start planning').click();await shows(page,'overview');
 await button(page,'Continue to A–G planning').click();await shows(page,'planning');
 await button(lucket(page,'A1'),/^Action for Mind: white/).click();
 await expect(page.locator('.sync-chip')).toHaveAttribute('data-state','saved',{timeout:10_000});
 await button(page,'Go back to Opening').click();await shows(page,'awareness');
 await expect(button(page,/^Undo opening/)).toHaveCount(0);
 expect(cycle.map(e=>e.event)).toEqual(['open','cancel','open','next','back']);
 expect(cycle.at(-1).to).toBe('feel');
 expect(sent.flat()).toEqual([{itemId:'A1',field:'day',from:'white',to:'yellow',openDay:TODAY}]);
});

test('R1 M2: a step taken inside a view keeps the view and its Return, to the screen and scroll it came from',async({page})=>{
 const menu=async(item:RegExp)=>{await button(page,'Menu').click();await page.getByRole('dialog',{name:'Menu'}).getByRole('button',{name:item}).click()};
 // From a thinking step, Awareness opens as a view; its drill-down is a step inside that view.
 await load(page,F_V21P(),'/?step=thinking&item=A1');await shows(page,'thinking');
 await menu(/^Awareness/);await shows(page,'awareness');
 await button(page,/^Show the \d+ red areas$/).click();
 await button(page,'‹ Return to Detailed thinking').click();await shows(page,'thinking');
 expect(params(page).get('item')).toBe('A1');
 // From Do, A to G opens as a view; a category tab is a step inside it.
 await setTabs('owner',F_FOUR());await page.goto('/');await loaded(page);await shows(page,'do');
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 const scrolled=await page.evaluate(()=>window.scrollY);
 await menu(/^Daily planning A–G/);await shows(page,'planning');
 await button(page,'B-Things').click();await expect(screen(page)).toHaveAttribute('data-category','b');
 await expect(button(page,'‹ Return to Do')).toBeVisible();
 await button(page,'‹ Return to Do').click();await shows(page,'do');
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(scrolled);
});

test('R1 L1: the tree view shows the color key, as the overview and A to G do',async({page})=>{
 await load(page,F_V21P(),'/?view=tree');await shows(page,'tree');
 const key=page.getByRole('list',{name:'Color key'});
 await expect(key).toBeVisible();
 for(const word of ['not planned','warning','under control','done','bad if missed'])await expect(key).toContainText(word);
});

test('DC-30: a reflection reaches a second device, and a refused one keeps its text, marked Not saved',async({page,browser})=>{
 await load(page,F_V21P(),'/?step=thinking&item=A1');
 const field=page.getByLabel("Today's engagement with Mind",{exact:true});
 await field.fill('Wrote a page');
 await expect(page.locator('.sync-chip')).toHaveAttribute('data-state','saved',{timeout:15_000});
 const second=await device(browser);
 try{
  await second.page.goto('/?step=thinking&item=A1');await loaded(second.page);
  await expect(second.page.getByLabel("Today's engagement with Mind",{exact:true})).toHaveValue('Wrote a page');
 }finally{await second.context.close()}
 // Another device changes the text before this batch lands, so this change is refused.
 await page.route('**/api/tracker/changes',async route=>{
  await setTabs('owner',{Daily:F_V21P().Daily,LifeBuckets:[...cycleTab({day:TODAY,phase:'plan'}),['A1','Changed elsewhere']]});
  await route.continue();
 },{times:1});
 await field.fill('Wrote two pages');
 await expect(page.getByRole('alert').filter({hasText:'Not saved: your tracker no longer takes this reflection.'})).toBeVisible({timeout:15_000});
 await expect(field).toHaveValue('Wrote two pages');
 await expect(button(page,'Keep mine')).toBeVisible();await expect(button(page,'Discard')).toBeVisible();
 expect((await tracker()).LifeBuckets[13]).toEqual(['A1','Changed elsewhere']);
});
