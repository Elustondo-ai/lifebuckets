import {test,expect,type Page,type Locator} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,HEADER,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// SPRINT-014 (07's page 55) and SPRINT-015 (page 56, 08's voice catalog): the command bar on every daily-cycle screen.
// The simulated provider answers from the one phrase table, app/features/daily-cycle/voice-phrases.json, so no model
// is called; every phrase here is a row of that table.
test.use({timezoneId:'UTC',viewport:{width:375,height:812}});
const TODAY=new Date().toISOString().slice(0,10);
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Mood','Stress',
 'Motivation','Note','Reflections'];
const cycleTab=(phase:string)=>LABELS.map((label,i)=>i===0?[label,TODAY]:i===1?[label,phase]:i===2?[label,1]:[label]);
const row=(item:string,category:string,bucket='',sub='',status:number|null=null,day:number|null=null)=>
 [item,category,bucket,sub,status,day,'','','','','','',''];
const tabs=(phase:string)=>({Daily:[[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2),row('A2','A-Life','Body','',-1),
 row('A2a','A-Life','Body','Stretching',0),row('B','B-Things'),row('B1','B-Things','Mastercard','',0)],LifeBuckets:cycleTab(phase)});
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
 // During Opening the tree shows every row, but its marks are plain, not buttons (GUI pages 05 and 23), so they are
 // not on the screen's list, and the server's check refuses the step (R2).
 await load(page,'feel','/?view=tree');
 await say(page,'mark Mind red');
 await expect(line(page)).toHaveText('You can’t do that on this screen. Nothing changed.');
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

// ---- SPRINT-015: Feel's check-in by voice (catalog page 02; S015-AC03; C3, C5, C7; E4) -----------------------------------

const hook=(page:Page,control:string)=>page.locator(`[data-control="${control}"]`);
const note=(page:Page)=>page.getByLabel('In your own words',{exact:true});
const cycleWrites=async()=>(await report()).writes.filter((w:any)=>JSON.stringify(w).includes('LifeBuckets'));

test('S015-AC03: "my energy is low" sets Energy to 3 by typing, and Undo puts Not set back',async({page})=>{
 await load(page,'feel','/?step=check-in');
 await expect(hook(page,'check-in.energy')).toHaveAttribute('data-value','');
 await say(page,'my energy is low');
 await expect(line(page)).toContainText('“my energy is low” · Energy 3 of 10');
 await expect(hook(page,'check-in.energy')).toHaveAttribute('data-value','3');
 await expect(page.getByRole('slider',{name:'Energy'})).toHaveValue('3');
 await button(page,'Undo').click();
 await expect(line(page)).toHaveText('Undone.');
 await expect(hook(page,'check-in.energy')).toHaveAttribute('data-value','');
 // The draft stays on the device until Start planning sends it.
 expect(await cycleWrites()).toEqual([]);
});

test('S015-AC03: five answers in one command, by voice, each checked before, after and after Undo (E4)',async({page,context})=>{
 await context.grantPermissions(['microphone']);
 await page.addInitScript(()=>{
  class Recognizer{
   continuous=true;interimResults=false;lang='en';onresult:any=null;onend:any=null;onerror:any=null;
   start(){setTimeout(()=>{this.onresult?.({results:[[{transcript:'energy 4, mood 6, stress 7, motivation 5, note: slept well'}]]});this.onend?.()},50)}
   stop(){this.onend?.()}
   abort(){this.stop()}
  }
  (window as any).SpeechRecognition=Recognizer;(window as any).webkitSpeechRecognition=Recognizer;
 });
 await load(page,'feel','/?step=check-in');
 const before={energy:'',mood:'',stress:'',motivation:''},after={energy:'4',mood:'6',stress:'7',motivation:'5'};
 for(const [m,v] of Object.entries(before))await expect(hook(page,'check-in.'+m)).toHaveAttribute('data-value',v);
 await button(page,'Speak to LifeBuckets').click();
 await expect(line(page)).toContainText('Energy 4 of 10 · Mood 6 of 10 · Stress 7 of 10 · Motivation 5 of 10 · Note added: “slept well”');
 for(const [m,v] of Object.entries(after))await expect(hook(page,'check-in.'+m)).toHaveAttribute('data-value',v);
 await expect(note(page)).toHaveValue('slept well');
 await button(page,'Undo').click();
 await expect(line(page)).toHaveText('Undone.');
 for(const [m,v] of Object.entries(before))await expect(hook(page,'check-in.'+m)).toHaveAttribute('data-value',v);
 await expect(note(page)).toHaveValue('');
});

