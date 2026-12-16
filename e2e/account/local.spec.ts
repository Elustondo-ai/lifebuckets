import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,member,report,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// Local mode (GUI page 27; UI model page 21's DC-34, DC-46 and DC-51; S012-AC02, AC07): a registered account works
// from the starter in this browser, says so on every screen, closes a day into a browser snapshot, and has no assistant.
const VIEW={timezoneId:'UTC',viewport:{width:375,height:812}};
test.use(VIEW);
const TODAY=new Date().toISOString().slice(0,10);
const at=(day:string)=>new Date(day+'T12:00:00Z');
const long=(day:string)=>new Intl.DateTimeFormat('en',{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'}).format(at(day));
const screen=(page:Page)=>page.locator('.cycle-screen');
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const notice=(page:Page)=>page.getByRole('region',{name:'Where your work is saved'});
async function shows(page:Page,name:string){await expect(screen(page)).toHaveAttribute('data-screen',name);await expect(notice(page)).toBeVisible()}
async function register(page:Page,name='fresh'){
 await page.clock.setFixedTime(at(TODAY));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill(name+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Register with your Google account'}).click();
 await expect(notice(page)).toBeVisible();
}
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('DC-34 and DC-46: a whole day in local mode, with the local notice on every screen, closes into this browser',async({page})=>{
 const sheetsBefore=JSON.stringify((await report()).sheets);
 await register(page);
 await expect(page.getByRole('button',{name:'Saved in this browser. Show details'})).toHaveAttribute('data-state','saved');
 await shows(page,'new-day');
 await button(page,'Open today, '+long(TODAY)).click();await shows(page,'awareness');
 await button(page,'Continue to Feel').click();await shows(page,'check-in');
 await button(page,'Start planning').click();await shows(page,'overview');
 await page.goto('/?step=thinking');await shows(page,'thinking');
 // The starter comes with a bucket already planned, so thinking opens on its list; Skip leads to the end.
 await page.getByRole('button',{name:/^Start: /}).click();await button(page,'Skip the rest and see the list').click();
 await button(page,'Start Do').click();await shows(page,'do');
 await button(page,'Go to Close').click();await shows(page,'close');
 await button(page,'Close day, '+long(TODAY)).click();
 await expect(page.getByText('Saved in this browser.')).toBeVisible();
 await shows(page,'closed');
 // The day was kept in this browser: the server learned only the content-free markers, and no Sheet changed.
 const after=await member('fresh');
 expect([after.state,after.lastSnapshotDay,after.snapshots]).toEqual(['local',TODAY,1]);
 expect(JSON.stringify((await report()).sheets)).toBe(sheetsBefore);
 // The close survives a reload: the next day is offered.
 await page.reload();await expect(notice(page)).toBeVisible();
 await expect(screen(page)).toHaveAttribute('data-screen',/closed|new-day/);
});

test('DC-34: offline, Register and Log in are disabled',async({page,context})=>{
 await page.goto('/');
 await expect(page.getByRole('button',{name:'Register with your Google account'})).toBeVisible();   // loaded before the connection goes
 await context.setOffline(true);
 await expect(page.getByRole('button',{name:'Register with your Google account'})).toHaveAttribute('aria-disabled','true');
 await expect(page.getByRole('button',{name:'Log in with your Google account'})).toHaveAttribute('aria-disabled','true');
 await context.setOffline(false);
});

test('DC-51: in local mode the assistant says it works once the tracker is in Google Drive, and nothing is asked',async({page})=>{
 await resetLinks({members:['other','matrix']});   // the owner, who has the assistant, registers into local mode
 await register(page,'owner');
 await button(page,'Open today, '+long(TODAY)).click();await shows(page,'awareness');
 const asked:string[]=[];
 page.on('request',request=>{if(request.url().includes('/api/chatkit/ask'))asked.push(request.url())});
 // GUI page 27: for the owner the round microphone shows dimmed, and a tap explains why.
 await page.getByRole('button',{name:'Ask the assistant'}).click();
 await expect(page.getByText('The assistant works once your tracker is in Google Drive.')).toBeVisible();
 expect(asked).toEqual([]);
});
