import {test,expect,type Page,type Locator} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,HEADER,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// The bottom bar's answers (the round microphone until SPRINT-014, now the command bar) and the small field
// microphone: GS-26 and GS-27 of GUI page 16, for S010-AC31.
// The simulated provider answers fixed text, so no model is called. Speech is stubbed: GS-26 removes the browser's
// SpeechRecognition, so the words are typed into the bar; GS-27 makes it hear "a short walk".
test.use({timezoneId:'UTC',viewport:{width:375,height:812}});
const dayOf=(date:Date)=>date.toISOString().slice(0,10);
const TODAY=dayOf(new Date());
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Mood','Stress',
 'Motivation','Note','Reflections'];
const cycleTab=(phase:string)=>LABELS.map((label,i)=>i===0?[label,TODAY]:i===1?[label,phase]:i===2?[label,1]:[label]);
const row=(item:string,category:string,bucket='',sub='',status:number|null=null,day:number|null=null)=>
 [item,category,bucket,sub,status,day,'','','','','','',''];
const F_PLAN=()=>({Daily:[[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2),row('A2','A-Life','Body','',-1),
 row('A21','A-Life','Body','Fasting',1),row('B','B-Things'),row('B1','B-Things','Mastercard','',0),row('B2','B-Things','EmployInsurance','',-2)],
 LifeBuckets:cycleTab('plan')});
const F_THINK=()=>({Daily:[[...HEADER],row('A','A-Life'),row('A1','A-Life','A1-Mind','',-2,-1)],LifeBuckets:cycleTab('plan')});
const button=(page:Page|Locator,name:string|RegExp)=>page.getByRole('button',typeof name==='string'?{name,exact:true}:{name});
const loaded=(page:Page)=>expect(page.getByText(/^Tracker loaded /)).toBeVisible();
async function load(page:Page,tabs:{Daily:any[][];LifeBuckets:any[][]},path:string){
 await setTabs('owner',tabs);
 await page.clock.setFixedTime(new Date(TODAY+'T12:00:00Z'));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await loaded(page);
 await page.goto(path);await loaded(page);
}
/** Every request the page sends to a server route, by path. */
function requests(page:Page){
 const sent:{path:string;body:any;headers:Record<string,string>}[]=[];
 page.on('request',r=>{if(r.method()==='POST'&&r.url().includes('/api/'))sent.push({path:new URL(r.url()).pathname,body:r.postDataJSON(),headers:r.headers()})});
 return sent;
}
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('GS-26: words that are no command get a read-only answer about what this screen shows (S014-AC05)',async({page})=>{
 await page.addInitScript(()=>{delete (window as any).SpeechRecognition;delete (window as any).webkitSpeechRecognition});
 const sent=requests(page);
 await load(page,F_PLAN(),'/?step=planning&category=a');
 // SPRINT-014: the command bar replaced the round microphone; a question goes to the command route and gets no step.
 const bar=page.getByRole('textbox',{name:'Tell LifeBuckets what to do',exact:true});
 await bar.focus();
 // The notice (C10, in the words Pablo chose on 17 December), before the first send.
 await expect(page.getByText('Your information stays in your Google Drive and this browser; LifeBuckets’ servers keep only your account and links to your files, never what’s in them. Your words and this screen go to OpenAI to answer; it may keep them up to 30 days for abuse checks. It acts only when you ask, and asks before moving your day.')).toBeVisible();
 await bar.fill('Mark Mind done');await bar.press('Enter');
 const sheet=page.getByRole('dialog',{name:'Assistant'});
 await expect(sheet).toContainText('This is a simulated answer for local testing. I read this screen only.');
 await expect(sheet).toContainText('Mark Mind done');
 const asked=sent.filter(r=>r.path==='/api/chatkit/command');
 expect(asked).toHaveLength(1);
 expect(asked[0].body).toMatchObject({question:'Mark Mind done',screen:'planning'});
 expect(asked[0].body.itemIds).toEqual(expect.arrayContaining(['A1','A2']));
 expect(asked[0].body.itemIds).not.toContain('B2');
 // SPRINT-015: the controls this screen shows and lets you use go with it (C2).
 expect(asked[0].body.controls).toEqual(expect.arrayContaining([{name:'square:A1',enabled:true,value:'white'},{name:'frame.menu',enabled:true}]));
 expect(JSON.stringify(asked[0].body)).not.toMatch(/token|eyJ|ya29/i);
 expect(sent.filter(r=>r.path==='/api/tracker/changes'||r.path==='/api/tracker/cycle')).toEqual([]);
 await expect(button(page.locator('.lucket-row[data-code="A1"]'),/^Action for Mind: white/)).toBeVisible();
 await button(sheet,'Close the assistant').click();
 await expect(sheet).toHaveCount(0);
 await bar.fill('What is red?');await bar.press('Enter');
 await expect(page.getByRole('dialog',{name:'Assistant'})).not.toContainText('Mark Mind done');
 expect((await report()).writes).toEqual([]);
});

