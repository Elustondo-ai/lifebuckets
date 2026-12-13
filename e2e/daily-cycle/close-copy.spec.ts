import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,setDriveFailure,driveReport,addFolder,HEADER,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// The browser side of Close day into a copy (UI model pages 17, 18 and 21; GUI page 29; S012-AC05, AC06): the copy's name
// on Closed, the History tab untouched, failures leaving the day open with page 29's words, and the folder step for a
// member linked before folders (DC-42, DC-53). The server side, with every failure injected, is server/tests/test_day_copy.py.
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
function cycleTab(day:string|undefined,phase:string|undefined,revision=4,rows:(string|number|null)[][]=[]){
 const cells:(string|number|undefined)[]=[day,phase,revision,undefined,undefined,plus(TODAY,-2)];
 return [...LABELS.map((label,i)=>cells[i]===undefined?[label]:[label,cells[i] as string|number]),...rows];
}
const row=(item:string,category:string,bucket='',sub='',status:number|null=null,day:number|null=null)=>
 [item,category,bucket,sub,status,day,'','','','','','',''];
/** Nothing left to resolve: A1 done, A2 a white Not today, the rest unplanned. */
const DAILY=[[...HEADER],row('A','A-Life'),row('A1','A-Life','Mind','',-2,2),row('A2','A-Life','Body','',-1,0),
 row('B','B-Things'),row('B1','B-Things','Mastercard','',0)];
const HISTORY=[['Day','Closed at','Item ID'],['2026-11-01','2026-11-01T21:00:00Z','A']];
const tabs=async()=>(await report()).sheets[SHEET].tabs;
const screen=(page:Page)=>page.locator('.cycle-screen');
const closeButton=(page:Page,day=TODAY)=>page.getByRole('button',{name:'Close day, '+long(day),exact:true});
async function signIn(page:Page){
 await page.clock.setFixedTime(at(TODAY));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
}
const copies=async()=>Object.entries((await driveReport()).files as Record<string,any>).map(([id,f])=>({id,...f})).filter(f=>f.appProperties?.role==='copy');
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('DC-43: Close day copies the tracker into History, names the copy on Closed, and never writes the History tab',async({page})=>{
 await setTabs('owner',{Daily:DAILY,LifeBuckets:cycleTab(TODAY,'close',4,[['A2',null,'Not today',-1]]),History:HISTORY});
 await signIn(page);
 await expect(screen(page)).toHaveAttribute('data-screen','close');
 await closeButton(page).click();
 await expect(screen(page)).toHaveAttribute('data-screen','closed');
 const [copy]=await copies();
 expect(copy.name).toMatch(new RegExp('^'+TODAY+' — LifeBuckets — '+TODAY+'T\\d{2}-\\d{2}-\\d{2}Z$'));
 await expect(page.getByText('Saved to History as '+copy.name)).toBeVisible();
 const after=await tabs();
 expect(after.History).toEqual(HISTORY);                                   // no row appended
 expect(after.LifeBuckets.slice(13).every((r:any[])=>r.every(c=>c===null||c===''))).toBe(true);   // C and D reset
 expect(after.Daily.slice(1).map((r:any[])=>r[5]??null)).toEqual([null,null,null,null,null]);
 expect((await report()).sheets[copy.id]?.tabs.LifeBuckets[13]).toEqual(['A2',null,'Not today',-1]);  // the copy kept C and D
});

test('DC-44: a refused copy leaves the day open with page 29\'s words; a copy that fails its check is kept and named',async({page})=>{
 await setTabs('owner',{Daily:DAILY,LifeBuckets:cycleTab(TODAY,'close'),History:HISTORY});
 await signIn(page);
 await setDriveFailure(['copy_refused']);
 await closeButton(page).click();
 await expect(page.getByRole('alert')).toContainText(/Your day is still open\. The copy couldn.t be saved\./);
 await expect(screen(page)).toHaveAttribute('data-screen','close');
 await setDriveFailure(['copy_differs']);
 await closeButton(page).click();
 await expect(page.getByRole('alert')).toContainText(/The copy couldn.t be checked\./);
 await expect(page.getByRole('alert')).toContainText('(not verified)');
 const [marked]=await copies();
 expect(marked.name.startsWith('(not verified) ')).toBe(true);
 await setDriveFailure([]);
 await closeButton(page).click();
 await expect(screen(page)).toHaveAttribute('data-screen','closed');
 expect((await copies()).filter(f=>!f.name.startsWith('(not verified)'))).toHaveLength(1);
 expect((await tabs()).History).toEqual(HISTORY);
});

test('DC-42: a member linked before folders is asked for a folder at Close day; after the step, the next tap closes',async({page})=>{
 await resetLinks({folder:false});
 await addFolder('owner','Saved days');
 await setTabs('owner',{Daily:DAILY,LifeBuckets:cycleTab(TODAY,'close'),History:HISTORY});
 await signIn(page);
 await closeButton(page).click();
 const step=page.getByRole('region',{name:'Choose where saved days go'});
 await expect(step).toBeVisible();
 expect((await tabs()).LifeBuckets[0][1]).toBe(TODAY);                    // the day stays open
 await step.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(screen(page)).toHaveAttribute('data-screen','close');
 await closeButton(page).click();
 await page.getByRole('region',{name:'Choose where saved days go'}).getByRole('button',{name:'Choose a folder',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Google Drive'});
 await dialog.getByRole('button',{name:'Connect Google Drive',exact:true}).click();
 await expect(dialog.getByRole('heading',{name:'Choose your LifeBuckets folder'})).toBeVisible();
 await dialog.getByRole('list',{name:'Folders'}).getByRole('button',{name:'Saved days',exact:true}).click();
 await dialog.getByRole('button',{name:'Choose this folder',exact:true}).click();
 await expect(page.getByText('Saved days now go to your folder.')).toBeVisible();
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await closeButton(page).click();
 await expect(screen(page)).toHaveAttribute('data-screen','closed');
 expect(await copies()).toHaveLength(1);
 expect((await tabs()).History).toEqual(HISTORY);
});
