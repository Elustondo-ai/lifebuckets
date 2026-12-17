import {test,expect,chromium,type Page,type BrowserContext} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,setOwner,trackerTabs,sheetLink,sheetId,migratedWithoutLink,CANARY_ROW,CANARY_TOKEN,PASSWORD} from '../../scripts/fixtures/seed.mjs';

async function login(page:Page,owner:string,trusted=false){
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill(owner+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 if(trusted)await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
}
const linkField=(page:Page)=>page.getByLabel("Paste your tracker's link");
async function link(page:Page,url:string){await linkField(page).fill(url);await page.getByRole('button',{name:'Link',exact:true}).click()}
/** The tracker has answered, whichever daily-cycle screen shows. */
async function loaded(page:Page){await expect(page.getByText(/^Tracker loaded /)).toBeVisible()}
/** Plan's overview, reached as a person does: Open today, Awareness, Feel and Start planning. */
async function toPlan(page:Page){
 await loaded(page);
 await page.getByRole('button',{name:/^Open today/}).click();
 await page.getByRole('button',{name:'Continue to Feel',exact:true}).click();
 await page.getByRole('button',{name:'Start planning',exact:true}).click();
 await ready(page);
}
async function ready(page:Page){await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','overview');await loaded(page)}
/** The whole map: the tree view, from the menu, with the Life category open (GUI page 23). */
async function lifeTree(page:Page){
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 await page.getByRole('dialog',{name:'Menu'}).getByRole('button',{name:/LifeBuckets tree/}).click();
 await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','tree');
 await page.locator('.category-row[aria-label="Life"]').click();
}
/** A1 Mind's workspace, a view with its Current Focus (GUI page 20). */
async function mindFocus(page:Page){
 await page.goto('/?view=workspace&item=A1');await loaded(page);
 return page.getByRole('region',{name:'Current Focus'});
}
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Mood','Stress',
 'Motivation','Note','Reflections'];
const ADDRESS='lifebuckets-chat@demo-lifebuckets.iam.gserviceaccount.com';
/** How many times the page's visible text names the share address. */
const addressCount=async(page:Page)=>(await page.locator('body').innerText()).split(ADDRESS).length-1;
const sheetCalls=async(name:string)=>(await report()).calls.filter((c:any)=>c.sheet===sheetId(name)&&!c.op.startsWith('drive.'));
test.beforeEach(async()=>{await resetTracker();await resetLinks()});
// SPRINT-012: pasting a sheet's link is left only to members linked before folders (05's page 26, D3). These tests run
// as such members: `fresh`, whose link is gone, sees Link your tracker; owner and other keep the shared-sheet path.
const unlinked=async()=>{await resetLinks({folder:false});await migratedWithoutLink('fresh')};

test('a member linked before folders with no tracker sees how to link one, and linking adds the LifeBuckets tab',async({page},info)=>{
 await unlinked();
 await login(page,'fresh');
 await expect(page.getByRole('heading',{name:'Link your tracker'})).toBeVisible();
 await expect(page.getByText('No tracker is linked to this account yet.')).toBeVisible();
 await expect(page.locator('.share-with')).toHaveText(ADDRESS);
 await expect(page.getByText('Sharing gives LifeBuckets edit access to that spreadsheet.')).toBeVisible();
 // Page 27, fixes 1 and 2: numbered steps, and the address named once.
 await expect(page.locator('.link-tracker ol')).toHaveCSS('list-style-type','decimal');
 await expect(page.locator('.link-tracker ol > li')).toHaveCount(2);
 expect(await addressCount(page)).toBe(1);
 await page.screenshot({path:info.outputPath('link-form.png'),fullPage:true});
 await link(page,sheetLink('notab'));
 await loaded(page);
 // The new tab holds the thirteen labels and revision 0 (S010-AC20), and loading opens no day (S010-AC01).
 await expect(page.getByRole('button',{name:/^Open today/})).toBeVisible();
 const writes=(await report()).writes.filter((w:any)=>w.sheet===sheetId('notab'));
 expect(writes).toHaveLength(1);
 expect(writes[0]).toMatchObject({op:'addSheet',sheet:sheetId('notab'),title:'LifeBuckets'});
 expect(writes[0].values.map((r:any[])=>r[0])).toEqual(LABELS);
 expect(writes[0].values[2]).toEqual(['Revision',0]);
});
test('refused links say why, and nothing is stored or created',async({page})=>{
 await unlinked();
 await login(page,'fresh');
 await link(page,'https://example.com/not-a-sheet');
 await expect(page.getByRole('alert')).toHaveText('Paste the link of a Google Sheets spreadsheet.');
 // Five attempts in all: the server allows five link attempts in ten minutes.
 for(const name of ['owner','unshared','shareddrive','hidden-private']){
  await link(page,sheetLink(name));
  await expect(page.getByRole('alert')).toHaveText('LifeBuckets could not link that spreadsheet. Link a Google Sheet you own, outside shared drives, shared as Editor with the address above.');
  expect(await addressCount(page)).toBe(1);
 }
 await expect(page.getByRole('heading',{name:'Link your tracker'})).toBeVisible();
 expect((await report()).writes).toEqual([]);
 expect(await sheetCalls('owner')).toEqual([]);
});
test('Copy puts the share address on the clipboard',async({page,context})=>{
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await unlinked();
 await login(page,'fresh');
 const copy=page.getByRole('button',{name:'Copy',exact:true});
 await expect(copy).toBeVisible();
 expect((await copy.boundingBox())!.height).toBeGreaterThanOrEqual(32);
 await expect(copy).toHaveCSS('font-size','14px');
 await copy.click();
 await expect(page.getByRole('button',{name:'Copied',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(ADDRESS);
 await expect(page.getByRole('button',{name:'Copy',exact:true})).toBeVisible({timeout:5000});
 expect(await addressCount(page)).toBe(1);
});
test('the avatar shows each user’s own initial and never the email',async({browser})=>{
 for(const [name,letter] of [['owner','O'],['other','Z']]){
  const context=await browser.newContext();
  try{
   const page=await context.newPage();await login(page,name);await loaded(page);
   const avatar=page.getByRole('button',{name:'Account',exact:true});
   await expect(avatar).toHaveText(letter);
   await avatar.click();await expect(page.locator('#account-panel').getByRole('button',{name:'Sign out',exact:true})).toBeVisible();
   const html=await page.content();
   for(const email of ['owner@example.test','other@example.test'])expect(html).not.toContain(email);
  }finally{await context.close()}
 }
});
test('the command bar and the full assistant page show only to an allowed user, and the bar only online',async({page,context})=>{
 // The header's Assistant link gave way to the round microphone and the menu's full page (GUI pages 02, 12 and 22);
 // SPRINT-014's command bar replaced the round microphone (S014-AC01).
 const mic=page.getByRole('textbox',{name:'Tell LifeBuckets what to do',exact:true});
 const fullPage=async()=>{
  await page.getByRole('button',{name:'Menu',exact:true}).click();
  const count=await page.getByRole('dialog',{name:'Menu'}).getByRole('link',{name:/^Assistant, full page/}).count();
  await page.keyboard.press('Escape');return count;
 };
 // Local runs set no owner, so the server answers yes for owner.
 await login(page,'owner',true);await loaded(page);
 await expect(mic).toBeVisible();expect(await fullPage()).toBe(1);
 // The server answers no.
 await context.route('**/api/tracker',async route=>{const response=await route.fetch();await route.fulfill({response,json:{...await response.json(),assistant:false}})});
 await page.reload();await loaded(page);
 await expect(mic).toHaveCount(0);expect(await fullPage()).toBe(0);
 await context.unroute('**/api/tracker');
 // The server cannot be reached: the trusted offline copy shows without the microphone, though the browser is online.
 await context.route('**/api/tracker',route=>route.abort());
 await page.reload();await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','new-day');
 expect(await page.evaluate(()=>navigator.onLine)).toBe(true);
 await expect(mic).toHaveCount(0);
 await context.unroute('**/api/tracker');
 await page.reload();await loaded(page);
 await expect(mic).toBeVisible();
 // The connection drops, then returns.
 await context.setOffline(true);
 await expect(mic).toHaveCount(0);
 await context.setOffline(false);
 await expect(mic).toBeVisible();
});
test('a sign-in without a verified email cannot use a tracker',async({page})=>{
 await login(page,'unverified');
 await expect(page.getByText('Sign in with your Google account to use LifeBuckets.')).toBeVisible();
 await expect(page.locator('.lucket-row')).toHaveCount(0);
 expect((await report()).calls).toEqual([]);
});
test('two users see only their own trackers, and linking the other one’s is refused',async({browser})=>{
 await resetLinks({folder:false});   // Link a different tracker is offered only before the folder step
 const tabs:any=await trackerTabs();
 tabs.Daily.find((r:any[])=>r[0]==='A1')[8]='Only in the other tracker';
 await setTabs('other',tabs);
 const owner=await browser.newContext(),other=await browser.newContext();
 try{
  const a=await owner.newPage(),b=await other.newPage();
  await login(a,'owner',true);await toPlan(a);await login(b,'other',true);await toPlan(b);
  await expect(await mindFocus(a)).toContainText('Read before bed');
  await expect(await mindFocus(b)).toContainText('Only in the other tracker');
  const before=(await sheetCalls('owner')).length;
  await b.getByRole('button',{name:'Account',exact:true}).click();
  await b.getByRole('button',{name:'Link a different tracker'}).click();
  await link(b,sheetLink('owner'));
  await expect(b.getByRole('alert')).toContainText('LifeBuckets could not link that spreadsheet.');
  await b.goto('/');await ready(b);
  await expect(await mindFocus(b)).toContainText('Only in the other tracker');
  expect((await sheetCalls('owner')).length).toBe(before);
  expect((await report()).writes.filter((w:any)=>w.sheet===sheetId('owner')).every((w:any)=>w.range==='LifeBuckets!A1:B13')).toBe(true);
 }finally{await owner.close();await other.close()}
});
test('Open today opens the device’s own date, another device shows that day and phase, and a mark after it closed elsewhere is refused',async({browser})=>{
 // Kiritimati is UTC+14: at 12:00 UTC its local date is already the next day, still inside the server's window.
 const now=new Date(),noon=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate(),12));
 const local=new Date(noon.getTime()+14*3600_000).toISOString().slice(0,10),utc=noon.toISOString().slice(0,10);
 expect(local).not.toBe(utc);
 // No Day cell red or yellow, so the day can close.
 const tabs:any=await trackerTabs();
 for(const r of tabs.Daily.slice(1))if(r[5]===-1||r[5]===-2)r[5]=1;
 await setTabs('owner',tabs);
 const first=await browser.newContext({timezoneId:'Pacific/Kiritimati'});
 const second=await browser.newContext({timezoneId:'America/Toronto'});
 try{
  const page=await first.newPage();await page.clock.setFixedTime(noon);
  await login(page,'owner',true);await loaded(page);await expect(page.locator('h2 time')).toHaveAttribute('datetime',local);
  await toPlan(page);
  expect((await report()).sheets[sheetId('owner')].tabs.LifeBuckets[0][1]).toBe(local);
  // In Toronto it is still the UTC date: the same day shows at the same phase, and Do, which names the day, says it
  // is planned ahead.
  const other=await second.newPage();await other.clock.setFixedTime(noon);await login(other,'owner',true);await ready(other);
  // This tracker has planned buckets, so detailed thinking starts with the first one; Skip leads to Start Do.
  await other.goto('/?step=thinking');await loaded(other);
  await other.getByRole('button',{name:/^Start: /}).click();
  await other.getByRole('button',{name:'Skip the rest and see the list',exact:true}).click();
  await other.getByRole('button',{name:'Start Do',exact:true}).click();
  await expect(other.locator('h2 time')).toHaveAttribute('datetime',local);
  await expect(other.getByText('Planned ahead').first()).toBeVisible();
  await other.getByRole('button',{name:'Go to Close',exact:true}).click();
  const close=other.getByRole('button',{name:/^Close day, /});
  await expect(close).not.toHaveAttribute('aria-disabled','true');await close.click();
  await expect(other.locator('.cycle-screen')).toHaveAttribute('data-screen','closed');
  // The first device still shows Plan; its queued mark is refused, nothing is written, and it then shows Closed.
  const writes=(await report()).writes.length;
  await lifeTree(page);
  await page.locator('[data-code="A1"]').getByRole('button',{name:/^Action for /}).click();
  await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','closed',{timeout:15_000});
  expect((await report()).writes.length).toBe(writes);
 }finally{await first.close();await second.close()}
});
test('a tracker no longer shared with LifeBuckets ends the link and shows no rows',async({page})=>{
 await resetLinks({folder:false});   // after the folder step the member's own grant reaches the tracker, not a share
 await login(page,'owner',true);await loaded(page);
 await setOwner('owner',null);
 await page.reload();
 await expect(page.getByText('Your tracker is no longer shared with LifeBuckets, or has a new owner, so it was unlinked. Link it again.')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Link your tracker'})).toBeVisible();
 await expect(page.locator('.lucket-row')).toHaveCount(0);
});
for(const [problem,change,message] of [
 ['a changed Daily header',(t:any)=>{t.Daily[0][4]='State'},'Your tracker’s layout has changed. Check the Daily headings and the LifeBuckets tab.'],
 ['a lost Daily tab',(t:any)=>{delete t.Daily},'Your tracker needs a tab named Daily.'],
 ['an unreadable open day',(t:any)=>{t.LifeBuckets=[['Open day','next week']]},'Your tracker’s open day, cell B1 of the LifeBuckets tab, is not a date. Fix or clear it.'],
 ['an unreadable phase',(t:any)=>{t.LifeBuckets=LABELS.map((l,i)=>i===0?[l,new Date().toISOString().slice(0,10)]:i===1?[l,'later']:[l])},
  'Your tracker’s phase or revision, cells B2 and B3 of the LifeBuckets tab, cannot be read. Fix or clear them.'],
] as const){
 test(problem+' is named, with no rows and no write',async({page})=>{
  const tabs:any=await trackerTabs();change(tabs);await setTabs('owner',tabs);
  await login(page,'owner');
  await expect(page.getByText(message.replace(/’/g,"'"))).toBeVisible();
  await expect(page.locator('.lucket-row')).toHaveCount(0);
  expect((await report()).writes).toEqual([]);
 });
}
test('a lost LifeBuckets tab asks for the link again, which restores it',async({page})=>{
 const tabs:any=await trackerTabs();delete tabs.LifeBuckets;await setTabs('owner',tabs);
 await login(page,'owner');
 await expect(page.getByText("Your tracker's LifeBuckets tab is missing. Paste its link again to restore it.")).toBeVisible();
 await link(page,sheetLink('owner'));await loaded(page);
 expect((await report()).writes[0]).toMatchObject({op:'addSheet',sheet:sheetId('owner')});
});
test('no Google token reaches the browser, and the canary row stays out of storage on an untrusted device',async({page,context})=>{
 const bodies:string[]=[];
 page.on('response',async r=>{if(new URL(r.url()).pathname.startsWith('/api/')&&!r.url().includes('/simulated'))bodies.push(await r.text().catch(()=>''))});
 await login(page,'owner');await toPlan(page);await lifeTree(page);
 await page.locator('[data-code="A1"]').getByRole('button',{name:/^Show A1 Mind's \d+ sub-buckets/}).click();
 await expect(page.getByText(CANARY_ROW)).toBeVisible();
 expect(bodies.length).toBeGreaterThan(0);
 expect(bodies.join('\n')).not.toContain(CANARY_TOKEN);
 const stored=await page.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage})+document.cookie);
 expect(stored).not.toContain(CANARY_ROW);expect(stored).not.toContain(CANARY_TOKEN);
 expect(JSON.stringify(await context.cookies())).not.toContain(CANARY_TOKEN);
});