test('C7: a note keeps the words as heard, and adds them on a new line',async({page})=>{
 await load(page,'feel','/?step=check-in');
 await say(page,'note: slept badly');
 await expect(line(page)).toContainText('Note added: “slept badly”');
 await say(page,'add to my notes that the walk helped');
 await expect(note(page)).toHaveValue('slept badly\nthe walk helped');
 await say(page,'clear my note');
 await expect(note(page)).toHaveValue('');
});

test('C3: Start planning waits for a typed yes, then sends the check-in; its Undo asks again and moves the day back',async({page})=>{
 await load(page,'feel','/?step=check-in');
 await say(page,'energy 3 and start planning');
 await expect(line(page)).toContainText('“energy 3 and start planning” · Energy 3 of 10 · Say yes to start planning.');
 await shows(page,'check-in');
 expect(await cycleWrites()).toEqual([]);
 await say(page,'yes');
 await shows(page,'overview');
 await expect(line(page)).toContainText('“yes” · Start planning pressed');
 expect(JSON.stringify(await cycleWrites())).toContain('plan');
 await button(page,'Undo').click();
 await expect(line(page)).toHaveText('Say yes to move the day back to Feel.');
 await say(page,'Yes.');
 await shows(page,'check-in');
 await expect(line(page)).toHaveText('Undone.');
 // The check-in stays saved: Energy still shows 3.
 await expect(hook(page,'check-in.energy')).toHaveAttribute('data-value','3');
});

test('C3: a spoken yes works the same; "continue" on Feel now asks first',async({page,context})=>{
 await context.grantPermissions(['microphone']);
 await page.addInitScript(()=>{
  const heard=['continue','yes'];
  class Recognizer{
   continuous=true;interimResults=false;lang='en';onresult:any=null;onend:any=null;onerror:any=null;
   start(){const words=heard.shift()??'';setTimeout(()=>{this.onresult?.({results:[[{transcript:words}]]});this.onend?.()},50)}
   stop(){this.onend?.()}
   abort(){this.stop()}
  }
  (window as any).SpeechRecognition=Recognizer;(window as any).webkitSpeechRecognition=Recognizer;
 });
 await load(page,'feel','/?step=check-in');
 await button(page,'Speak to LifeBuckets').click();
 await expect(line(page)).toContainText('“continue” · Say yes to start planning.');
 await shows(page,'check-in');
 await button(page,'Speak to LifeBuckets').click();
 await shows(page,'overview');
});

test('C3, C5: anything but yes cancels only Start planning; the answers stay, and a later yes does nothing',async({page})=>{
 await load(page,'feel','/?step=check-in');
 await say(page,'yes');
 await expect(line(page)).toHaveText('Nothing is waiting for a yes. Nothing changed.');
 await say(page,'energy 3 and start planning');
 await expect(line(page)).toContainText('Say yes to start planning.');
 await say(page,'no');
 await expect(line(page)).toHaveText('“no” · Start planning cancelled. Nothing else changed.');
 await expect(hook(page,'check-in.energy')).toHaveAttribute('data-value','3');
 // Other words cancel it too, and go on as a command of their own.
 await say(page,'start planning');
 await say(page,'mood 7');
 await expect(line(page)).toContainText('“mood 7” · Start planning cancelled · Mood 7 of 10');
 await say(page,'yes');
 await expect(line(page)).toHaveText('Nothing is waiting for a yes. Nothing changed.');
 // A yes after a screen change does nothing either.
 await say(page,'start planning');
 await button(page,'Back to Awareness').click();
 await shows(page,'awareness');
 await page.getByRole('button',{name:/^Continue to Feel/}).click();
 await shows(page,'check-in');
 await say(page,'yes');
 await expect(line(page)).toHaveText('Nothing is waiting for a yes. Nothing changed.');
 await shows(page,'check-in');
 expect(await cycleWrites()).toEqual([]);
});

