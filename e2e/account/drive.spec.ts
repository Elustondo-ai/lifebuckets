import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,member,driveReport,addFolder,addTracker,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// Connect Google Drive and Disconnect Google (GUI pages 28 and 32; UI model page 21's DC-40, DC-54, DC-55, DC-58 and
// DC-59; S012-AC03, AC04, AC19). Consent is the local stand-in for Google's page, so no live Google call is made.
const VIEW={timezoneId:'UTC',viewport:{width:375,height:812}};
test.use(VIEW);
const TODAY=new Date().toISOString().slice(0,10);
const at=(day:string)=>new Date(day+'T12:00:00Z');
const notice=(page:Page)=>page.getByRole('region',{name:'Where your work is saved'});
const dialog=(page:Page)=>page.getByRole('dialog',{name:'Google Drive'});
/** The simulated Drive's files in one account's My Drive, found by walking each file's parents up to its root. */
async function filesOf(name:string){
 const all=(await driveReport()).files as Record<string,any>,root='root:'+name+'@example.test';
 const inside=(id:string,depth=0):boolean=>id===root||(depth<20&&!!all[id]&&all[id].parents.some((p:string)=>inside(p,depth+1)));
 return Object.entries(all).filter(([id,f])=>id!==root&&f.parents.some((p:string)=>inside(p))).map(([,f])=>f);
}
async function register(page:Page,name='fresh'){
 await page.clock.setFixedTime(at(TODAY));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill(name+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Register with your Google account'}).click();
 await expect(notice(page)).toBeVisible();
}
async function logIn(page:Page,name='owner'){
 await page.clock.setFixedTime(at(TODAY));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill(name+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
}
/** Connect Google Drive from local mode, through consent, to the folder browser at My Drive. */
async function toFolders(page:Page){
 await notice(page).getByRole('button',{name:'Connect Google Drive',exact:true}).click();
 await dialog(page).getByRole('button',{name:'Connect Google Drive',exact:true}).click();
 await expect(dialog(page).getByRole('heading',{name:'Choose your LifeBuckets folder'})).toBeVisible();
}
const folderRow=(page:Page,name:string)=>dialog(page).getByRole('list',{name:'Folders'}).getByRole('button',{name,exact:true});
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('DC-59 and DC-39: connecting an empty folder creates one tracker and History there, and the local work moves with it',async({page})=>{
 await addFolder('fresh','Life');
 await register(page);
 await page.getByRole('button',{name:/^Open today/}).click();
 await toFolders(page);
 await folderRow(page,'Life').click();
 await dialog(page).getByRole('button',{name:'Choose this folder',exact:true}).click();
 await expect(dialog(page).getByRole('heading',{name:'Your tracker is in Google Drive.'})).toBeVisible();
 await expect(dialog(page).getByRole('link',{name:'Open in Google Sheets ↗'})).toBeVisible();
 await dialog(page).getByRole('button',{name:'Continue',exact:true}).click();
 const mine=await member('fresh');
 expect(mine.state).toBe('linked');
 const all=await filesOf('fresh');
 expect(all.filter(f=>f.mimeType==='application/vnd.google-apps.spreadsheet').map(f=>f.name)).toEqual(['LifeBuckets']);
 expect(all.filter(f=>f.name==='History')).toHaveLength(1);
 // The open day came with the local work.
 await page.reload();await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
 await expect(page.locator('.cycle-screen')).not.toHaveAttribute('data-screen','new-day');
 await expect(notice(page)).toHaveCount(0);
});

test('DC-59: a folder holding two trackers offers both, and nothing changes until one is chosen',async({page})=>{
 const root=await addFolder('fresh','Life');
 const first=await addTracker('fresh','Tracker one',root),second=await addTracker('fresh','Tracker two',root);
 await register(page);
 await toFolders(page);
 await folderRow(page,'Life').click();
 await dialog(page).getByRole('button',{name:'Choose this folder',exact:true}).click();
 const choose=dialog(page).getByRole('region',{name:'A tracker is already in this folder'});
 await expect(choose.getByRole('button',{name:'Use this tracker, Tracker one'})).toBeVisible();
 await expect(choose.getByRole('button',{name:'Use this tracker, Tracker two'})).toBeVisible();
 expect((await member('fresh')).state).toBe('local');
 expect((await filesOf('fresh')).filter(f=>f.mimeType==='application/vnd.google-apps.spreadsheet')).toHaveLength(2);
 await choose.getByRole('button',{name:'Use this tracker, Tracker two'}).click();
 await expect(dialog(page).getByRole('heading',{name:'Your tracker is in Google Drive.'})).toBeVisible();
 const mine=await member('fresh');
 expect([mine.state,mine.trackerId]).toEqual(['linked',second]);
 expect((await filesOf('fresh')).filter(f=>f.mimeType==='application/vnd.google-apps.spreadsheet')).toHaveLength(2);   // none made
 expect(first).not.toBe(second);
});

test('DC-40: a denied consent and Not now leave the account local with nothing stored or created',async({page})=>{
 await register(page);
 await notice(page).getByRole('button',{name:'Connect Google Drive',exact:true}).click();
 await dialog(page).getByRole('button',{name:'Not now',exact:true}).click();
 await expect(dialog(page)).toHaveCount(0);
 expect((await member('fresh')).state).toBe('local');
 expect(await filesOf('fresh')).toEqual([]);
});

test('DC-58: an account off the allowlist registers and works locally, and Connect Google Drive is not offered',async({page})=>{
 await resetLinks({members:['owner','other']});   // matrix keeps its link, with no membership and no allowlist entry
 await register(page,'matrix');
 await expect(notice(page).getByRole('button',{name:'Connect Google Drive'})).toHaveCount(0);
 await page.getByRole('button',{name:/^Account/}).click();
 await expect(page.locator('#account-panel').getByRole('button',{name:'Connect Google Drive',exact:true})).toHaveAttribute('aria-disabled','true');
 const mine=await member('matrix');
 expect([mine.state,mine.trackerId??null]).toEqual(['local',null]);
 expect(await filesOf('matrix')).toEqual([]);
});

test('DC-54: Disconnect Google keeps the membership and its IDs, ends Drive access, and Reconnect resumes the same tracker',async({page})=>{
 await logIn(page);
 const before=await member('owner');
 await page.getByRole('button',{name:/^Account/}).click();
 await page.locator('#account-panel').getByRole('button',{name:'Disconnect Google',exact:true}).click();
 const confirm=page.getByRole('dialog',{name:'Disconnect Google?'});
 await confirm.getByRole('button',{name:'Disconnect',exact:true}).click();
 await expect(page.getByText('Google is disconnected. Your files are still in Drive.')).toBeVisible();
 const after=await member('owner');
 expect([after.state,after.trackerId,after.rootId,after.historyId,after.disconnected])
  .toEqual(['linked',before.trackerId,before.rootId,before.historyId,true]);
 await page.reload();
 const approval=page.getByRole('region',{name:'Google Drive needs approval'});
 await expect(approval).toBeVisible();
 await approval.getByRole('button',{name:'Reconnect Google',exact:true}).click();
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
 const back=await member('owner');
 expect([back.trackerId,back.disconnected??false]).toEqual([before.trackerId,false]);
});
