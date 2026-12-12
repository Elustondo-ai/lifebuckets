import {test,expect,type Page,type Locator} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,HEADER,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// GUI pages 15 and 16 for v2.1: GS-01, GS-02, GS-04 to GS-14 and GS-28 (GS-03 is a unit test in app/data/model.test.ts;
// the queue's GS-15 to GS-19 are in queue.spec.ts, and v2.1's new screens in guided.spec.ts). Fixtures and setup follow
// GUI page 14: 375 x 812, the simulated Google, the owner account, the browser in UTC at noon of the real UTC date.
const SHEET='sim-owner-tracker-sheet';
test.use({timezoneId:'UTC',viewport:{width:375,height:812}});
const dayOf=(date:Date)=>date.toISOString().slice(0,10);
const TODAY=dayOf(new Date());
const YESTERDAY=(()=>{const date=new Date(TODAY+'T12:00:00Z');date.setUTCDate(date.getUTCDate()-1);return dayOf(date)})();
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Mood','Stress',
 'Motivation','Note','Reflections'];
function cycleTab(values:{day?:string;phase?:string;lastClosed?:string;closedAt?:string}={}){
 const cells=[values.day,values.phase,values.day?1:0,undefined,undefined,values.lastClosed,values.closedAt];
 return LABELS.map((label,i)=>cells[i]===undefined?[label]:[label,cells[i]]);
}
const row=(item:string,category:string,bucket='',sub='',status:number|string|null=null,day:number|null=null,focus='')=>
 [item,category,bucket,sub,status,day,'','',focus,'','','',''];
type Change={status?:number|string;day?:number;focus?:string};
/** F-BASE, with changes by Item ID. Sheet rows: A 2, A1 3, A2 4, A21 5, B 6, B1 7, B2 8. */
function base(changes:Record<string,Change>={}){
 return [[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2),row('A2','A-Life','Body','',-1),row('A21','A-Life','Body','Fasting',1),
  row('B','B-Things'),row('B1','B-Things','Mastercard','',0),row('B2','B-Things','EmployInsurance','',-2,null,'Fill the report')].map(r=>{
  const c=changes[r[0] as string];if(!c)return r;
  const next=[...r];if(c.status!==undefined)next[4]=c.status;if(c.day!==undefined)next[5]=c.day;if(c.focus!==undefined)next[8]=c.focus;return next;
 });
}
const F_NEW=()=>({Daily:base(),LifeBuckets:cycleTab({lastClosed:YESTERDAY})});
const F_PLAN=()=>({Daily:base(),LifeBuckets:cycleTab({day:TODAY,phase:'plan'})});
const F_MARKS=()=>({Daily:base({A1:{day:2},B1:{status:'x'}}),LifeBuckets:cycleTab({day:TODAY,phase:'plan'})});
const fourRows=()=>base({A1:{day:-2,focus:'Call the bank'},A2:{day:-1},A21:{day:1},B1:{day:2}});
const F_FOUR=()=>({Daily:fourRows(),LifeBuckets:cycleTab({day:TODAY,phase:'do'})});
function F_RED30(){
 const daily:any[][]=[[...HEADER],row('R','R-Red')];
 for(let n=1;n<=30;n++)daily.push(row('R'+String(n).padStart(2,'0'),'R-Red','Red '+n,'',-2));
 daily.push(row('S','S-Other'));
 for(let n=1;n<=5;n++)daily.push(row('S0'+n,'S-Other','Other '+n,'',1));
 return {Daily:daily,LifeBuckets:cycleTab({day:TODAY,phase:'feel'})};
}
const screen=(page:Page)=>page.locator('.cycle-screen');
const chip=(page:Page)=>page.locator('.sync-chip');
const button=(page:Page|Locator,name:string|RegExp)=>page.getByRole('button',typeof name==='string'?{name,exact:true}:{name});
const lucket=(page:Page,code:string)=>page.locator('.lucket-row[data-code="'+code+'"]');
const codes=(page:Page)=>page.locator('.lucket-row[data-code]').evaluateAll(n=>n.filter(e=>(e as HTMLElement).offsetParent).map(e=>e.getAttribute('data-code')));
const cell=async(code:string,column:number)=>((await report()).sheets[SHEET].tabs.Daily.find((r:any[])=>r[0]===code)??[])[column]??null;
const loaded=(page:Page)=>expect(page.getByText(/^Tracker loaded /)).toBeVisible();
async function shows(page:Page,name:string){await expect(screen(page)).toHaveAttribute('data-screen',name)}
/** Every batch the page sends to POST /api/tracker/changes, as its list of changes. */
function batches(page:Page){
 const sent:any[][]=[];
 page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/tracker/changes'))sent.push(r.postDataJSON().changes)});
 return sent;
}
/** Every cycle event the page sends, as its body. */
function events(page:Page){
 const sent:any[]=[];
 page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/tracker/cycle'))sent.push(r.postDataJSON())});
 return sent;
}
async function load(page:Page,tabs:{Daily:any[][];LifeBuckets:any[][]},path='/'){
 await setTabs('owner',tabs);
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
 if(path!=='/'){await page.goto(path);await loaded(page)}
}
/** Opens every collapsed category and parent in the tree view. */
async function expandAll(page:Page){
 for(let toggle=page.locator('.cycle-screen [aria-expanded="false"]').first();await toggle.count();toggle=page.locator('.cycle-screen [aria-expanded="false"]').first())
  await toggle.click();
}
async function longPress(page:Page,target:Locator){
 // Centered first, so neither sticky bar covers the mark under the pointer.
 await target.evaluate(n=>n.scrollIntoView({block:'center'}));
 const box=(await target.boundingBox())!;
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await page.mouse.down();await page.waitForTimeout(650);await page.mouse.up();
}
const heading=(page:Page,name:string)=>page.getByRole('heading',{level:2,name});
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('GS-01: a tap on a white square shows yellow at once with a dot, then the batch saves it',async({page})=>{
 const sent=batches(page);
 await load(page,F_PLAN(),'/?step=planning&category=a');await shows(page,'planning');
 await button(lucket(page,'A1'),/^Action for Mind: white/).click();
 // While it waits, the name adds ", not yet saved" (GUI page 02, state 3).
 await expect(button(lucket(page,'A1'),'Action for Mind: yellow, warning, not yet saved. Tap for green.')).toBeVisible();
 await expect(lucket(page,'A1').locator('[data-waiting]')).toHaveCount(1);
 await expect(heading(page,'A · Life, 1 of 2, 1 planned')).toBeVisible();
 await expect(chip(page)).toHaveText(/1 waiting/);
 await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:10_000});
 await expect(chip(page)).toHaveText(/Saved/);
 await expect(lucket(page,'A1').locator('[data-waiting]')).toHaveCount(0);
 expect(sent).toEqual([[{itemId:'A1',field:'day',from:'white',to:'yellow',openDay:TODAY}]]);
 expect(await cell('A1',5)).toBe(-1);
});

