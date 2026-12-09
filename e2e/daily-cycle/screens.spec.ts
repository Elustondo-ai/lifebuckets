import {test,expect,type Page,type Locator} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,HEADER,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// GUI pages 15 and 16: GS-01, GS-02 and GS-04 to GS-14 (GS-03 is a unit test in app/data/model.test.ts). Fixtures and
// setup follow GUI page 14: 375 x 812, the simulated Google, the owner account, the browser in UTC at noon of the real
// UTC date.
const SHEET='sim-owner-tracker-sheet';
test.use({timezoneId:'UTC',viewport:{width:375,height:812}});
const dayOf=(date:Date)=>date.toISOString().slice(0,10);
const TODAY=dayOf(new Date());
const YESTERDAY=(()=>{const date=new Date(TODAY+'T12:00:00Z');date.setUTCDate(date.getUTCDate()-1);return dayOf(date)})();
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Moods','Note'];
function cycleTab(values:{day?:string;phase?:string;lastClosed?:string}={}){
 const cells=[values.day,values.phase,values.day?1:0,undefined,undefined,values.lastClosed];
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
const dailyWrites=async()=>((await report()).writes as any[]).filter(w=>w.range?.startsWith('Daily!')).map(({op,range,value})=>({op,range,value}));
const write=(range:string,value:number)=>({op:'update',range:'Daily!'+range,value});
const screen=(page:Page)=>page.locator('.cycle-screen');
const button=(page:Page|Locator,name:string|RegExp)=>page.getByRole('button',typeof name==='string'?{name,exact:true}:{name});
const lucket=(page:Page,code:string)=>page.locator('.lucket-row[data-code="'+code+'"]');
async function load(page:Page,tabs:{Daily:any[][];LifeBuckets:any[][]}){
 await setTabs('owner',tabs);
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
}
async function open(page:Page,...names:string[]){for(const name of names)await button(page,name).click()}
async function counter(page:Page,main:string,parts:string){
 await expect(page.locator('.counter strong')).toHaveText(main);
 await expect(page.locator('.counter span')).toHaveText(parts);
}
async function longPress(page:Page,target:Locator){
 const box=(await target.boundingBox())!;
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await page.mouse.down();await page.waitForTimeout(650);await page.mouse.up();
}
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('GS-01: a tap on a white square shows yellow once the tracker confirms, and the counter counts it',async({page})=>{
 await load(page,F_PLAN());await open(page,'A-Life');
 await button(lucket(page,'A1'),'Action for Mind: white. Tap for yellow.').click();
 await expect(button(lucket(page,'A1'),'Action for Mind: yellow. Tap for green.')).toBeVisible();
 await counter(page,'1 planned today','1 yellow');
 expect(await dailyWrites()).toEqual([write('F3',-1)]);
});

test('GS-02: a tap on a red circle asks for yellow and plans nothing',async({page})=>{
 await load(page,F_PLAN());await open(page,'A-Life');
 await button(lucket(page,'A1'),'Status for Mind: red. Tap for yellow.').click();
 await expect(button(lucket(page,'A1'),'Status for Mind: yellow. Tap for green.')).toBeVisible();
 await counter(page,'Nothing planned yet','Tap a square to plan it: once for yellow, twice for green.');
 expect(await dailyWrites()).toEqual([write('E3',-1)]);
});

test('GS-04: while the tracker has not answered, the mark keeps its color in a busy ring and a second tap does nothing',async({page})=>{
 await load(page,F_PLAN());await open(page,'A-Life');
 await page.route('**/api/tracker/status',async route=>{await new Promise(r=>setTimeout(r,2000));await route.continue()});
 const square=button(lucket(page,'A2'),'Action for Body: white. Tap for yellow.');
 await square.click();
 await expect(square).toHaveAttribute('aria-busy','true');
 await expect(square.locator('.indicator')).toHaveClass(/white/);
 await square.click();
 await expect(button(lucket(page,'A2'),'Action for Body: yellow. Tap for green.')).toBeVisible({timeout:6000});
 await expect(lucket(page,'A2').locator('[aria-busy="true"]')).toHaveCount(0);
 expect(await dailyWrites()).toEqual([write('F4',-1)]);
});

test('GS-05: a tap on blue or on an unknown value sends nothing',async({page})=>{
 await load(page,F_MARKS());await open(page,'A-Life','B-Things');
 const blue=button(lucket(page,'A1'),'Action for Mind: blue, done.'),unknown=button(lucket(page,'B1'),'Status for Mastercard: unknown value.');
 // The unknown mark is aria-disabled, which Playwright will not click by itself; a forced click is the user's tap.
 await blue.click();await unknown.click({force:true});
 await page.waitForTimeout(500);
 for(const mark of [blue,unknown]){await expect(mark).toBeVisible();await expect(mark).not.toHaveAttribute('aria-busy','true')}
 await expect(unknown).toHaveAttribute('title','Change this value in the tracker.');
 await expect(page.getByRole('dialog')).toHaveCount(0);
 expect(await dailyWrites()).toEqual([]);
});

test('GS-06: a long press, Shift+Enter and "More colors" each open the palette with all five colors',async({page})=>{
 await load(page,F_PLAN());await open(page,'A-Life','Body','B-Things');
 const dialog=page.getByRole('dialog'),colors=['Blue','Green','White','Yellow','Red'];
 // (a) A long press on Fasting's square, then Red.
 await longPress(page,button(lucket(page,'A21'),'Action for Fasting: white. Tap for yellow.'));
 await expect(dialog.getByRole('heading')).toHaveText('Action today · Fasting');
 expect((await dialog.locator('.color-choices button').allTextContents()).map(t=>t.replace('✓',''))).toEqual(colors);
 await button(dialog,'Red').click();await expect(dialog).toHaveCount(0);
 await expect(button(lucket(page,'A21'),'Action for Fasting: red. Tap for yellow.')).toBeVisible();
 // (b) Shift+Enter on Body's square.
 await button(lucket(page,'A2'),'Action for Body: white. Tap for yellow.').focus();await page.keyboard.press('Shift+Enter');
 await expect(dialog.getByRole('heading')).toHaveText('Action today · Body');
 await button(dialog,'Cancel').click();await expect(dialog).toHaveCount(0);
 // (c) The hidden "More colors" after EmployInsurance's circle.
 await button(page,'More colors, status for EmployInsurance').focus();await page.keyboard.press('Enter');
 await expect(dialog.getByRole('heading')).toHaveText('Status · EmployInsurance');
 expect((await dialog.locator('.color-choices button').allTextContents()).map(t=>t.replace('✓',''))).toEqual(colors);
 await button(dialog,'Cancel').click();
 expect(await dailyWrites()).toEqual([write('F5',-2)]);
});

test('GS-07: every mark and Done button has a tap area of at least 44 x 44 px, and nothing scrolls sideways at 375 px',async({page},info)=>{
 const boxes=(locator:Locator)=>locator.evaluateAll(nodes=>nodes.filter(n=>(n as HTMLElement).offsetParent).map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));
 await load(page,F_PLAN());await open(page,'A-Life','Body','B-Things');
 const marks=await boxes(page.locator('.color-trigger'));
 expect(marks.length).toBe(10);
 for(const m of marks)expect(Math.min(m.w,m.h)).toBeGreaterThanOrEqual(44);
 for(const [i,a] of marks.entries())for(const c of marks.slice(i+1))
  expect(Math.max(0,Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x))*Math.max(0,Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y))).toBe(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
 await page.screenshot({path:info.outputPath('plan-375.png'),fullPage:true});
 await setTabs('owner',F_FOUR());await page.reload();await expect(screen(page)).toHaveAttribute('data-screen','do');
 for(const m of await boxes(page.locator('.do-card .color-trigger')))expect(Math.min(m.w,m.h)).toBeGreaterThanOrEqual(44);
 const done=await boxes(page.locator('.done-button'));
 expect(done.length).toBe(3);
 for(const d of done){expect(d.w).toBeGreaterThanOrEqual(72);expect(d.h).toBeGreaterThanOrEqual(44)}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
 await page.screenshot({path:info.outputPath('do-375.png'),fullPage:true});
});

