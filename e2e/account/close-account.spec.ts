import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,member,report,driveReport,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// Close account (GUI page 30; UI model page 21's DC-47; S012-AC13): two confirmations, the second needing the typed
// word; a cancel or a wrong word changes nothing; once done, the grant is revoked, no Drive file or tracker cell
// changes, the day stays as it was, and the account is gone. A local account is offered its data first.
const SHEET='sim-owner-tracker-sheet';
const VIEW={timezoneId:'UTC',viewport:{width:375,height:812}};
test.use(VIEW);
const TODAY=new Date().toISOString().slice(0,10);
const at=(day:string)=>new Date(day+'T12:00:00Z');
const TITLE='Close your LifeBuckets account?';
async function signIn(page:Page,name:string,intent:'Register'|'Log in'='Log in'){
 await page.clock.setFixedTime(at(TODAY));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill(name+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:intent+' with your Google account'}).click();
}
async function openClose(page:Page){
 await page.getByRole('button',{name:/^Account/}).click();
 await page.locator('#account-panel').getByRole('button',{name:'Close account…',exact:true}).click();
 return page.getByRole('dialog',{name:TITLE});
}
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('DC-47: cancel and a wrong word change nothing; CLOSE ends the account and leaves Drive and the tracker as they were',async({page})=>{
 await signIn(page,'owner');
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
 const before=await member('owner');
 const filesBefore=JSON.stringify((await driveReport()).files);
 const tabsBefore=JSON.stringify((await report()).sheets[SHEET].tabs);
 // Cancel on the first dialog.
 let dialog=await openClose(page);
 await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(page.getByRole('dialog',{name:TITLE})).toHaveCount(0);
 expect(await member('owner')).toEqual(before);
 // A wrong word keeps the button disabled; Cancel on the second dialog.
 dialog=await openClose(page);
 await dialog.getByRole('button',{name:'Continue',exact:true}).click();
 const word=page.getByRole('dialog',{name:TITLE}).getByRole('textbox',{name:'Type CLOSE'});
 const confirm=page.getByRole('dialog',{name:TITLE}).getByRole('button',{name:'Close account',exact:true});
 await word.fill('CLOSED');
 await expect(confirm).toHaveAttribute('aria-disabled','true');
 await confirm.click({force:true});
 expect(await member('owner')).toEqual(before);
 await page.getByRole('dialog',{name:TITLE}).getByRole('button',{name:'Cancel',exact:true}).click();
 expect(await member('owner')).toEqual(before);
 // Completed.
 dialog=await openClose(page);
 await dialog.getByRole('button',{name:'Continue',exact:true}).click();
 await word.fill('close');
 await expect(confirm).not.toHaveAttribute('aria-disabled','true');
 await confirm.click();
 await expect(page.getByRole('region',{name:'Your account is closed'})).toBeVisible();
 expect(await member('owner')).toBeNull();
 expect(JSON.stringify((await driveReport()).files)).toBe(filesBefore);          // no Drive file changed
 expect(JSON.stringify((await report()).sheets[SHEET].tabs)).toBe(tabsBefore);   // the day stays as it was
});

test('DC-47: a local account is offered its data as an xlsx first, and its browser copy goes only after the server confirms',async({page})=>{
 await signIn(page,'fresh','Register');
 await expect(page.getByRole('region',{name:'Where your work is saved'})).toBeVisible();
 const dialog=await openClose(page);
 const download=page.waitForEvent('download');
 await dialog.getByRole('button',{name:'Download my data',exact:true}).click();
 expect((await download).suggestedFilename()).toBe('LifeBuckets-'+TODAY+'.xlsx');
 // A refused confirm keeps the browser copy and the account.
 await page.route('**/api/account/close/confirm',route=>route.fulfill({status:502,contentType:'application/json',
  body:JSON.stringify({error:'LifeBuckets couldn\'t remove its Google access, so nothing changed. Try again.',code:'revoke_failed'})}),{times:1});
 await dialog.getByRole('button',{name:'Continue',exact:true}).click();
 await page.getByRole('dialog',{name:TITLE}).getByRole('textbox',{name:'Type CLOSE'}).fill('CLOSE');
 await page.getByRole('dialog',{name:TITLE}).getByRole('button',{name:'Close account',exact:true}).click();
 await expect(page.getByRole('dialog',{name:TITLE}).getByRole('alert')).toBeVisible();
 expect((await member('fresh'))?.state).toBe('local');
 await page.getByRole('dialog',{name:TITLE}).getByRole('button',{name:'Close account',exact:true}).click();
 await expect(page.getByRole('region',{name:'Your account is closed'})).toBeVisible();
 expect(await member('fresh')).toBeNull();
 // The store is per uid and regId: lifebuckets-local.v1.<uid>.<regId> (app/data/local-store.ts).
 const stores=await page.evaluate(async()=>(await indexedDB.databases()).map(d=>d.name??'').filter(n=>n.startsWith('lifebuckets-local.v1.fresh.')));
 expect(stores).toEqual([]);
});
