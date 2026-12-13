import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,member,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// Register and Log in (GUI page 26; UI model page 21's DC-32, DC-33, DC-35 and DC-36; S012-AC01, AC02, AC13).
// `fresh` has no membership and is on the Drive allowlist; `owner` is a member linked through the folder step.
const VIEW={timezoneId:'UTC',viewport:{width:375,height:812}};
test.use(VIEW);
const TODAY=new Date().toISOString().slice(0,10);
const at=(day:string)=>new Date(day+'T12:00:00Z');
const registerButton=(page:Page)=>page.getByRole('button',{name:'Register with your Google account'});
const loginButton=(page:Page)=>page.getByRole('button',{name:'Log in with your Google account'});
const notice=(page:Page)=>page.getByRole('region',{name:'Where your work is saved'});
async function fill(page:Page,name:string,{trusted=true}:{trusted?:boolean}={}){
 await page.clock.setFixedTime(at(TODAY));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill(name+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 if(trusted)await page.getByLabel('Remember data').check();
}
async function signOut(page:Page){
 await page.getByRole('button',{name:/^Account/}).click();
 await page.locator('#account-panel').getByRole('button',{name:'Sign out',exact:true}).click();
 await expect(loginButton(page)).toBeVisible();
}
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('DC-32: Log in with no account offers Register, Use another Google account and Cancel, and creates nothing',async({page})=>{
 await fill(page,'fresh');
 await loginButton(page).click();
 await expect(page.getByText('There\'s no LifeBuckets account for this Google account.')).toBeVisible();
 for(const name of ['Register','Use another Google account','Cancel'])await expect(page.getByRole('button',{name,exact:true})).toBeVisible();
 expect(await member('fresh')).toBeNull();
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(loginButton(page)).toBeVisible();
 expect(await member('fresh')).toBeNull();
});

test('DC-33: Register makes one local membership from the starter; a member\'s Register logs in and changes nothing',async({page})=>{
 await fill(page,'fresh');
 await registerButton(page).dblclick();
 await expect(notice(page)).toBeVisible();
 const first=await member('fresh');
 expect(first).toMatchObject({state:'local'});
 await page.reload();await expect(notice(page)).toBeVisible();
 expect((await member('fresh')).regId).toBe(first.regId);
 // A linked member who taps Register is logged in instead, with one line, and nothing changes.
 await signOut(page);
 const owner=await member('owner');
 await fill(page,'owner');
 await registerButton(page).click();
 await expect(page.getByText('You already have an account, so you\'re logged in. Nothing changed.')).toBeVisible();
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
 expect(await member('owner')).toEqual(owner);
});

test('DC-36: signing out keeps a local tracker in the browser, and logging in again reopens it',async({page})=>{
 await fill(page,'fresh');
 await registerButton(page).click();
 await expect(notice(page)).toBeVisible();
 await page.getByRole('button',{name:/^Open today/}).click();
 await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','awareness');
 await signOut(page);
 await expect(page.getByText('Signed out. Your buckets stay in this browser; log in here to continue.')).toBeVisible();
 await fill(page,'fresh');
 await loginButton(page).click();
 await expect(notice(page)).toBeVisible();
 await expect(page.locator('.cycle-screen')).not.toHaveAttribute('data-screen','new-day');   // today is still open
});

test('DC-35: after Close account, registering again gives a new regId and the starter',async({page})=>{
 await fill(page,'fresh');
 await registerButton(page).click();
 await expect(notice(page)).toBeVisible();
 const before=(await member('fresh')).regId;
 await page.getByRole('button',{name:/^Account/}).click();
 await page.getByRole('button',{name:'Close account…',exact:true}).click();
 const first=page.getByRole('dialog',{name:'Close your LifeBuckets account?'});
 await first.getByRole('button',{name:'Continue',exact:true}).click();
 const second=page.getByRole('dialog',{name:'Close your LifeBuckets account?'});
 await second.getByRole('textbox',{name:'Type CLOSE'}).fill('close');
 await second.getByRole('button',{name:'Close account',exact:true}).click();
 await expect(page.getByRole('region',{name:'Your account is closed'})).toBeVisible();
 expect(await member('fresh')).toBeNull();
 await fill(page,'fresh');
 await registerButton(page).click();
 await expect(notice(page)).toBeVisible();
 const again=await member('fresh');
 expect(again.regId).not.toBe(before);
 await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','new-day');
});