test('"back to Awareness" works the back button, and the answers are kept',async({page})=>{
 await load(page,'feel','/?step=check-in');
 await say(page,'stress 8');
 await say(page,'back to Awareness');
 await shows(page,'awareness');
 await expect(line(page)).toContainText('“back to Awareness” · ‹ Awareness pressed');
 await button(page,'Undo').click();
 await shows(page,'check-in');
 await expect(hook(page,'check-in.stress')).toHaveAttribute('data-value','8');
});

// ---- SPRINT-015: the controls on every screen (catalog page 01) -------------------------------------------------------

test('page 01: "go back" works the bar\'s back button where it has no name of its own, and Undo returns',async({page})=>{
 await load(page,'plan','/?step=thinking');
 await say(page,'go back');
 await shows(page,'planning');
 await expect(line(page)).toContainText('“go back” · ‹ A–G planning pressed');
 await button(page,'Undo').click();
 await shows(page,'thinking');
});

test('page 01: "return" leaves a view by its Return, and Undo goes back into the view',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 await say(page,'go to do');
 await shows(page,'do');
 await say(page,'return');
 await shows(page,'planning');
 await expect(line(page)).toContainText('“return” · ‹ Return to');
 await button(page,'Undo').click();
 await shows(page,'do');
});

test('page 01: an earlier group in the steps bar moves the day back only after a yes',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 await say(page,'move the day back to Opening');
 await expect(line(page)).toContainText('Say yes to move the day back to Opening.');
 await shows(page,'planning');
 expect(await cycleWrites()).toEqual([]);
 await say(page,'yes');
 await shows(page,'awareness');
 await expect(line(page)).toContainText('“yes” · Opening pressed');
 expect(JSON.stringify(await cycleWrites())).toContain('feel');
});

test('page 01: "undo" works the line\'s Undo',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 const square=page.locator('.lucket-row[data-code="A1"]').getByRole('button',{name:/^Action for Mind:/});
 await say(page,'mark Mind red');
 await expect(square).toHaveAttribute('aria-label',/: red/);
 await say(page,'undo');
 await expect(line(page)).toHaveText('Undone.');
 await expect(square).toHaveAttribute('aria-label',/: white/);
});

test('page 01: the sync panel opens, closes and syncs by voice; Undo puts the panel back as it was',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 const chip=page.locator('.sync-chip');
 await say(page,'show sync');
 await expect(chip).toHaveAttribute('aria-expanded','true');
 await expect(line(page)).toContainText('“show sync” · Sync pressed');
 await button(page,'Undo').click();
 await expect(chip).toHaveAttribute('aria-expanded','false');
 await say(page,'show sync');
 await expect(chip).toHaveAttribute('aria-expanded','true');
 await say(page,'sync now');
 await expect(line(page)).toHaveText('“sync now” · Sync now pressed');
 await say(page,'close the sync panel');
 await expect(chip).toHaveAttribute('aria-expanded','false');
 await button(page,'Undo').click();
 await expect(chip).toHaveAttribute('aria-expanded','true');
});

test('page 01: "open my account" opens the Account panel, and Undo closes it; "sign out" stays a tap',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 const avatar=page.locator('.cycle-header .avatar');
 await say(page,'open my account');
 await expect(avatar).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('#account-panel')).toBeVisible();
 await button(page,'Undo').click();
 await expect(avatar).toHaveAttribute('aria-expanded','false');
 // Q4: sign out stays a tap; the words get an answer and nobody is signed out.
 await say(page,'sign out');
 await expect(page.getByRole('dialog',{name:'Assistant'})).toBeVisible();
 await expect(bar(page)).toBeVisible();
});

