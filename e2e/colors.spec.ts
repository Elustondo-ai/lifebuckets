import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,PASSWORD} from '../scripts/fixtures/seed.mjs';
const SHEET='sim-owner-tracker-sheet';
// Trusted, so that a reload keeps the session; a session-only sign-in rightly ends at reload. The map is only on Plan,
// so the suite reaches it through New day, Feel and the check-in.
async function login(page:Page,owner='owner'){
 await page.goto('/');await page.getByLabel('Email',{exact:true}).fill(owner+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('button',{name:/^Open today/}).click();
 await page.getByRole('button',{name:'Next: Check in',exact:true}).click();
 await page.getByRole('button',{name:'Next: Plan',exact:true}).click();
 await ready(page);
}
async function ready(page:Page){await expect(page.getByRole('button',{name:'Life',exact:true})).toBeVisible();await expect(page.locator('h2 time')).toBeVisible()}
async function expand(page:Page,name='Life'){await page.getByRole('button',{name,exact:true}).click()}
const row=(page:Page,code='A1')=>page.locator('[data-code="'+code+'"]');
const mark=(page:Page,kind:'Status'|'Action',color:string,code='A1')=>row(page,code).getByRole('button',{name:new RegExp('^'+kind+' for .+: '+color+'[.,]')});
/** The palette, through the hidden "More colors" button that screen readers reach after each mark. */
async function pick(page:Page,kind:'status'|'action',color:string,code='A1'){
 const more=row(page,code).getByRole('button',{name:new RegExp('^More colors, '+kind+' for ')});
 await more.focus();await page.keyboard.press('Enter');
 await page.getByRole('dialog').getByRole('button',{name:color,exact:true}).click();
}
const sheet=async()=>(await report()).sheets[SHEET].tabs;
const dailyWrites=async()=>(await report()).writes.filter((w:any)=>w.range?.startsWith('Daily!'));
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('a palette color writes its number into its own cell, and the palette offers all five',async({page},info)=>{
 await login(page);await expand(page);await page.setViewportSize({width:320,height:700});
 await expect(mark(page,'Status','green')).toBeVisible();
 await pick(page,'status','White');await expect(page.getByRole('dialog')).toHaveCount(0);
 await pick(page,'action','Blue');await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(mark(page,'Status','white')).toBeVisible();
 await expect(mark(page,'Action','blue')).toBeVisible();
 expect(await dailyWrites()).toEqual([{op:'update',sheet:SHEET,range:'Daily!E4',value:0},{op:'update',sheet:SHEET,range:'Daily!F4',value:2}]);
 // Shift+Enter opens the palette from the mark itself; Enter alone would ask for the next color.
 const trigger=mark(page,'Status','white');await trigger.focus();await page.keyboard.press('Shift+Enter');
 const palette=page.getByRole('dialog');
 expect(await palette.locator('.color-choices button').allTextContents()).toEqual(['Blue','Green','White✓','Yellow','Red']);
 await expect(palette.getByRole('button',{name:'White',exact:true})).toBeFocused();
 const bounds=await palette.boundingBox();expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(320);
 await page.screenshot({path:info.outputPath('palette-320.png'),fullPage:true});
 await page.keyboard.press('Escape');await expect(trigger).toBeFocused();
 await trigger.press('Shift+Enter');await expect(palette).toBeVisible();await page.mouse.click(2,2);await expect(palette).toHaveCount(0);
 expect(await dailyWrites()).toHaveLength(2);
});
test('a tap steps a mark to its next color, and blue sends nothing',async({page})=>{
 await login(page);await expand(page);
 await mark(page,'Status','green').click();await expect(mark(page,'Status','blue')).toBeVisible();
 await mark(page,'Action','white').click();await expect(mark(page,'Action','yellow')).toBeVisible();
 await mark(page,'Status','blue').click();await page.waitForTimeout(500);await expect(mark(page,'Status','blue')).toBeVisible();
 expect(await dailyWrites()).toEqual([{op:'update',sheet:SHEET,range:'Daily!E4',value:2},{op:'update',sheet:SHEET,range:'Daily!F4',value:-1}]);
});
test('a cell that changed in the sheet answers 409, writes nothing and shows the sheet value',async({page})=>{
 await login(page);await expand(page);
 const tabs=await sheet();tabs.Daily[3][4]=-2;await setTabs('owner',tabs);
 await pick(page,'status','Blue');
 await expect(page.getByRole('alert')).toHaveText('Your tracker changed. The map now shows its current value. The tracker shows red.');
 await expect(mark(page,'Status','red')).toBeVisible();
 expect(await dailyWrites()).toEqual([]);
});
for(const [name,failure,message] of [
 ['a Google failure','google','Google Sheets is unavailable right now. Try again. The tracker shows green.'],
 ['a lost connection','abort','Your change was not saved. The tracker shows green.']] as const){
 test(name+' says the change was not saved and is never retried',async({page})=>{
  await login(page);await expand(page);
  let sent=0;
  await page.route('**/api/tracker/status',route=>{sent++;return failure==='abort'?route.abort():route.fulfill({status:502,contentType:'application/json',
   body:JSON.stringify({error:'Google Sheets is unavailable right now. Try again.',code:'google_unavailable',shareWith:'x'})})});
  await pick(page,'status','Red');
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText(message);
  await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
  // A failed tap says so under its row (GUI page 02, state 4).
  await mark(page,'Status','green').click();
  await expect(row(page).getByRole('alert')).toHaveText('Not saved. Your tracker shows green. Try again.');
  await expect(mark(page,'Status','green')).toBeVisible();
  expect(sent).toBe(2);
  await page.unroute('**/api/tracker/status');
  await page.reload();await ready(page);await expand(page);
  await expect(mark(page,'Status','green')).toBeVisible();
  expect(await dailyWrites()).toEqual([]);
 });
}
test('an unknown value sends nothing and offers no palette',async({page})=>{
 await login(page);await expand(page,'Things');
 const trigger=row(page,'B9').getByRole('button',{name:/^Status for .+: unknown value\.$/});
 await expect(trigger).toHaveAttribute('aria-disabled','true');await expect(trigger).toHaveAttribute('title','Change this value in the tracker.');
 // aria-disabled keeps the mark focusable; Playwright will not click it by itself, so the tap is forced.
 await trigger.click({force:true});await trigger.press('Shift+Enter');
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(row(page,'B9').getByRole('button',{name:/^More colors, status for /})).toHaveAttribute('aria-disabled','true');
 expect(await dailyWrites()).toEqual([]);
});
test('Close day is no longer in the account panel; it lives on the Close screen',async({page})=>{
 await login(page);
 await page.getByRole('button',{name:'Account',exact:true}).click();
 await expect(page.getByRole('button',{name:'Link a different tracker'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Sign out and clear this device'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Close day'})).toHaveCount(0);
});