test('GS-08: after Open today, Plan shows the whole tree collapsed, every square white, and Next enabled',async({page})=>{
 await load(page,F_NEW());
 await page.getByRole('button',{name:/^Open today/}).click();
 await button(page,'Next: Check in').click();await button(page,'Next: Plan').click();
 await expect(screen(page)).toHaveAttribute('data-screen','plan');
 await expect(page.locator('.category-row')).toHaveCount(2);
 await expect(page.locator('.lucket-row:visible')).toHaveCount(0);
 await open(page,'A-Life','Body','B-Things');
 expect(await page.locator('.lucket-row:visible').evaluateAll(n=>n.map(e=>e.getAttribute('data-code')))).toEqual(['A1','A2','A21','B1','B2']);
 expect(await page.locator('.life-map .square').evaluateAll(n=>n.every(e=>e.classList.contains('white')))).toBe(true);
 await counter(page,'Nothing planned yet','Tap a square to plan it: once for yellow, twice for green.');
 await expect(button(page,'Next: Do')).not.toHaveAttribute('aria-disabled','true');
 const writes=(await report()).writes as any[];
 expect(writes.map(w=>w.range)).toEqual(['LifeBuckets!A1:B10','LifeBuckets!A1:B10']);
 expect(writes[1].values.slice(7)).toEqual([['Energy',''],['Moods',''],['Note','']]);
});