test('page 01: an older day\'s "Review and close" moves it to Close only after a yes',async({page})=>{
 const YESTERDAY=new Date(Date.parse(TODAY+'T12:00:00Z')-86_400_000).toISOString().slice(0,10);
 await setTabs('owner',{...tabs('plan'),LifeBuckets:cycleTab('plan').map((row,i)=>i===0?['Open day',YESTERDAY]:row)});
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
 await page.getByRole('button',{name:/^Go back to /}).click();
 await expect(page.locator('.older-note')).toBeVisible();
 await say(page,'go to planning');
 await shows(page,'planning');
 await say(page,'review and close the old day');
 await expect(line(page)).toContainText('Say yes to review and close that day.');
 await say(page,'yes');
 await shows(page,'close');
});

// ---- SPRINT-015: New day, an older day still open, and Awareness (catalog page 03) ------------------------------------

const YESTERDAY=new Date(Date.parse(TODAY+'T12:00:00Z')-86_400_000).toISOString().slice(0,10);
async function loadWith(page:Page,lifeBuckets:unknown[][],path='/'){
 await setTabs('owner',{...tabs('plan'),LifeBuckets:lifeBuckets});
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
 if(path!=='/'){await page.goto(path);await loaded(page)}
}
const noDay=()=>LABELS.map((label,i)=>i===2?[label,1]:i===5?[label,YESTERDAY]:[label]);

test('page 03: "open today" opens the day after a yes; its Undo asks again and undoes the opening',async({page})=>{
 await loadWith(page,noDay());
 await shows(page,'new-day');
 await say(page,'open today');
 await expect(line(page)).toContainText('Say yes to open today.');
 await shows(page,'new-day');
 await say(page,'yes');
 await shows(page,'awareness');
 await expect(line(page)).toContainText('“yes” · Open today pressed');
 await button(page,'Undo').click();
 await expect(line(page)).toHaveText('Say yes to undo opening.');
 await say(page,'yes');
 await shows(page,'new-day');
 await expect(line(page)).toHaveText('Undone.');
});

test('page 03: an older day still open: "go back to the old day" shows it, Undo returns, and closing it asks first',async({page})=>{
 await loadWith(page,cycleTab('plan').map((row,i)=>i===0?['Open day',YESTERDAY]:row));
 await shows(page,'day-left-open');
 await say(page,'go back to the old day');
 await expect(page.locator('.older-note')).toBeVisible();
 await button(page,'Undo').click();
 await shows(page,'day-left-open');
 await say(page,'close the old day');
 await expect(line(page)).toContainText('Say yes to review and close that day.');
 await say(page,'yes');
 await shows(page,'close');
});

test('page 03: Awareness by voice: the red areas, a group, a note, the summary and Continue, each with Undo',async({page})=>{
 await load(page,'feel','/?step=awareness');
 await say(page,'show the red areas');
 await expect(page.locator('.cycle-heading h2')).toHaveText('The 1 areas');
 const life=page.locator('[data-control="awareness.group:A"]');
 await expect(life).toHaveAttribute('aria-expanded','true');
 await say(page,'collapse Life');
 await expect(life).toHaveAttribute('aria-expanded','false');
 await button(page,'Undo').click();
 await expect(life).toHaveAttribute('aria-expanded','true');
 await say(page,'add a note for Mind');
 await shows(page,'workspace');
 await button(page,'Undo').click();
 await expect(page.locator('.cycle-heading h2')).toHaveText('The 1 areas');
 await say(page,'back to the summary');
 await expect(page.locator('.cycle-heading h2')).toHaveText('What should I know about today?');
 await say(page,'continue');
 await shows(page,'check-in');
 expect((await report()).writes).toEqual([]);
});

