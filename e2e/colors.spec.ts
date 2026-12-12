import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,PASSWORD} from '../scripts/fixtures/seed.mjs';
const SHEET='sim-owner-tracker-sheet';
// Trusted, so that a reload keeps the session; a session-only sign-in rightly ends at reload. The whole map is the tree
// view, which the menu opens in Plan, so the suite reaches it through Open today, Awareness, Feel and the overview. In
// v2.1 a mark changes at once and queues; the tracker gets it in a batch (S010-AC06, AC27).
async function login(page:Page,owner='owner'){
 await page.goto('/');await page.getByLabel('Email',{exact:true}).fill(owner+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
 await page.getByRole('button',{name:/^Open today/}).click();
 await page.getByRole('button',{name:'Continue to Feel',exact:true}).click();
 await page.getByRole('button',{name:'Start planning',exact:true}).click();
 await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','overview');
 await tree(page);
}
async function tree(page:Page){
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 await page.getByRole('dialog',{name:'Menu'}).getByRole('button',{name:/LifeBuckets tree/}).click();
 await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','tree');
}
async function expand(page:Page,name='Life'){await page.locator('.category-row[aria-label="'+name+'"]').click()}
const row=(page:Page,code='A1')=>page.locator('[data-code="'+code+'"]');
const mark=(page:Page,kind:'Status'|'Action',color:string,code='A1')=>row(page,code).getByRole('button',{name:new RegExp('^'+kind+' for .+: '+color+'[.,]')});
/** The palette, through the hidden "More colors" button that screen readers reach after each mark. */
async function pick(page:Page,kind:'status'|'action',color:string,code='A1'){
 const more=row(page,code).getByRole('button',{name:new RegExp('^More colors, '+kind+' for ')});
 await more.focus();await page.keyboard.press('Enter');
 await page.getByRole('dialog').getByRole('button',{name:color,exact:true}).click();
}
const saved=(page:Page)=>expect(page.locator('.sync-chip')).toHaveAttribute('data-state','saved',{timeout:15_000});
const cells=async(code='A1')=>{const r=(await report()).sheets[SHEET].tabs.Daily.find((r:any[])=>r[0]===code);return [r[4]??null,r[5]??null]};
function batches(page:Page){
 const sent:any[]=[];
 page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/tracker/changes'))sent.push(...r.postDataJSON().changes)});
 return sent;
}
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('a palette color shows at once and reaches its own cell, and the palette offers all five',async({page},info)=>{
 const sent=batches(page);
 await login(page);await expand(page);await page.setViewportSize({width:320,height:700});
 await expect(mark(page,'Status','green')).toBeVisible();
 await pick(page,'status','White');await expect(page.getByRole('dialog')).toHaveCount(0);
 await pick(page,'action','Blue');await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(mark(page,'Status','white')).toBeVisible();
 await expect(mark(page,'Action','blue')).toBeVisible();
 await saved(page);
 expect(sent).toEqual([{itemId:'A1',field:'status',from:'green',to:'white'},{itemId:'A1',field:'day',from:'white',to:'blue',openDay:expect.any(String)}]);
 expect(await cells()).toEqual([0,2]);
 // Shift+Enter opens the palette from the mark itself; Enter alone would ask for the next color.
 const trigger=mark(page,'Status','white');await trigger.focus();await page.keyboard.press('Shift+Enter');
 const palette=page.getByRole('dialog');
 expect(await palette.locator('.color-choices button').allTextContents()).toEqual(['Blue','Green','White✓','Yellow','Red']);
 await expect(palette.getByRole('button',{name:'White',exact:true})).toBeFocused();
 const bounds=await palette.boundingBox();expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(320);
 await page.screenshot({path:info.outputPath('palette-320.png'),fullPage:true});
 await page.keyboard.press('Escape');await expect(trigger).toBeFocused();
 await trigger.press('Shift+Enter');await expect(palette).toBeVisible();await page.mouse.click(2,2);await expect(palette).toHaveCount(0);
 await page.waitForTimeout(3000);
 expect(sent).toHaveLength(2);
});
test('a tap steps a mark to its next color at once, and blue sends nothing',async({page})=>{
 const sent=batches(page);
 await login(page);await expand(page);
 await mark(page,'Status','green').click();await expect(mark(page,'Status','blue')).toBeVisible();
 await mark(page,'Action','white').click();await expect(mark(page,'Action','yellow')).toBeVisible();
 await mark(page,'Status','blue').click();
 await saved(page);await expect(mark(page,'Status','blue')).toBeVisible();
 expect(sent.map(c=>[c.field,c.from,c.to])).toEqual([['status','green','blue'],['day','white','yellow']]);
 expect(await cells()).toEqual([2,-1]);
});
test('a cell that changed in the sheet refuses the change, keeps the sheet value and says Not saved',async({page})=>{
 await login(page);await expand(page);
 const tabs=(await report()).sheets[SHEET].tabs;tabs.Daily.find((r:any[])=>r[0]==='A1')[4]=-2;await setTabs('owner',tabs);
 await pick(page,'status','Blue');
 await expect(row(page).getByRole('alert')).toHaveText('Not saved. Your tracker shows red.',{timeout:15_000});
 await expect(mark(page,'Status','red')).toBeVisible();
 expect(await cells()).toEqual([-2,null]);
});
for(const [name,failure] of [['a Google failure','google'],['a lost connection','abort']] as const){
 test(name+' keeps the change on the device, marked, and the chip says it will retry',async({page})=>{
  await login(page);await expand(page);
  let sent=0;
  await page.route('**/api/tracker/changes',route=>{sent++;return failure==='abort'?route.abort():route.fulfill({status:502,contentType:'application/json',
   body:JSON.stringify({error:'Google Sheets is unavailable right now. Try again.',code:'google_unavailable',shareWith:'x'})})});
  await mark(page,'Status','green').click();
  await expect(mark(page,'Status','blue')).toHaveAttribute('data-waiting',/.*/);
  await expect(page.locator('.sync-chip')).toHaveText(/retry in \d+ s/i,{timeout:10_000});
  expect(sent).toBe(1);
  await page.unroute('**/api/tracker/changes');
  await page.locator('.sync-chip').click();await page.getByRole('dialog',{name:'Sync'}).getByRole('button',{name:'Sync now',exact:true}).click();
  await saved(page);
  expect(await cells()).toEqual([2,null]);
 });
}
test('an unknown value sends nothing and offers no palette',async({page})=>{
 const sent=batches(page);
 await login(page);await expand(page,'Things');
 const trigger=row(page,'B9').getByRole('button',{name:/^Status for .+: unknown value\.$/});
 await expect(trigger).toHaveAttribute('aria-disabled','true');await expect(trigger).toHaveAttribute('title','Change this value in the tracker.');
 // aria-disabled keeps the mark focusable; Playwright will not click it by itself, so the click goes to the mark
 // directly, never to the sticky bar above it.
 await trigger.dispatchEvent('click');await trigger.focus();await page.keyboard.press('Shift+Enter');
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(row(page,'B9').getByRole('button',{name:/^More colors, status for /})).toHaveAttribute('aria-disabled','true');
 await page.waitForTimeout(3000);expect(sent).toEqual([]);
});
test('Close day is not in the account menu; it lives on the Close screen',async({page})=>{
 await login(page);
 await page.getByRole('button',{name:'Account',exact:true}).click();
 // GUI page 32's three exits for a member with a folder: Disconnect Google, Sign out and Close account.
 for(const name of ['Disconnect Google','Close account…'])await expect(page.locator('#account-panel').getByRole('button',{name,exact:true})).toBeVisible();
 await expect(page.locator('#account-panel').getByRole('button',{name:'Sign out',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:/^Close day/})).toHaveCount(0);
});