test('GS-27: the field microphone types into its own field and never reaches the assistant',async({page,context})=>{
 await context.grantPermissions(['microphone']);
 // A stub recognizer that hears "a short walk" as soon as it starts.
 await page.addInitScript(()=>{
  class Recognizer extends EventTarget{
   continuous=false;interimResults=false;lang='en';onresult:any=null;onend:any=null;onerror:any=null;onstart:any=null;
   start(){setTimeout(()=>{
    const result=Object.assign([{transcript:'a short walk',confidence:1}],{isFinal:true});
    const event=Object.assign(new Event('result'),{resultIndex:0,results:[result]});
    this.onstart?.(new Event('start'));this.onresult?.(event);this.dispatchEvent(event);
    this.onend?.(new Event('end'));this.dispatchEvent(new Event('end'));
   },50)}
   stop(){this.onend?.(new Event('end'))}
   abort(){this.stop()}
  }
  (window as any).SpeechRecognition=Recognizer;(window as any).webkitSpeechRecognition=Recognizer;
 });
 const sent=requests(page);
 await load(page,F_THINK(),'/?step=thinking&item=A1');
 const field=page.getByLabel("Today's engagement with Mind",{exact:true});
 await button(page,/^Dictate into /).first().click();
 await expect(field).toHaveValue('a short walk');
 // The browser's own recognizer heard it, so nothing went to the server at all (GUI page 25).
 expect(sent.filter(r=>r.path.startsWith('/api/chatkit'))).toEqual([]);
 await expect(page.getByRole('dialog',{name:'Assistant'})).toHaveCount(0);
});

test('R1 M3: on a workspace the page names its own item, and on the thinking list it names none',async({page})=>{
 await page.addInitScript(()=>{delete (window as any).SpeechRecognition;delete (window as any).webkitSpeechRecognition});
 const sent=requests(page);
 await load(page,F_PLAN(),'/?view=workspace&item=A2');
 const ask=async()=>{
  const bar=page.getByRole('textbox',{name:'Tell LifeBuckets what to do',exact:true});
  await bar.fill('What is this?');await bar.press('Enter');
  const sheet=page.getByRole('dialog',{name:'Assistant'});
  await expect(sheet).toContainText('simulated answer');await button(sheet,'Close the assistant').click();
 };
 await ask();
 await page.goto('/?step=thinking');await loaded(page);await ask();
 const [workspace,listing]=sent.filter(r=>r.path==='/api/chatkit/command').map(r=>r.body);
 expect(workspace).toMatchObject({screen:'workspace',item:'A2'});
 expect(workspace.itemIds).toEqual(expect.arrayContaining(['A2','A21']));
 expect(listing.screen).toBe('thinking');expect(listing).not.toHaveProperty('item');
});