test('page 03: "undo opening" asks first, while "go back" never undoes the opening',async({page})=>{
 await load(page,'feel','/?step=awareness');
 await say(page,'go back');
 await expect(page.getByRole('dialog',{name:'Assistant'})).toBeVisible();
 await page.getByRole('button',{name:'Close the assistant'}).click();
 await shows(page,'awareness');
 await say(page,'undo opening');
 await expect(line(page)).toContainText('Say yes to undo opening.');
 expect(await cycleWrites()).toEqual([]);
 await say(page,'yes');
 await shows(page,'new-day');
});

// ---- SPRINT-015: the overview, and A to G (catalog page 04) ----------------------------------------------------------

test('page 04: the overview by voice: a category, Continue, and Back to Feel after a yes, whose Undo moves the day forward again',async({page})=>{
 await load(page,'plan','/?step=overview');
 await say(page,'plan Life');
 await shows(page,'planning');
 await expect(page.locator('.cycle-screen')).toHaveAttribute('data-category','a');
 await button(page,'Undo').click();
 await shows(page,'overview');
 await say(page,'continue');
 await shows(page,'planning');
 await button(page,'Undo').click();
 await shows(page,'overview');
 await say(page,'back to Feel');
 await expect(line(page)).toContainText('Say yes to move the day back to Feel.');
 expect(await cycleWrites()).toEqual([]);
 await say(page,'yes');
 await shows(page,'check-in');
 await button(page,'Undo').click();
 await expect(line(page)).toContainText('Say yes to move the day forward to');
 await say(page,'yes');
 await shows(page,'overview');
 await expect(line(page)).toHaveText('Undone.');
});

test('page 04: A to G by voice: a tab, a meaning as a color, a page, a parent\'s sub-buckets, and next and previous',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 const category=page.locator('.cycle-screen');
 await say(page,'go to category B');
 await expect(category).toHaveAttribute('data-category','b');
 await button(page,'Undo').click();
 await expect(category).toHaveAttribute('data-category','a');
 await say(page,'Mind is under control');
 await expect(page.locator('.lucket-row[data-code="A1"]').getByRole('button',{name:/^Action for Mind:/})).toHaveAttribute('aria-label',/: green/);
 await say(page,"open Mind's page");
 await shows(page,'workspace');
 await button(page,'Undo').click();
 await shows(page,'planning');
 await say(page,"show Body's sub-buckets");
 await shows(page,'workspace');
 await expect(page.locator('.cycle-heading h2')).toContainText('Body');
 await button(page,'Undo').click();
 await say(page,'next category');
 await expect(category).toHaveAttribute('data-category','b');
 await say(page,'previous category');
 await expect(category).toHaveAttribute('data-category','a');
});

// ---- SPRINT-015: detailed thinking, a bucket's page and the tree (catalog page 05) ------------------------------------

/** Mind yellow and Mastercard green today, so detailed thinking has two selected buckets. */
async function loadPlanned(page:Page,path:string){
 const daily=[[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2,-1),row('A2','A-Life','Body','',-1),
  row('A2a','A-Life','Body','Stretching',0),row('B','B-Things'),row('B1','B-Things','Mastercard','',0,1)];
 await setTabs('owner',{Daily:daily,LifeBuckets:cycleTab('plan')});
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
 await page.goto(path);await loaded(page);
}

test('page 05: detailed thinking by voice: a group, Start, For today and a reflection with Undo, next, previous and skip',async({page})=>{
 await loadPlanned(page,'/?step=thinking');
 const life=page.locator('[data-control="thinking.group:A"]');
 await say(page,'collapse Life');
 await expect(life).toHaveAttribute('aria-expanded','false');
 await button(page,'Undo').click();
 await expect(life).toHaveAttribute('aria-expanded','true');
 await say(page,'start');
 await expect(page.locator('.cycle-heading h2')).toHaveText('A1 Mind');
 const done=page.locator('[data-control="today:A1"] [data-option="done"]');
 await say(page,'Mind is done for today');
 await expect(done).toHaveAttribute('aria-checked','true');
 await expect(line(page)).toContainText('Mind: Done for today');
 await button(page,'Undo').click();
 await expect(done).toHaveAttribute('aria-checked','false');
 await say(page,'for Mind: a 20-minute walk');
 await expect(page.locator('[data-control="reflection:A1"] textarea')).toHaveValue('a 20-minute walk');
 await expect(line(page)).toContainText('added: “a 20-minute walk”');
 await say(page,'next');
 await expect(page.locator('.cycle-heading h2')).toHaveText('B1 Mastercard');
 await say(page,'previous');
 await expect(page.locator('.cycle-heading h2')).toHaveText('A1 Mind');
 await say(page,'skip');
 await expect(page.locator('[data-control="thinking.start-do"]')).toBeVisible();
});