test('GS-02: a tap on a red circle asks for yellow and plans nothing',async({page})=>{
 const sent=batches(page);
 await load(page,F_PLAN(),'/?step=planning&category=a');
 await button(lucket(page,'A1'),'Status for Mind: red. Tap for yellow.').click();
 await expect(button(lucket(page,'A1'),'Status for Mind: yellow. Tap for green.')).toBeVisible();
 await expect(heading(page,'A · Life, 1 of 2, 0 planned')).toBeVisible();
 await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:10_000});
 expect(sent).toEqual([[{itemId:'A1',field:'status',from:'red',to:'yellow'}]]);
 expect(await cell('A1',4)).toBe(-1);
});

test('GS-04: two taps within 2 s merge into one change, sent once',async({page})=>{
 const sent=batches(page);
 await load(page,F_PLAN(),'/?step=planning&category=a');
 await page.route('**/api/tracker/changes',async route=>{await new Promise(r=>setTimeout(r,2000));await route.continue()});
 await button(lucket(page,'A2'),/^Action for Body: white/).click();
 await expect(button(lucket(page,'A2'),/^Action for Body: yellow/)).toBeVisible();
 await button(lucket(page,'A2'),/^Action for Body: yellow/).click();
 await expect(button(lucket(page,'A2'),/^Action for Body: green/)).toBeVisible();
 await expect(lucket(page,'A2').locator('[data-waiting]')).toHaveCount(1);
 await expect(chip(page)).toHaveText(/1 waiting/);
 await expect(chip(page)).toHaveText(/Syncing 1…/,{timeout:10_000});
 await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:10_000});
 expect(sent).toEqual([[{itemId:'A2',field:'day',from:'white',to:'green',openDay:TODAY}]]);
 expect(await cell('A2',5)).toBe(1);
});

