import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,useSharedFolders,shareFolder,folderLink,addFolder,member,linksDoc,driveReport,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// SPRINT-013's Connect (S013-AC01, AC02, AC06): share a folder, paste its link, approve Google. Consent is the local
// stand-in for Google's page, and the simulated Drive holds each identity to what phase 1 saw on real Google.
test.use({timezoneId:'UTC',viewport:{width:375,height:812}});
const dialog=(page:Page)=>page.getByRole('dialog',{name:'Google Drive'});
const notice=(page:Page)=>page.getByRole('region',{name:'Where your work is saved'});
const approve=(page:Page)=>dialog(page).getByRole('button',{name:'Approve with Google',exact:true});
async function register(page:Page){
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('fresh@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Register with your Google account'}).click();
 await expect(notice(page)).toBeVisible();
}
const open=(page:Page)=>notice(page).getByRole('button',{name:'Connect Google Drive',exact:true}).click();
async function paste(page:Page,id:string){
 await dialog(page).getByLabel('Folder link').fill(folderLink(id));
 await dialog(page).getByRole('button',{name:'Check link',exact:true}).click();
}
const inFolder=async(id:string)=>Object.values((await driveReport()).files as Record<string,any>).filter(f=>f.parents.includes(id)).map(f=>f.name).sort();
test.beforeEach(async()=>{await resetTracker();await resetLinks({members:[]});await useSharedFolders()});

test('share, paste the link, approve: the tracker lands in the folder, today’s work moves with it, and the app carries on from there',async({page})=>{
 const folder=await addFolder('fresh','Life');
 await register(page);
 await page.getByRole('button',{name:/^Open today/}).click();
 await expect(page.locator('.cycle-screen')).not.toHaveAttribute('data-screen','new-day');
 await open(page);
 await expect(dialog(page).getByText('lifebuckets-drive@demo-lifebuckets.iam.gserviceaccount.com')).toBeVisible();
 await expect(approve(page)).toHaveAttribute('aria-disabled','true');
 // The link before the share: it says so, in time to fix it, and Google was never opened.
 await paste(page,folder);
 await expect(dialog(page).getByRole('alert')).toHaveText(/can't open that folder yet/);
 await shareFolder(folder,'reader');
 await dialog(page).getByRole('button',{name:'Check link',exact:true}).click();
 await expect(dialog(page).getByRole('alert')).toHaveText(/Change its role to Editor/);
 await shareFolder(folder);
 await dialog(page).getByRole('button',{name:'Check link',exact:true}).click();
 await expect(dialog(page).getByText('✓ LifeBuckets can open it')).toBeVisible();
 await approve(page).click();
 await expect(dialog(page).getByRole('heading',{name:'Your folder is connected.'})).toBeVisible();
 expect(await inFolder(folder)).toEqual(['History','LifeBuckets']);
 await dialog(page).getByRole('button',{name:'Continue',exact:true}).click();
 await expect(dialog(page)).toHaveCount(0);await expect(notice(page)).toHaveCount(0);
 const mine=await member('fresh');
 expect([mine.state,mine.rootId]).toEqual(['linked',folder]);
 expect((await linksDoc('folders/'+folder)).uid).toBe('fresh');
 await page.reload();
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
 await expect(page.locator('.cycle-screen')).not.toHaveAttribute('data-screen','new-day');
});

test('a blocked pop-up approves in this window, and the pasted link survives the trip to Google',async({page})=>{
 const folder=await addFolder('fresh','Life');await shareFolder(folder);
 await register(page);
 await page.evaluate(()=>{window.open=()=>null});
 await open(page);await paste(page,folder);
 await approve(page).click();
 await dialog(page).getByRole('button',{name:'Continue in this window',exact:true}).click();
 await expect(dialog(page).getByRole('heading',{name:'Your folder is connected.'})).toBeVisible();
 expect(page.url()).not.toContain('code=');
 expect(await inFolder(folder)).toEqual(['History','LifeBuckets']);
});

test('someone else’s folder is refused after approval, with nothing made, and the right one then connects without approving again',async({page})=>{
 const theirs=await addFolder('other','Theirs');await shareFolder(theirs);
 const mine=await addFolder('fresh','Mine');await shareFolder(mine);
 await register(page);await open(page);await paste(page,theirs);
 await approve(page).click();
 await expect(dialog(page).getByRole('alert')).toHaveText(/belongs to another Google account/);
 expect(await inFolder(theirs)).toEqual([]);expect((await member('fresh')).state).toBe('local');
 await paste(page,mine);
 await dialog(page).getByRole('button',{name:'Connect this folder',exact:true}).click();
 await expect(dialog(page).getByRole('heading',{name:'Your folder is connected.'})).toBeVisible();
 expect(await inFolder(mine)).toEqual(['History','LifeBuckets']);
});