test('page 05: "start Do" asks first, and its Undo moves the day back to Plan after a yes',async({page})=>{
 await loadPlanned(page,'/?step=thinking&list=end');
 await say(page,'start Do');
 await expect(line(page)).toContainText('Say yes to start Do.');
 await shows(page,'thinking');
 await say(page,'yes');
 await shows(page,'do');
 await button(page,'Undo').click();
 await expect(line(page)).toContainText('Say yes to move the day back to');
 await say(page,'yes');
 await shows(page,'thinking');
});

test('page 05: a bucket\'s page by voice: its mark, a child\'s page with Undo, its reflection and For today',async({page})=>{
 await loadPlanned(page,'/?view=workspace&item=A2');
 await shows(page,'workspace');
 await say(page,'mark Body green');
 await expect(page.locator('.condition[data-code="A2"]').getByRole('button',{name:/^Action for Body:/})).toHaveAttribute('aria-label',/: green/);
 await say(page,'open Stretching');
 await expect(page.locator('.cycle-heading h2')).toHaveText('A2a Stretching');
 await button(page,'Undo').click();
 await expect(page.locator('.cycle-heading h2')).toHaveText('A2 Body');
 await say(page,'for Body: stretch after lunch');
 await expect(page.locator('[data-control="reflection:A2"] textarea')).toHaveValue('stretch after lunch');
 await say(page,'Body is done for today');
 await expect(page.locator('[data-control="today:A2"] [data-option="done"]')).toHaveAttribute('aria-checked','true');
});

test('page 05: the tree by voice: a category and a bucket\'s sub-buckets with Undo, a page, and back to Plan',async({page})=>{
 await load(page,'plan','/?step=overview');
 await say(page,'open the tree');
 await shows(page,'tree');
 const life=page.locator('.life-map button.category-row[data-code="A"]');
 await expect(life).toHaveAttribute('aria-expanded','false');
 await say(page,'open Life');
 await expect(line(page)).toContainText('“open Life” · ');
 await expect(life).toHaveAttribute('aria-expanded','true');
 await button(page,'Undo').click();
 await expect(life).toHaveAttribute('aria-expanded','false');
 await say(page,'open Life');
 await expect(life).toHaveAttribute('aria-expanded','true');
 // "open" never closes what is open.
 await say(page,'open Life');
 await expect(line(page)).toContainText('is already open');
 await expect(life).toHaveAttribute('aria-expanded','true');
 await say(page,"show Body's sub-buckets");
 await expect(page.locator('.life-map [data-code="A2"] button.children-toggle')).toHaveAttribute('aria-expanded','true');
 await say(page,"open Mind's page");
 await shows(page,'workspace');
 await button(page,'Undo').click();
 await shows(page,'tree');
 await say(page,'back to Plan');
 await shows(page,'overview');
});

// ---- SPRINT-015: Do, Close and Closed (catalog page 06) ------------------------------------------------------------------

/** Mind yellow (to resolve at Close) and Mastercard green today, at the given phase. */
async function loadAt(page:Page,phase:string,path:string,mindDay=-1){
 const daily=[[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2,mindDay),row('A2','A-Life','Body','',-1),
  row('A2a','A-Life','Body','Stretching',0),row('B','B-Things'),row('B1','B-Things','Mastercard','',0,1)];
 await setTabs('owner',{Daily:daily,LifeBuckets:cycleTab(phase)});
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
 await page.goto(path);await loaded(page);
}
const mindSquare=(page:Page)=>page.locator('.lucket-row[data-code="A1"]').getByRole('button',{name:/^Action for Mind:/});