test('GS-05: blue and unknown marks send nothing',async({page})=>{
 const sent=batches(page);
 await load(page,F_MARKS(),'/?view=tree');await shows(page,'tree');await expandAll(page);
 await button(lucket(page,'A1'),'Action for Mind: blue, done.').click();
 // Playwright won't click an aria-disabled control, so the click goes to the unknown circle directly.
 await button(lucket(page,'B1'),/^Status for Mastercard: unknown/).dispatchEvent('click');
 await page.waitForTimeout(3000);
 await expect(button(lucket(page,'A1'),'Action for Mind: blue, done.')).toBeVisible();
 await expect(page.locator('[data-waiting]')).toHaveCount(0);
 await expect(chip(page)).toHaveAttribute('data-state','saved');
 expect(sent).toEqual([]);
});

test('GS-06: a long press, Shift+Enter and "More colors" each open the palette with all five colors',async({page})=>{
 const sent=batches(page);
 await load(page,F_PLAN(),'/?view=tree');await expandAll(page);
 const dialog=page.getByRole('dialog'),colors=['Blue','Green','White','Yellow','Red'];
 await longPress(page,button(lucket(page,'A21'),/^Action for Fasting: white/));
 await expect(dialog.getByRole('heading')).toHaveText('Action today · Fasting');
 expect((await dialog.locator('.color-choices button').allTextContents()).map(t=>t.replace('✓',''))).toEqual(colors);
 await button(dialog,'Red').click();await expect(dialog).toHaveCount(0);
 await expect(button(lucket(page,'A21'),'Action for Fasting: red, bad if missed, not yet saved. Tap for yellow.')).toBeVisible();
 await expect(lucket(page,'A21').locator('[data-waiting]')).toHaveCount(1);
 await button(lucket(page,'A2'),/^Action for Body: white/).focus();await page.keyboard.press('Shift+Enter');
 await expect(dialog.getByRole('heading')).toHaveText('Action today · Body');
 await button(dialog,'Cancel').click();await expect(dialog).toHaveCount(0);
 await button(page,'More colors, status for EmployInsurance').focus();await page.keyboard.press('Enter');
 await expect(dialog.getByRole('heading')).toHaveText('Status · EmployInsurance');
 expect((await dialog.locator('.color-choices button').allTextContents()).map(t=>t.replace('✓',''))).toEqual(colors);
 await button(dialog,'Cancel').click();
 await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:10_000});
 expect(sent).toEqual([[{itemId:'A21',field:'day',from:'white',to:'red',openDay:TODAY}]]);
});

test('GS-07: every mark, row, toggle and Done button has a tap area of at least 44 x 44 px, and nothing scrolls sideways',async({page},info)=>{
 const boxes=(locator:Locator)=>locator.evaluateAll(nodes=>nodes.filter(n=>(n as HTMLElement).offsetParent).map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));
 const check=async(name:string,expected?:number)=>{
  const marks=await boxes(page.locator('.cycle-screen .color-trigger, .cycle-screen .category-row, .cycle-screen [aria-expanded]'));
  if(expected!==undefined)expect(marks.length).toBeGreaterThanOrEqual(expected);
  for(const m of marks)expect(Math.min(m.w,m.h),name).toBeGreaterThanOrEqual(44);
  const triggers=await boxes(page.locator('.cycle-screen .color-trigger'));
  for(const [i,a] of triggers.entries())for(const c of triggers.slice(i+1))
   expect(Math.max(0,Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x))*Math.max(0,Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y)),name).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth),name).toBeLessThanOrEqual(375);
  await page.screenshot({path:info.outputPath(name+'-375.png'),fullPage:true});
 };
 await load(page,F_PLAN());await shows(page,'overview');await check('overview');
 for(const category of ['a','b']){await page.goto('/?step=planning&category='+category);await loaded(page);await check('planning-'+category,4)}
 await page.goto('/?view=tree');await loaded(page);await expandAll(page);await check('tree',10);
 await setTabs('owner',F_FOUR());await page.goto('/');await loaded(page);await shows(page,'do');await check('do');
 const done=await boxes(button(page,/^Mark .* done$/));
 expect(done.length).toBe(3);
 for(const d of done){expect(d.w).toBeGreaterThanOrEqual(72);expect(d.h).toBeGreaterThanOrEqual(44)}
});

