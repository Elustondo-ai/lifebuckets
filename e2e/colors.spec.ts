import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,setFailure,PASSWORD} from '../scripts/fixtures/seed.mjs';
const SHEET='sim-owner-tracker-sheet';
// Trusted, so that a reload keeps the session; a session-only sign-in rightly ends at reload.
async function login(page:Page,owner='owner'){
 await page.goto('/');await page.getByLabel('Email',{exact:true}).fill(owner+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Sign in',exact:true}).click();await ready(page);
}
async function ready(page:Page){await expect(page.getByRole('button',{name:'Life',exact:true})).toBeVisible();await expect(page.locator('time')).toBeVisible()}
async function expand(page:Page,name='Life'){await page.getByRole('button',{name,exact:true}).click()}
const row=(page:Page,code='A1')=>page.locator('[data-code="'+code+'"]');
async function pick(page:Page,kind:string,color:string,code='A1'){
 await row(page,code).getByRole('button',{name:new RegExp('Edit '+kind)}).click();
 await page.getByRole('dialog').getByRole('button',{name:color,exact:true}).click();
}
const sheet=async()=>(await report()).sheets[SHEET].tabs;
const dailyWrites=async()=>(await report()).writes.filter((w:any)=>w.range?.startsWith('Daily!')||w.op==='batchClear');
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('a color writes its number into its own cell, and the palette offers all five',async({page},info)=>{
 await login(page);await expand(page);await page.setViewportSize({width:320,height:700});
 await expect(row(page).getByRole('img',{name:'Status: green',exact:true})).toBeVisible();
 await pick(page,'status','White');await expect(page.getByRole('dialog')).toHaveCount(0);
 await pick(page,'action','Blue');await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(row(page).getByRole('img',{name:'Status: white',exact:true})).toBeVisible();
 await expect(row(page).getByRole('img',{name:'Action: blue',exact:true})).toBeVisible();
 expect(await dailyWrites()).toEqual([{op:'update',sheet:SHEET,range:'Daily!E4',value:0},{op:'update',sheet:SHEET,range:'Daily!F4',value:2}]);
 const trigger=row(page).getByRole('button',{name:/Edit status/});await trigger.focus();await page.keyboard.press('Enter');
 const palette=page.getByRole('dialog');
 expect(await palette.locator('.color-choices button').allTextContents()).toEqual(['Blue','Green','White✓','Yellow','Red']);
 await expect(palette.getByRole('button',{name:'White',exact:true})).toBeFocused();
 const bounds=await palette.boundingBox();expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(320);
 await page.screenshot({path:info.outputPath('palette-320.png'),fullPage:true});
 await page.keyboard.press('Escape');await expect(trigger).toBeFocused();
 await trigger.click();await page.mouse.click(2,2);await expect(palette).toHaveCount(0);
 expect(await dailyWrites()).toHaveLength(2);
});
test('a cell that changed in the sheet answers 409, writes nothing and shows the sheet value',async({page})=>{
 await login(page);await expand(page);
 const tabs=await sheet();tabs.Daily[3][4]=-2;await setTabs('owner',tabs);
 await pick(page,'status','Blue');
 await expect(page.getByRole('alert')).toHaveText('Your tracker changed. The map now shows its current value. The tracker shows red.');
 await expect(row(page).getByRole('img',{name:'Status: red',exact:true})).toBeVisible();
 expect(await dailyWrites()).toEqual([]);
});
for(const [name,failure,message] of [
 ['a Google failure','google','Google Sheets is unavailable right now. Try again. The tracker shows green.'],
 ['a lost connection','abort','Your change was not saved. The tracker shows green.']] as const){
 test(name+' says the change was not saved and is never retried',async({page})=>{
  await login(page);await expand(page);
  await page.route('**/api/tracker/status',route=>failure==='abort'?route.abort():route.fulfill({status:502,contentType:'application/json',
   body:JSON.stringify({error:'Google Sheets is unavailable right now. Try again.',code:'google_unavailable',shareWith:'x'})}));
  await pick(page,'status','Red');
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText(message);
  await expect(row(page).getByRole('img',{name:'Status: green',exact:true})).toBeVisible();
  await page.unroute('**/api/tracker/status');
  await page.reload();await ready(page);await expand(page);
  await expect(row(page).getByRole('img',{name:'Status: green',exact:true})).toBeVisible();
  expect(await dailyWrites()).toEqual([]);
 });
}
test('an unknown value offers no palette',async({page})=>{
 await login(page);await expand(page,'Things');
 const trigger=row(page,'B9').getByRole('button',{name:/Edit status/});
 await expect(trigger).toBeDisabled();await expect(trigger).toHaveAttribute('title','Change this value in the tracker.');
 await expect(row(page,'B9').getByRole('img',{name:'Status: unknown value'})).toBeVisible();
});
test('Close day blanks the Day column, then ends the day; the next visit opens a new day',async({page})=>{
 await login(page);
 const day=await page.locator('time').getAttribute('datetime');
 const before=await sheet();
 await page.getByRole('button',{name:'Account',exact:true}).click();
 const asked=new Promise<string>(resolve=>page.once('dialog',d=>{resolve(d.message());void d.accept()}));
 await page.getByRole('button',{name:'Close day'}).click();
 expect(await asked).toMatch(/^Close \w+day, \w{3} \d{1,2}\? This erases today's action colors, the Day column in your tracker, and they are not saved\. A new day opens on your next visit\.$/);
 await expect(page.getByText('No day is open. A new day opens on your next visit.')).toBeVisible();
 await expect(page.locator('time')).toHaveCount(0);
 await expand(page);
 await expect(row(page).getByRole('button',{name:/Edit action/})).toBeDisabled();
 const writes=(await report()).writes;
 expect(writes.slice(-2)).toEqual([{op:'batchClear',sheet:SHEET,ranges:['Daily!F2:F1000']},{op:'clear',sheet:SHEET,range:'LifeBuckets!B1'}]);
 const after=await sheet();
 expect(after.Daily.slice(1).every((r:any[])=>r.length<6||r[5]===null)).toBe(true);
 const strip=(rows:any[][])=>rows.map(r=>[...r.slice(0,5),...r.slice(6)]);
 expect(strip(after.Daily)).toEqual(strip(before.Daily));
 await page.reload();await ready(page);
 await expect(page.locator('time')).toHaveAttribute('datetime',day!);
 await expand(page);
 expect(await page.locator('.lucket-row .square').evaluateAll(n=>n.every(e=>e.classList.contains('white')))).toBe(true);
});
test('a Close day that fails partway leaves the day open and says so',async({page})=>{
 await login(page);
 await setFailure('close_partway');
 try{
  await page.getByRole('button',{name:'Account',exact:true}).click();
  page.once('dialog',d=>void d.accept());
  await page.getByRole('button',{name:'Close day'}).click();
  await expect(page.getByRole('alert').first()).toHaveText('Close day did not finish, so the day is still open. Some action colors may already be cleared. Try again.');
  await expect(page.locator('time')).toBeVisible();
 }finally{await setFailure(null)}
});