test('page 06: Do by voice: Done with Undo, a page with Undo, and Go to Close after a yes',async({page})=>{
 await loadAt(page,'do','/?step=do');
 await say(page,'Mind is done');
 await expect(mindSquare(page)).toHaveAttribute('aria-label',/: blue/);
 await button(page,'Undo').click();
 await expect(mindSquare(page)).toHaveAttribute('aria-label',/: yellow/);
 await say(page,"open Mind's page");
 await shows(page,'workspace');
 await button(page,'Undo').click();
 await shows(page,'do');
 await say(page,'go to Close');
 await expect(line(page)).toContainText('Say yes to go to Close.');
 await say(page,'yes');
 await shows(page,'close');
});

test('page 06: "back to Plan" from Do asks first, and its Undo moves the day forward to Do again',async({page})=>{
 await loadAt(page,'do','/?step=do');
 await say(page,'back to Plan');
 await expect(line(page)).toContainText('Say yes to move the day back to Plan.');
 await say(page,'yes');
 await shows(page,'thinking');
 await button(page,'Undo').click();
 await expect(line(page)).toContainText('Say yes to move the day forward to Do.');
 await say(page,'yes');
 await shows(page,'do');
});

test('page 06: Close by voice: For today on a row to resolve, with Undo, and Back to Do after a yes',async({page})=>{
 await loadAt(page,'close','/?step=close');
 const notToday=page.locator('[data-control="today:A1"] [data-option="not-today"]');
 await say(page,'not today for Mind');
 await expect(notToday).toHaveAttribute('aria-checked','true');
 await button(page,'Undo').click();
 await expect(notToday).toHaveAttribute('aria-checked','false');
 await say(page,'back to Do');
 await expect(line(page)).toContainText('Say yes to move the day back to Do.');
 await say(page,'yes');
 await shows(page,'do');
});

test('page 06: Close day\'s yes names the day, and a no leaves it open',async({page})=>{
 await loadAt(page,'close','/?step=close',2);
 await expect(page.getByRole('button',{name:/^Close day, /})).not.toHaveAttribute('aria-disabled','true');
 await say(page,'close the day');
 await expect(line(page)).toContainText(/Say yes to close \w+day, \w+ \d+\./);
 await say(page,'no');
 await expect(line(page)).toContainText('cancelled. Nothing else changed.');
 await shows(page,'close');
 expect(await cycleWrites()).toEqual([]);
});

test('page 06: Closed\'s "plan tomorrow" opens it after a yes, and its Undo undoes the opening',async({page})=>{
 await loadWith(page,LABELS.map((label,i)=>i===2?[label,3]:i===5?[label,TODAY]:i===6?[label,TODAY+'T21:00:00Z']:[label]));
 await shows(page,'closed');
 await say(page,'plan tomorrow');
 await expect(line(page)).toContainText('Say yes to plan tomorrow.');
 await say(page,'yes');
 await shows(page,'awareness');
 await button(page,'Undo').click();
 await expect(line(page)).toHaveText('Say yes to undo opening.');
 await say(page,'yes');
 await shows(page,'closed');
});

// ---- Codex's review of 5e8789d (17 Dec): voice and taps interleaved. Written to fail first. -----------------------------

test('Codex B: a reply that arrives after the user moved on is refused, and the screen stays where the user took it',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 await page.route('**/api/chatkit/command',async route=>{await new Promise(r=>setTimeout(r,1500));await route.continue()});
 await bar(page).fill('go to do');await bar(page).press('Enter');
 await button(page,'Back to the overview').click();
 await shows(page,'overview');
 await page.waitForTimeout(2500);
 await shows(page,'overview');
 await expect(line(page)).toContainText('The screen changed, so nothing was done.');
});