test('GS-09: the counter follows each confirmed tap and palette choice',async({page})=>{
 await load(page,F_PLAN());await open(page,'A-Life','B-Things');
 await button(lucket(page,'A1'),/^Action for Mind: white/).click();await counter(page,'1 planned today','1 yellow');
 await button(lucket(page,'A2'),/^Action for Body: white/).click();await counter(page,'2 planned today','2 yellow');
 await button(lucket(page,'A2'),/^Action for Body: yellow/).click();await counter(page,'2 planned today','1 yellow · 1 green');
 await longPress(page,button(lucket(page,'B2'),/^Action for EmployInsurance: white/));
 await button(page.getByRole('dialog'),'Red').click();await counter(page,'3 planned today','1 red · 1 yellow · 1 green');
 expect(await dailyWrites()).toEqual([write('F3',-1),write('F4',-1),write('F4',1),write('F8',-2)]);
});

test('GS-10: Next with nothing planned still works, and Do says nothing is planned',async({page})=>{
 await load(page,F_PLAN());
 await button(page,'Next: Do').click();await expect(screen(page)).toHaveAttribute('data-screen','do');
 await expect(page.getByText('Nothing is planned for today.')).toBeVisible();
 await expect(page.getByText('Go back to Plan to choose.')).toBeVisible();
 const writes=(await report()).writes as any[];
 expect(writes.map(w=>[w.range,w.values[1][1]])).toEqual([['LifeBuckets!A1:B10','do']]);
});

test('GS-11: Feel lists all 30 reds in map order, never trimmed, with nothing to press',async({page})=>{
 await load(page,F_RED30());await expect(screen(page)).toHaveAttribute('data-screen','feel');
 const card=page.locator('.cycle-card.urgent');
 expect(await card.locator('.lucket-row[data-code]').evaluateAll(n=>n.map(e=>e.getAttribute('data-code'))))
  .toEqual(Array.from({length:30},(_,i)=>'R'+String(i+1).padStart(2,'0')));
 await expect(card).not.toContainText('more');
 await expect(card.locator('button, a, input, textarea, [role="button"]')).toHaveCount(0);
});

test('GS-12: Do lists the four colored luckets in map order with Current Focus, and the blue one as done',async({page})=>{
 await load(page,F_FOUR());await expect(screen(page)).toHaveAttribute('data-screen','do');
 expect(await page.locator('.lucket-row[data-code]').evaluateAll(n=>n.map(e=>e.getAttribute('data-code')))).toEqual(['A1','A2','A21','B1']);
 await expect(page.locator('.progress p')).toHaveText('1 of 4 done');
 await expect(lucket(page,'B1')).toContainText('✓ Done');
 await expect(lucket(page,'B1').locator('.row-name')).toHaveCSS('text-decoration-line','line-through');
 await expect(lucket(page,'A1')).toContainText('Call the bank');
});

test('GS-13: Done writes blue from any color and the progress follows',async({page})=>{
 await load(page,F_FOUR());
 for(const [code,name,text] of [['A1','Mind','2 of 4 done'],['A2','Body','3 of 4 done'],['A21','Fasting','4 of 4 done · everything planned is done']]){
  await button(page,'Mark '+code+' '+name+' done').click();
  await expect(page.locator('.progress p')).toHaveText(text);
  await expect(lucket(page,code).locator('.row-name')).toHaveCSS('text-decoration-line','line-through');
 }
 expect(await dailyWrites()).toEqual([write('F3',2),write('F4',2),write('F5',2)]);
});

test('GS-14: only Plan shows the map; each other screen lists only its own luckets',async({page})=>{
 const codes=()=>page.locator('.lucket-row[data-code]:visible').evaluateAll(n=>n.map(e=>e.getAttribute('data-code')));
 const settings:[string,any[][],string,string[]][]=[
  ['no day open',cycleTab({lastClosed:YESTERDAY}),'new-day',[]],
  ['feel',cycleTab({day:TODAY,phase:'feel'}),'feel',['A1','B2']],
  ['plan',cycleTab({day:TODAY,phase:'plan'}),'plan',['A1','A2','A21','B1','B2']],
  ['do',cycleTab({day:TODAY,phase:'do'}),'do',['A1','A2','A21','B1']],
  ['close',cycleTab({day:TODAY,phase:'close'}),'close',['A1','A2']],
  ['closed today',cycleTab({lastClosed:TODAY}),'day-closed',[]]];
 await load(page,{Daily:fourRows(),LifeBuckets:settings[0][1]});
 for(const [name,tab,shown,expected] of settings){
  await setTabs('owner',{Daily:fourRows(),LifeBuckets:tab});
  await page.reload();await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
  await expect(screen(page),name).toHaveAttribute('data-screen',shown);
  if(shown==='plan')await open(page,'A-Life','Body','B-Things');
  await expect(page.locator('.category-row'),name).toHaveCount(shown==='plan'?2:0);
  expect(await codes(),name).toEqual(expected);
 }
 expect(((await report()).writes as any[]).filter(w=>w.op!=='update'||w.range!=='LifeBuckets!A1:B10')).toEqual([]);
});
