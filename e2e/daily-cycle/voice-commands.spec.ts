import {test,expect,type Page,type Locator} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,HEADER,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// SPRINT-014 (07's page 55): the command bar on every daily-cycle screen. The simulated provider understands a few
// fixed sentences ("go to …", "open the menu", "mark {name} {color}"), so no model is called.
test.use({timezoneId:'UTC',viewport:{width:375,height:812}});
const TODAY=new Date().toISOString().slice(0,10);
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Mood','Stress',
 'Motivation','Note','Reflections'];
const cycleTab=(phase:string)=>LABELS.map((label,i)=>i===0?[label,TODAY]:i===1?[label,phase]:i===2?[label,1]:[label]);
const row=(item:string,category:string,bucket='',sub='',status:number|null=null,day:number|null=null)=>
 [item,category,bucket,sub,status,day,'','','','','','',''];
const tabs=(phase:string)=>({Daily:[[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2),row('A2','A-Life','Body','',-1),
 row('B','B-Things'),row('B1','B-Things','Mastercard','',0)],LifeBuckets:cycleTab(phase)});
const button=(page:Page|Locator,name:string|RegExp)=>page.getByRole('button',typeof name==='string'?{name,exact:true}:{name});
const loaded=(page:Page)=>expect(page.getByText(/^Tracker loaded /)).toBeVisible();
const bar=(page:Page)=>page.getByRole('textbox',{name:'Tell LifeBuckets what to do',exact:true});
const line=(page:Page)=>page.locator('.command-line');
async function load(page:Page,phase:string,path:string){
 await setTabs('owner',tabs(phase));
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
 await page.goto(path);await loaded(page);
}
async function say(page:Page,words:string){await bar(page).fill(words);await bar(page).press('Enter')}
const shows=(page:Page,screen:string)=>expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen',screen);
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('S014-AC02, AC03: "mark Mind red" lights the square, sets it, and Undo puts it back',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 const square=page.locator('.lucket-row[data-code="A1"]').getByRole('button',{name:/^Action for Mind:/});
 await expect(square).toHaveAttribute('aria-label',/^Action for Mind: white/);
 await say(page,'mark Mind red');
 await expect(line(page)).toContainText('“mark Mind red” · Mind’s square is now red');
 await expect(square).toHaveAttribute('aria-label',/^Action for Mind: red/);
 await button(page,'Undo').click();
 await expect(line(page)).toHaveText('Undone.');
 await expect(square).toHaveAttribute('aria-label',/^Action for Mind: white/);
 // The circle is named, so the circle changes and the square stays.
 await say(page,"mark Body's circle green");
 await expect(page.locator('.lucket-row[data-code="A2"]').getByRole('button',{name:/^Status for Body:/})).toHaveAttribute('aria-label',/: green/);
});

test('S014-AC02, AC03: "go to Do" opens it like the menu does, as a view, and Undo returns',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 await say(page,'go to do');
 await shows(page,'do');
 await expect(page.getByRole('button',{name:/^Return to /}).first()).toBeVisible();
 await expect(line(page)).toContainText('“go to do” · Do opened');
 await button(page,'Undo').click();
 await shows(page,'planning');
 // The day never moved: the stored phase is still Plan.
 expect((await report()).writes.filter((w:any)=>JSON.stringify(w).includes('"do"'))).toEqual([]);
});

test('S014-AC02: "open the menu" opens it, by voice too, with no Undo, since the menu covers the bar',async({page,context})=>{
 await context.grantPermissions(['microphone']);
 await page.addInitScript(()=>{
  class Recognizer{
   continuous=true;interimResults=false;lang='en';onresult:any=null;onend:any=null;onerror:any=null;
   start(){setTimeout(()=>{this.onresult?.({results:[[{transcript:'open the menu'}]]});this.onend?.()},50)}
   stop(){this.onend?.()}
   abort(){this.stop()}
  }
  (window as any).SpeechRecognition=Recognizer;(window as any).webkitSpeechRecognition=Recognizer;
 });
 await load(page,'plan','/?step=overview');
 await button(page,'Speak to LifeBuckets').click();
 await expect(page.getByRole('dialog',{name:'Menu'})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('dialog',{name:'Menu'})).toHaveCount(0);
 await expect(line(page)).toHaveText('“open the menu” · Menu opened');
 await expect(button(page,'Undo')).toHaveCount(0);
});

test('"let\'s continue" presses the forward button when it is a step, and Undo returns (Pablo\'s first dev test)',async({page})=>{
 await load(page,'feel','/?step=awareness');
 await say(page,"let's continue");
 await shows(page,'check-in');
 await expect(line(page)).toContainText('“let\'s continue” · Continue: Feel pressed');
 await button(page,'Undo').click();
 await shows(page,'awareness');
 expect((await report()).writes).toEqual([]);
});

test('S014-AC04: a color on a screen where colors are not buttons is refused, and nothing changes',async({page})=>{
 // During Opening the tree shows every row, but its marks are plain, not buttons (GUI pages 05 and 23).
 await load(page,'feel','/?view=tree');
 await say(page,'mark Mind red');
 await expect(line(page)).toHaveText('You can’t change Mind’s square on this screen. Nothing changed.');
 expect((await report()).writes).toEqual([]);
});

test('D4: a mark inside a closed category is not on the screen, so a color command leaves it alone',async({page})=>{
 // The tree opens with every category closed: Mind's marks are in the page but hidden (catalog page 07, D4).
 await load(page,'plan','/?view=tree');
 await say(page,'mark Mind red');
 await expect(line(page)).toContainText('Nothing changed');
 await page.getByRole('button',{name:'A-Life',exact:true}).click();
 await expect(page.locator('.lucket-row[data-code="A1"]').getByRole('button',{name:/^Action for Mind:/})).toHaveAttribute('aria-label',/: white/);
 expect((await report()).writes).toEqual([]);
});

test('D5: when the menu has no entry for the screen, "go to" says that nothing changed',async({page})=>{
 // The menu's Do entry disappears as the menu opens, so the command can't press it (catalog page 07, D5).
 await page.addInitScript(()=>{
  new MutationObserver(()=>{
   for(const b of document.querySelectorAll('.menu-panel button.menu-item')){const name=b.getAttribute('aria-label')??'';if(name==='Do'||name.startsWith('Do,'))b.remove()}
  }).observe(document,{childList:true,subtree:true});
 });
 await load(page,'plan','/?step=planning&category=a');
 await say(page,'go to do');
 await expect(line(page)).toContainText('Nothing changed');
 await expect(line(page)).not.toContainText('opened');
 await shows(page,'planning');
});

test('S014-AC01: the bar shows on every daily-cycle screen and view of the day',async({page})=>{
 await load(page,'plan','/?step=overview');
 for(const path of ['/?step=overview','/?step=planning&category=a','/?step=thinking','/?view=tree','/?view=do','/?view=close','/?view=awareness']){
  await page.goto(path);await loaded(page);
  await expect(bar(page)).toBeVisible();
 }
});
