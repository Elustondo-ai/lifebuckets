import {test,expect,chromium,type Page,type BrowserContext} from '@playwright/test';
import {resetTracker,resetLinks,report,setTabs,setOwner,trackerTabs,sheetLink,sheetId,CANARY_ROW,CANARY_TOKEN,PASSWORD} from '../../scripts/fixtures/seed.mjs';

async function login(page:Page,owner:string,trusted=false){
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill(owner+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 if(trusted)await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
}
const linkField=(page:Page)=>page.getByLabel("Paste your tracker's link");
async function link(page:Page,url:string){await linkField(page).fill(url);await page.getByRole('button',{name:'Link',exact:true}).click()}
/** The tracker has answered, whichever daily-cycle screen shows. */
async function loaded(page:Page){await expect(page.getByText(/^Tracker loaded /)).toBeVisible()}
/** The whole map, which only Plan shows: from New day through Open today, Feel and the check-in. */
async function toPlan(page:Page){
 await loaded(page);
 await page.getByRole('button',{name:/^Open today/}).click();
 await page.getByRole('button',{name:'Next: Check in',exact:true}).click();
 await page.getByRole('button',{name:'Next: Plan',exact:true}).click();
 await ready(page);
}
async function ready(page:Page){await expect(page.getByRole('button',{name:'Life',exact:true})).toBeVisible()}
const LABELS=['Open day','Phase','Revision','Changed at','Opened at','Last closed day','Closed at','Energy','Moods','Note'];
const ADDRESS='lifebuckets-chat@demo-lifebuckets.iam.gserviceaccount.com';
/** How many times the page's visible text names the share address. */
const addressCount=async(page:Page)=>(await page.locator('body').innerText()).split(ADDRESS).length-1;
const sheetCalls=async(name:string)=>(await report()).calls.filter((c:any)=>c.sheet===sheetId(name)&&!c.op.startsWith('drive.'));
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('a user with no tracker sees how to link one, and linking adds the LifeBuckets tab',async({page},info)=>{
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
 // The new tab holds the ten labels and revision 0 (S009-AC20), and loading opens no day (S009-AC01).
 await expect(page.getByRole('button',{name:/^Open today/})).toBeVisible();
 const writes=(await report()).writes.filter((w:any)=>w.sheet===sheetId('notab'));
 expect(writes).toHaveLength(1);
 expect(writes[0]).toMatchObject({op:'addSheet',sheet:sheetId('notab'),title:'LifeBuckets'});
 expect(writes[0].values.map((r:any[])=>r[0])).toEqual(LABELS);
 expect(writes[0].values[2]).toEqual(['Revision',0]);
});
test('refused links say why, and nothing is stored or created',async({page})=>{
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
   await avatar.click();await expect(page.getByRole('button',{name:'Sign out and clear this device'})).toBeVisible();
   const html=await page.content();
   for(const email of ['owner@example.test','other@example.test'])expect(html).not.toContain(email);
  }finally{await context.close()}
 }
});
test('the Assistant link shows only to an allowed user, and only online',async({page,context})=>{
 const entry=page.getByRole('link',{name:'Assistant ↗'});
 // Local runs set no owner, so the server answers yes for owner.
 await login(page,'owner',true);await loaded(page);
 await expect(entry).toBeVisible();
 // The server answers no.
 await context.route('**/api/tracker',async route=>{const response=await route.fetch();await route.fulfill({response,json:{...await response.json(),assistant:false}})});
 await page.reload();await loaded(page);
 await expect(entry).toHaveCount(0);
 await context.unroute('**/api/tracker');
 // The server cannot be reached: the trusted offline copy shows without the link, though the browser is online.
 await context.route('**/api/tracker',route=>route.abort());
 await page.reload();
 await expect(page.getByText(/^Offline · loaded .+ · read-only$/).first()).toBeVisible();
 expect(await page.evaluate(()=>navigator.onLine)).toBe(true);
 await expect(entry).toHaveCount(0);
 await context.unroute('**/api/tracker');
 await page.reload();await loaded(page);
 await expect(entry).toBeVisible();
 // The connection drops, then returns.
 await context.setOffline(true);
 await expect(entry).toHaveCount(0);
 await context.setOffline(false);
 await expect(entry).toBeVisible();
});
test('a sign-in without a verified email cannot use a tracker',async({page})=>{
 await login(page,'unverified');
 await expect(page.getByText('Sign in with your Google account to use a tracker.')).toBeVisible();
 await expect(page.locator('.lucket-row')).toHaveCount(0);
 expect((await report()).calls).toEqual([]);
});
test('two users see only their own trackers, and linking the other one’s is refused',async({browser})=>{
 const tabs:any=await trackerTabs();
 tabs.Daily.find((r:any[])=>r[0]==='A1')[8]='Only in the other tracker';
 await setTabs('other',tabs);
 const owner=await browser.newContext(),other=await browser.newContext();
 try{
  const a=await owner.newPage(),b=await other.newPage();
  await login(a,'owner');await toPlan(a);await login(b,'other',true);await toPlan(b);
  await a.getByRole('button',{name:'Life',exact:true}).click();await b.getByRole('button',{name:'Life',exact:true}).click();
  await expect(a.locator('[data-code="A1"] .row-focus')).toHaveText('Read before bed');
  await expect(b.locator('[data-code="A1"] .row-focus')).toHaveText('Only in the other tracker');
  const before=(await sheetCalls('owner')).length;
  await b.getByRole('button',{name:'Account',exact:true}).click();
  await b.getByRole('button',{name:'Link a different tracker'}).click();
  await link(b,sheetLink('owner'));
  await expect(b.getByRole('alert')).toContainText('LifeBuckets could not link that spreadsheet.');
  await b.reload();await ready(b);await b.getByRole('button',{name:'Life',exact:true}).click();
  await expect(b.locator('[data-code="A1"] .row-focus')).toHaveText('Only in the other tracker');
  expect((await sheetCalls('owner')).length).toBe(before);
  expect((await report()).writes.filter((w:any)=>w.sheet===sheetId('owner')).every((w:any)=>w.range==='LifeBuckets!A1:B10')).toBe(true);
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
  await login(page,'owner',true);await toPlan(page);
  await expect(page.locator('h2 time')).toHaveAttribute('datetime',local);
  expect((await report()).sheets[sheetId('owner')].tabs.LifeBuckets[0][1]).toBe(local);
  // In Toronto it is still the UTC date: the same day shows at the same phase, labelled as planned ahead.
  const other=await second.newPage();await other.clock.setFixedTime(noon);await login(other,'owner');await ready(other);
  await expect(other.locator('h2 time')).toHaveAttribute('datetime',local);
  await expect(other.getByText('Planned ahead')).toBeVisible();
  await other.getByRole('button',{name:'Next: Do',exact:true}).click();
  await other.getByRole('button',{name:'Next: Close',exact:true}).click();
  const close=other.getByRole('button',{name:/^Close \w+day, /});
  await expect(close).not.toHaveAttribute('aria-disabled','true');await close.click();
  await expect(other.locator('.cycle-screen')).toHaveAttribute('data-screen','day-closed');
  // The first device still shows Plan; its mark is refused, nothing is written, and it then shows Closed.
  const writes=(await report()).writes.length;
  await page.getByRole('button',{name:'Life',exact:true}).click();
  await page.locator('[data-code="A1"]').getByRole('button',{name:/^Action for /}).click();
  await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','day-closed');
  expect((await report()).writes.length).toBe(writes);
 }finally{await first.close();await second.close()}
});
test('a tracker no longer shared with LifeBuckets ends the link and shows no rows',async({page})=>{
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
 await login(page,'owner');await toPlan(page);
 await page.getByRole('button',{name:'Life',exact:true}).click();await page.getByRole('button',{name:'Mind',exact:true}).click();
 await expect(page.getByText(CANARY_ROW)).toBeVisible();
 expect(bodies.length).toBeGreaterThan(0);
 expect(bodies.join('\n')).not.toContain(CANARY_TOKEN);
 const stored=await page.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage})+document.cookie);
 expect(stored).not.toContain(CANARY_ROW);expect(stored).not.toContain(CANARY_TOKEN);
 expect(JSON.stringify(await context.cookies())).not.toContain(CANARY_TOKEN);
});