test('GS-08: after Open today come Awareness, Feel with four unset sliders, then a white overview and A to G at A',async({page})=>{
 const cycle=events(page);
 await load(page,F_NEW());
 await page.getByRole('button',{name:/^Open today/}).click();await shows(page,'awareness');
 await button(page,'Continue to Feel').click();await shows(page,'check-in');
 for(const name of ['Energy','Mood','Stress','Motivation'])await expect(button(page,name+', not set')).toBeVisible();
 await button(page,'Start planning').click();await shows(page,'overview');
 await expect(page.locator('.cycle-screen .category-row')).toHaveCount(2);
 await expect(page.locator('.lucket-row')).toHaveCount(0);
 await expect(page.locator('.cycle-screen .pair .square')).not.toHaveCount(0);
 await expect(page.locator('.cycle-screen .pair .square:not(.white)')).toHaveCount(0);
 await expect(page.getByText('Nothing planned yet. Tap a category to start planning there.')).toBeVisible();
 await button(page,'Continue to A–G planning').click();await shows(page,'planning');
 await expect(screen(page)).toHaveAttribute('data-category','a');
 expect(await codes(page)).toEqual(['A1','A2']);
 await expect(lucket(page,'A2')).toContainText('0 of 1 planned ›');
 expect(cycle.map(e=>e.event)).toEqual(['open','next']);
 expect(cycle[1].checkIn).toEqual({energy:null,mood:null,stress:null,motivation:null,note:null});
 expect((await report()).writes.filter((w:any)=>w.op==='batchUpdate')).toEqual([]);
});

test('GS-09: the planned counts follow each tap, on A to G and on the overview',async({page})=>{
 await load(page,F_PLAN(),'/?step=planning&category=a');
 await button(lucket(page,'A1'),/^Action for Mind: white/).click();
 await expect(heading(page,'A · Life, 1 of 2, 1 planned')).toBeVisible();
 await button(lucket(page,'A2'),/^Action for Body: white/).click();
 await button(lucket(page,'A2'),/^Action for Body: yellow/).click();
 await expect(heading(page,'A · Life, 1 of 2, 2 planned')).toBeVisible();
 await button(page,'Next: B · Things').click();await expect(screen(page)).toHaveAttribute('data-category','b');
 await longPress(page,button(lucket(page,'B2'),/^Action for EmployInsurance: white/));
 await button(page.getByRole('dialog'),'Red').click();
 await expect(heading(page,'B · Things, 2 of 2, 1 planned')).toBeVisible();
 await page.goto('/?step=overview');await loaded(page);await shows(page,'overview');
 const line=page.getByRole('status').filter({hasText:'planned today'});
 await expect(line).toContainText('3 planned today.');
 await expect(line).toContainText('1 red · 1 yellow · 1 green');
 await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:15_000});
 expect([await cell('A1',5),await cell('A2',5),await cell('B2',5)]).toEqual([-1,1,-2]);
});

test('GS-10: with nothing planned, thinking says so, and Do then says to go back to Plan',async({page})=>{
 const cycle=events(page);
 await load(page,F_PLAN());await shows(page,'overview');
 await button(page,'Continue to A–G planning').click();
 // F-PLAN holds two categories, so B is the last and offers Continue: Detailed thinking, as G does in a full tracker.
 await button(page,'Next: B · Things').click();await expect(screen(page)).toHaveAttribute('data-category','b');
 await button(page,'Continue: Detailed thinking').click();await shows(page,'thinking');
 await expect(page.getByText('Nothing is selected for today.')).toBeVisible();
 await button(page,'Start Do').click();await shows(page,'do');
 await expect(page.getByText('Nothing is planned for today.')).toBeVisible();
 await expect(page.getByText('Go back to Plan to choose.')).toBeVisible();
 expect(cycle.map(e=>[e.event,e.shown.phase])).toEqual([['next','plan']]);
});

test('GS-11: Awareness counts all 30 reds and its drill-down lists every one, read-only',async({page})=>{
 await load(page,F_RED30());await shows(page,'awareness');
 await expect(page.getByText('30 areas have a red status.')).toBeVisible();
 const card=page.getByRole('region',{name:'In poor condition now'});
 await expect(card).toContainText('R-Red');await expect(card).not.toContainText('S-Other');
 await button(page,'Show the 30 red areas').click();
 const expected=Array.from({length:30},(_,i)=>'R'+String(i+1).padStart(2,'0'));
 expect(await codes(page)).toEqual(expected);
 await expect(page.getByText(/more/i)).toHaveCount(0);
 await expect(button(page,/^(Status|Action) for /)).toHaveCount(0);
});

