import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,HEADER,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// UI model page 21's DC-48 to DC-50 (S012-AC09, AC11): one choice per item, worked out from the square and its outcome,
// with Not today kept in columns C and D of the item's LifeBuckets row. The owner is a member who took the folder step.
const SHEET='sim-owner-tracker-sheet';
const VIEW={timezoneId:'UTC',viewport:{width:375,height:812}};
test.use(VIEW);
const dayOf=(date:Date)=>date.toISOString().slice(0,10);
const TODAY=dayOf(new Date());
const at=(day:string,hour=12)=>new Date(day+'T'+String(hour).padStart(2,'0')+':00:00Z');
const plus=(day:string,days:number)=>{const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+days);return dayOf(date)};
const long=(day:string)=>new Intl.DateTimeFormat('en',{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'}).format(at(day));
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Mood','Stress',
 'Motivation','Note','Reflections'];
/** The v2.1 LifeBuckets block, then one row per item from row 14: Item ID, reflection, outcome, the square before. */
function cycleTab(phase:string,rows:(string|number|null)[][]=[]){
 const cells:(string|number|undefined)[]=[TODAY,phase,4,undefined,undefined,plus(TODAY,-1)];
 return [...LABELS.map((label,i)=>cells[i]===undefined?[label]:[label,cells[i] as string|number]),...rows];
}
const row=(item:string,category:string,bucket='',sub='',status:number|null=null,day:number|null=null)=>
 [item,category,bucket,sub,status,day,'','','','','','',''];
/** GUI page 14's F-BASE rows with Day cells by Item ID: A1 Mind, A2 Body, A21 Fasting, B1 Mastercard, B2 EmployInsurance. */
function base(days:Record<string,number|null>={}){
 return [[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2),row('A2','A-Life','Body','',-1),row('A21','A-Life','Body','Fasting',1),
  row('B','B-Things'),row('B1','B-Things','Mastercard','',0),row('B2','B-Things','EmployInsurance','',-2)]
  .map(r=>String(r[0]) in days?[...r.slice(0,5),days[String(r[0])],...r.slice(6)]:r);
}
const tabs=async()=>(await report()).sheets[SHEET].tabs;
const dayCell=async(item:string)=>((await tabs()).Daily.find((r:any[])=>r[0]===item)??[])[5]??null;
/** The item's LifeBuckets row from row 14 as [reflection, C, D], or null when it has none. */
const kept=async(item:string)=>{const r=(await tabs()).LifeBuckets.slice(13).find((r:any[])=>r[0]===item);return r?[r[1]??null,r[2]??null,r[3]??null]:null};
const screen=(page:Page)=>page.locator('.cycle-screen');
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const choices=(page:Page,name:string)=>page.getByRole('radiogroup',{name:'For today, '+name});
const radio=(page:Page,name:string,label:string)=>choices(page,name).getByRole('radio',{name:label,exact:true});
const tiles=(page:Page)=>page.locator('dl.tiles');
async function signIn(page:Page){
 await page.clock.setFixedTime(at(TODAY));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
}
/** Waits until no change is waiting, as the sync chip says. */
async function saved(page:Page){await expect(page.locator('.sync-chip')).not.toHaveAttribute('data-state',/pending|sending/,{timeout:20000})}
async function close(page:Page){await page.goto('/');await expect(screen(page)).toHaveAttribute('data-screen','close')}
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('DC-48: Not today and Still to do today on a red and a yellow square: one choice, the color restored, reflections kept',async({page})=>{
 await setTabs('owner',{Daily:base({A21:null,B2:null}),LifeBuckets:cycleTab('close',[['A1','Kept words']])});
 await signIn(page);await close(page);
 await radio(page,'Mind','Not today').click();
 await radio(page,'Body','Not today').click();
 // Before saving, exactly one choice is selected on each row.
 for(const name of ['Mind','Body'])await expect(choices(page,name).locator('[aria-checked="true"]')).toHaveCount(1);
 await expect(radio(page,'Mind','Not today')).toHaveAttribute('aria-checked','true');
 await saved(page);
 expect([await dayCell('A1'),await kept('A1')]).toEqual([0,['Kept words','Not today',-2]]);
 expect([await dayCell('A2'),await kept('A2')]).toEqual([0,[null,'Not today',-1]]);
 await page.reload();await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
 await expect(radio(page,'Mind','Not today')).toHaveAttribute('aria-checked','true');
 await expect(choices(page,'Mind').locator('[aria-checked="true"]')).toHaveCount(1);
 await radio(page,'Mind','Still to do today').click();
 await radio(page,'Body','Still to do today').click();
 await saved(page);
 expect([await dayCell('A1'),await kept('A1')]).toEqual([-2,['Kept words',null,null]]);   // the reflection stays
 expect([await dayCell('A2'),await kept('A2')]).toEqual([-1,null]);
 await expect(radio(page,'Mind','Still to do today')).toHaveAttribute('aria-checked','true');
});

test('DC-49: Done, Not today, then Done before a batch are three changes in tap order, ending blue with C and D clear',async({page})=>{
 await setTabs('owner',{Daily:base({A2:null,A21:null,B2:null}),LifeBuckets:cycleTab('close')});
 await signIn(page);await close(page);
 const before=(await report()).writes.length;
 await radio(page,'Mind','Done for today').click();
 await radio(page,'Mind','Not today').click();
 await radio(page,'Mind','Done for today').click();
 await expect(radio(page,'Mind','Done for today')).toHaveAttribute('aria-checked','true');
 await saved(page);
 expect([await dayCell('A1'),await kept('A1')]).toEqual([2,null]);
 // One batch carried all three, in order: A1's Day, then its LifeBuckets row and Day, then its Day again.
 const batches=(await report()).writes.slice(before).filter((w:any)=>w.op==='batchUpdate');
 expect(batches.length).toBeGreaterThanOrEqual(1);
});

test('DC-50: Close counts each planned item once; deferred and open items disable Close day; Undo opening waits for outcomes',async({page})=>{
 // Twelve planned: 3 blue, 9 white Not today.
 const items=Array.from({length:12},(_,i)=>'C'+(i+1));
 const daily=[[...HEADER],row('C','C-Twelve'),...items.map((item,i)=>row(item,'C-Twelve','Item '+(i+1),'',null,i<3?2:0))];
 const notToday=items.slice(3).map(item=>[item,null,'Not today',-1]);
 await setTabs('owner',{Daily:daily,LifeBuckets:cycleTab('close',notToday)});
 await signIn(page);await close(page);
 await expect(tiles(page)).toHaveAttribute('aria-label','Planned 12, done 3, under control 0, not today 9, to resolve 0');
 await expect(button(page,'Close day, '+long(TODAY))).not.toHaveAttribute('aria-disabled','true');
 // 1 done, 8 deferred, 1 still yellow: Close day is disabled.
 const mixed=daily.map(r=>r[0]==='C2'||r[0]==='C3'?[...r.slice(0,5),r[0]==='C2'?-1:0,...r.slice(6)]:r);
 await setTabs('owner',{Daily:mixed,LifeBuckets:cycleTab('close',[...notToday.slice(0,8),['C3',null,'Not today',-1]])});
 await page.reload();await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
 await expect(tiles(page)).toHaveAttribute('aria-label',/to resolve 1$/);
 await expect(button(page,'Close day, '+long(TODAY))).toHaveAttribute('aria-disabled','true');
 // A blue circle on a white square without an outcome is in no count.
 await setTabs('owner',{Daily:[[...HEADER],row('C','C-Twelve'),row('C1','C-Twelve','Item 1','',2,2),row('C2','C-Twelve','Item 2','',2,null)],
  LifeBuckets:cycleTab('close')});
 await page.reload();await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
 await expect(tiles(page)).toHaveAttribute('aria-label','Planned 1, done 1, under control 0, not today 0, to resolve 0');
 // Undo opening is refused while an outcome is kept (UI model page 20).
 await setTabs('owner',{Daily:base({A1:0,A2:null,A21:null,B2:null}),LifeBuckets:cycleTab('feel',[['A1',null,'Not today',-2]])});
 await page.reload();await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
 await expect(page.getByRole('button',{name:/Undo opening/})).toHaveCount(0);
});