test('Codex C: a tap during the highlight wins: the command leaves that square, and nothing the user did is lost',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 const square=page.locator('.lucket-row[data-code="A1"]').getByRole('button',{name:/^Action for Mind:/});
 await bar(page).fill('mark Mind red');await bar(page).press('Enter');
 await expect(page.locator('.lucket-row[data-code="A1"] .voice-target')).toBeVisible();
 await square.click();
 await expect(square).toHaveAttribute('aria-label',/: yellow/);
 await expect(line(page)).toContainText('changed');
 await page.waitForTimeout(1000);
 await expect(square).toHaveAttribute('aria-label',/: yellow/);
});

test('Codex C: an Undo never acts on another day: once the open day changes, the old Undo is gone',async({page})=>{
 await setTabs('owner',{...tabs('plan'),LifeBuckets:cycleTab('plan').map((r,i)=>i===0?['Open day',YESTERDAY]:r)});
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
 await page.getByRole('button',{name:/^Go back to /}).click();
 await say(page,'go to planning');
 await shows(page,'planning');
 await say(page,'mark Mind red');
 await expect(line(page)).toContainText('Mind’s square is now red');
 // Another device closes yesterday and opens today, with Mind red too; this page reads the tracker again.
 await expect.poll(async()=>(await report()).writes.length).toBeGreaterThan(0);
 const daily=[[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2,-2),row('A2','A-Life','Body','',-1),
  row('A2a','A-Life','Body','Stretching',0),row('B','B-Things'),row('B1','B-Things','Mastercard','',0)];
 await setTabs('owner',{Daily:daily,LifeBuckets:cycleTab('plan')});
 await page.clock.setFixedTime(new Date(TODAY+'T12:01:00Z'));
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
 await expect(page.locator('.older-note')).toHaveCount(0);
 await expect(button(page,'Undo')).toHaveCount(0);
});

test('Codex D: the note is checked again just before it changes, so typing during the highlight never passes 280',async({page})=>{
 const long='x'.repeat(260);
 await setTabs('owner',{...tabs('feel'),LifeBuckets:cycleTab('feel').map((r,i)=>i===11?['Note',long]:r)});
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
 await page.goto('/?step=check-in');await loaded(page);
 await expect(note(page)).toHaveValue(long);
 await bar(page).fill('note: slept badly');await bar(page).press('Enter');
 await expect(page.locator('[data-control="check-in.note"].voice-target')).toBeVisible();
 await note(page).press('End');await note(page).pressSequentially('y'.repeat(15));
 await page.waitForTimeout(1500);
 expect((await note(page).inputValue()).length).toBeLessThanOrEqual(280);
 await expect(line(page)).toContainText('Nothing changed');
});

test('Codex C: a tap after a command, then its Undo: the Undo leaves the tap\'s color and says why',async({page})=>{
 await load(page,'plan','/?step=planning&category=a');
 const square=page.locator('.lucket-row[data-code="A1"]').getByRole('button',{name:/^Action for Mind:/});
 await say(page,'mark Mind red');
 await expect(square).toHaveAttribute('aria-label',/: red/);
 await square.click();
 await expect(square).toHaveAttribute('aria-label',/: yellow/);
 await button(page,'Undo').click();
 await expect(line(page)).toHaveText('Couldn’t undo Mind: it changed.');
 await expect(square).toHaveAttribute('aria-label',/: yellow/);
});

test('Codex C: a slider set by hand during the highlight is left as the user set it',async({page})=>{
 await load(page,'feel','/?step=check-in');
 await bar(page).fill('my energy is low');await bar(page).press('Enter');
 await expect(page.locator('[data-control="check-in.energy"].voice-target')).toBeVisible();
 await page.getByRole('button',{name:'Energy, not set'}).click();
 await expect(hook(page,'check-in.energy')).toHaveAttribute('data-value','5');
 await expect(line(page)).toContainText('Energy changed meanwhile, so I left it. Nothing changed.');
 await page.waitForTimeout(800);
 await expect(hook(page,'check-in.energy')).toHaveAttribute('data-value','5');
});