test('GS-12: Do lists only the four colored luckets in map order, with progress and Current Focus',async({page})=>{
 await load(page,F_FOUR());await shows(page,'do');
 expect(await codes(page)).toEqual(['A1','A2','A21','B1']);
 await expect(page.getByRole('progressbar',{name:'Done today'})).toHaveAttribute('aria-valuenow','1');
 await expect(page.getByText('1 of 4 done')).toBeVisible();
 await expect(lucket(page,'B1')).toContainText('✓ Done');
 await expect(lucket(page,'A1')).toContainText('Call the bank');
 for(const name of ['A1 Mind','A2 Body','A21 Fasting','B1 Mastercard'])await expect(button(page,'Open '+name+"'s page")).toBeVisible();
});

test('GS-13: Done writes blue at once, and the progress follows',async({page})=>{
 const sent=batches(page);
 await load(page,F_FOUR());await shows(page,'do');
 await button(page,'Mark A1 Mind done').click();await expect(page.getByText('2 of 4 done')).toBeVisible();
 await button(page,'Mark A2 Body done').click();await expect(page.getByText('3 of 4 done')).toBeVisible();
 await button(page,'Mark A21 Fasting done').click();
 await expect(page.getByText('4 of 4 done · everything planned is done')).toBeVisible();
 await expect(page.locator('.sync-chip')).toHaveAttribute('data-state','saved',{timeout:15_000});
 expect(sent.length).toBeLessThanOrEqual(2);
 expect(sent.flat().map(c=>[c.itemId,c.field,c.to])).toEqual([['A1','day','blue'],['A2','day','blue'],['A21','day','blue']]);
 expect([await cell('A1',5),await cell('A2',5),await cell('A21',5),await cell('B2',5)]).toEqual([2,2,2,null]);
});

test('GS-14: each phase lists only its rows; the tree is a view, read-only outside Plan, and absent without a day',async({page})=>{
 const at=async(lifebuckets:any[][],name:string)=>{await setTabs('owner',{Daily:fourRows(),LifeBuckets:lifebuckets});await page.goto('/');await loaded(page);await shows(page,name)};
 const menuHasTree=async()=>{await button(page,'Menu').click();const has=await page.getByRole('dialog',{name:'Menu'}).getByText('LifeBuckets tree').count();await page.keyboard.press('Escape');return has>0};
 await load(page,{Daily:fourRows(),LifeBuckets:cycleTab({lastClosed:YESTERDAY})});await shows(page,'new-day');
 expect(await codes(page)).toEqual([]);expect(await menuHasTree()).toBe(false);
 await at(cycleTab({day:TODAY,phase:'feel'}),'awareness');
 await button(page,'Show the 2 red areas').click();await expandAll(page);expect(await codes(page)).toEqual(['A1','B2']);
 await page.goto('/?view=tree');await loaded(page);await shows(page,'tree');await expandAll(page);
 expect(await codes(page)).toEqual(['A1','A2','A21','B1','B2']);await expect(button(page,/^(Status|Action) for /)).toHaveCount(0);
 await at(cycleTab({day:TODAY,phase:'plan'}),'overview');
 await button(page,'Menu').click();await page.getByRole('dialog',{name:'Menu'}).getByRole('button',{name:/LifeBuckets tree/}).click();
 await shows(page,'tree');await expandAll(page);
 expect(await codes(page)).toEqual(['A1','A2','A21','B1','B2']);
 await expect(button(page,/^Action for Mind:/)).toBeVisible();
 await at(cycleTab({day:TODAY,phase:'do'}),'do');expect(await codes(page)).toEqual(['A1','A2','A21','B1']);
 await page.goto('/?view=tree');await loaded(page);await expandAll(page);await expect(button(page,/^(Status|Action) for /)).toHaveCount(0);
 await at(cycleTab({day:TODAY,phase:'close'}),'close');expect(await codes(page)).toEqual(['A1','A2']);
 await at(cycleTab({lastClosed:TODAY,closedAt:TODAY+'T21:00:00Z'}),'closed');
 expect(await codes(page)).toEqual([]);expect(await menuHasTree()).toBe(false);
});

test('GS-28: a blue circle is the best condition and plans nothing',async({page})=>{
 const sent=batches(page);
 await load(page,F_PLAN(),'/?view=tree');await expandAll(page);
 await button(lucket(page,'A21'),'Status for Fasting: green. Tap for blue.').click();
 await expect(button(lucket(page,'A21'),'Status for Fasting: blue, best condition.')).toBeVisible();
 await page.goto('/?step=planning&category=a');await loaded(page);
 await expect(heading(page,'A · Life, 1 of 2, 0 planned')).toBeVisible();
 await expect(chip(page)).toHaveAttribute('data-state','saved',{timeout:10_000});
 expect(sent.flat()).toEqual([{itemId:'A21',field:'status',from:'green',to:'blue'}]);
});
