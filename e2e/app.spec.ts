import {test,expect,chromium,type Page,type BrowserContext,type TestInfo} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {resetTracker,resetLinks,report,setTabs,trackerTabs,TAXONOMY,CANARY_ROW,CANARY_TOKEN,PASSWORD} from '../scripts/fixtures/seed.mjs';

async function login(page:Page,owner='owner',trusted=false){
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill(owner+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 if(trusted)await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Log in with your Google account'}).click();
}
/** The tracker has answered: the footer names its load time, whichever daily-cycle screen shows. */
async function loaded(page:Page){await expect(page.getByText(/^Tracker loaded /)).toBeVisible()}
/** Plan's overview, reached as a person does: Open today, Awareness, Feel and Start planning (S010-AC01, AC21, AC22). */
async function toPlan(page:Page){
 await loaded(page);
 await page.getByRole('button',{name:/^Open today/}).click();
 await page.getByRole('button',{name:'Continue to Feel',exact:true}).click();
 await page.getByRole('button',{name:'Start planning',exact:true}).click();
 await ready(page);
}
/** Plan's overview, as a reload of a stored Plan shows it. */
async function ready(page:Page){
 await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','overview');
 await loaded(page);
}
/** The whole map, which v2.1 shows only as the tree view, from the menu (S010-AC32, GUI page 23). */
async function toTree(page:Page){
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 await page.getByRole('dialog',{name:'Menu'}).getByRole('button',{name:/LifeBuckets tree/}).click();
 await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','tree');
}
const category=(page:Page,name:string)=>page.locator('.category-row[aria-label="'+name+'"]');
/** A persistent profile's launch options, in the project's browser channel when it sets one. */
const browserOptions=(info:TestInfo)=>({headless:true,baseURL:'http://127.0.0.1:4173',channel:(info.project.use as {channel?:string}).channel});
async function shell(page:Page){
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
}
async function signout(page:Page){
 await page.getByRole('button',{name:'Account',exact:true}).click();
 await page.locator('#account-panel').getByRole('button',{name:'Sign out',exact:true}).click();
 await expect(page.getByRole('button',{name:'Log in with your Google account'})).toBeVisible();
}
/** Everything a page keeps on the device: local and session storage, IndexedDB contents and cookies. */
async function deviceText(page:Page,context:BrowserContext){
 const stored=await page.evaluate(async()=>{
  const out=[JSON.stringify({...localStorage}),JSON.stringify({...sessionStorage})];
  for(const info of await indexedDB.databases()){
   if(!info.name)continue;
   const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open(info.name!);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
   for(const name of Array.from(db.objectStoreNames)){
    const all=await new Promise<unknown[]>((resolve,reject)=>{const r=db.transaction(name).objectStore(name).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
    out.push(JSON.stringify(all));
   }
   db.close();
  }
  return out.join('\n');
 });
 return stored+JSON.stringify(await context.cookies());
}
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('the tree is the Daily tab in sheet order, with its marks, code and name per row, and collapsible buckets',async({page},info)=>{
 const firestore:string[]=[];page.on('request',r=>{if(/firestore|:8080/.test(r.url()))firestore.push(r.url())});
 await login(page,'owner');await loaded(page);
 await expect(page.locator('h2 time')).toHaveAttribute('datetime',/^\d{4}-\d{2}-\d{2}$/);
 await toPlan(page);await toTree(page);
 await page.setViewportSize({width:420,height:920});
 await page.screenshot({path:info.outputPath('collapsed-420.png'),fullPage:true});
 const taxonomy=JSON.parse(await readFile(TAXONOMY,'utf8'));
 expect(await page.locator('.category-row').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')))).toEqual(taxonomy.categories.map((c:any)=>c.name));
 for(const name of taxonomy.categories.map((c:any)=>c.name))await category(page,name).click();
 const buckets=page.locator('.lucket-row[data-level="bucket"]');
 await expect(buckets).toHaveCount(49);
 expect(await buckets.locator('.row-code').allTextContents()).toEqual(taxonomy.categories.flatMap((c:any)=>c.luckets.map((r:any)=>r.code)));
 expect((await buckets.locator('.row-name').allTextContents()).map(t=>t.trim())).toEqual(taxonomy.categories.flatMap((c:any)=>c.luckets.map((r:any)=>r.name)));
 // Each row has its circle and square, each with its hidden "More colors" button, then its code and its name, which
 // opens the bucket's page; nothing to type into (GUI page 23), apart from SPRINT-014's command bar.
 const row=page.locator('[data-code="A1"]');
 await expect(row.locator('.color-trigger')).toHaveCount(2);await expect(row.locator('.more-colors')).toHaveCount(2);
 await expect(row.getByRole('button',{name:"Open A1 Mind's page"})).toBeVisible();
 expect(await page.locator('.cycle-screen input:not(.command-input), .cycle-screen textarea, .cycle-screen [contenteditable]').count()).toBe(0);
 const subRows=page.locator('[data-level="sub-bucket"]');
 await expect(subRows.first()).toBeHidden();
 // The toggle's name follows its state: Show, then Hide (GUI page 23).
 const mind=row.getByRole('button',{name:/^(Show|Hide) A1 Mind's \d+ sub-buckets/});
 await mind.click();await expect(mind).toHaveAttribute('aria-expanded','true');
 await expect(subRows).toHaveText([/Morning pages/,new RegExp(CANARY_ROW)]);
 await mind.click();await expect(subRows.first()).toBeHidden();
 for(const width of [320,1440]){
  await page.setViewportSize({width,height:1000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.locator('[data-code="C8"]')).toBeVisible();
  await page.screenshot({path:info.outputPath('expanded-'+width+'.png'),fullPage:true});
 }
 expect(firestore).toEqual([]);
 // Loading wrote nothing to the Daily tab; the only writes were Open today and the move to Plan.
 expect((await report()).writes.map((w:any)=>w.range)).toEqual(['LifeBuckets!A1:B13','LifeBuckets!A1:B13']);
});
test('a change made in the sheet appears after a reload, at the stored phase',async({page})=>{
 await login(page,'owner',true);await toPlan(page);await toTree(page);
 await category(page,'Life').click();
 await expect(page.locator('[data-code="A2"]').getByRole('button',{name:/^Status for .+: white\./})).toBeVisible();
 const tabs:any=await trackerTabs();
 tabs.Daily.find((r:any[])=>r[0]==='A2')[4]=-2;
 tabs.LifeBuckets=(await report()).sheets['sim-owner-tracker-sheet'].tabs.LifeBuckets;
 await setTabs('owner',tabs);
 // The tree is a view in the address, so a reload keeps it, at the stored phase's rules.
 await page.reload();await loaded(page);await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','tree');
 await category(page,'Life').click();
 await expect(page.locator('[data-code="A2"]').getByRole('button',{name:/^Status for .+: red\./})).toBeVisible();
});
test('session-only sign-in does not survive reload and keeps nothing on the device',async({page,context})=>{
 await login(page);await toPlan(page);await shell(page);
 expect(await deviceText(page,context)).not.toContain(CANARY_ROW);
 await page.reload();await expect(page.getByRole('button',{name:'Log in with your Google account'})).toBeVisible();
 expect(await deviceText(page,context)).not.toContain(CANARY_ROW);
});
test('a trusted device opens the last tracker offline at its phase, with phase events disabled',async({},info)=>{
 const profile=info.outputPath('profile');
 let context=await chromium.launchPersistentContext(profile,{...browserOptions(info)});
 try{
  const page=await context.newPage();await login(page,'owner',true);await toPlan(page);await shell(page);
  expect(await deviceText(page,context)).toContain(CANARY_ROW);
  await context.close();
  const writes=(await report()).writes.length;
  context=await chromium.launchPersistentContext(profile,{...browserOptions(info),offline:true});
  const offline=await context.newPage();await offline.goto('/');
  // The saved copy holds the day and its phase, so the offline page opens at Plan's overview (S010-AC11).
  await expect(offline.locator('.cycle-screen')).toHaveAttribute('data-screen','overview');
  await expect(offline.getByText("You're offline. Your changes are kept on this device and go to your tracker when you're back. A dot marks each one.")).toBeVisible();
  await expect(offline.getByRole('button',{name:'Back to Feel',exact:true})).toHaveAttribute('aria-disabled','true');
  // Marks still work on a trusted device and queue (Pablo, 10 December); the tree opens from the saved copy.
  await toTree(offline);await category(offline,'Life').click();
  await expect(offline.locator('[data-code="A1"] .color-trigger').first()).not.toHaveAttribute('aria-disabled','true');
  await offline.getByRole('button',{name:'Account',exact:true}).click();
  await expect(offline.getByRole('button',{name:'Close day'})).toHaveCount(0);
  // GUI page 32: closing an account needs a connection, so the menu's Close account… is disabled offline.
  await expect(offline.locator('#account-panel').getByRole('button',{name:'Close account…',exact:true})).toHaveAttribute('aria-disabled','true');
  await offline.screenshot({path:info.outputPath('offline-restart.png'),fullPage:true});
  await context.setOffline(false);
  await expect(offline.getByText(/^Tracker loaded /)).toBeVisible();
  expect((await report()).writes.length).toBe(writes);
  await offline.locator('#account-panel').getByRole('button',{name:'Sign out',exact:true}).click();
  await expect(offline.getByRole('button',{name:'Log in with your Google account'})).toBeVisible();
  const text=await deviceText(offline,context);
  expect(text).not.toContain(CANARY_ROW);expect(text).not.toContain(CANARY_TOKEN);
  await context.setOffline(true);await offline.reload();
  await expect(offline.getByRole('button',{name:'Log in with your Google account'})).toBeVisible();
  await expect(offline.locator('.lucket-row')).toHaveCount(0);
 }finally{await context.close()}
});
test('a new release shows after one reload while another tab stays open',async({},info)=>{
 // Page 27, fix 5: serve one build to two tabs, swap in a second build with a visible marker, and reload one tab once.
 const root='build/client',files=['index.html','sw.js'];
 const backup=Object.fromEntries(await Promise.all(files.map(async f=>[f,await readFile(root+'/'+f,'utf8')] as const)));
 const NOTICE='A new version of LifeBuckets is ready.';
 const asksToCloseTabs=/close (all|other) LifeBuckets tabs/i;
 const context=await chromium.launchPersistentContext(info.outputPath('release'),browserOptions(info));
 try{
  const first=await context.newPage();await login(first,'owner',true);await toPlan(first);await shell(first);
  const second=await context.newPage();await second.goto('/');await ready(second);
  // The first install is not an update.
  for(const page of [first,second])await expect(page.getByText(NOTICE)).toHaveCount(0);
  await writeFile(root+'/index.html',backup['index.html'].replace('<body>','<body><p id="release-marker">Release two</p>'));
  execFileSync(process.execPath,['e2e/build-shell.mjs'],{stdio:'ignore'});
  await first.reload();
  await expect(first.locator('#release-marker')).toHaveText('Release two');
  await ready(first);
  await expect(second.getByText(NOTICE)).toBeVisible({timeout:15000});
  await expect(second.getByRole('button',{name:'Reload',exact:true})).toBeVisible();
  await expect(second.locator('.category-row').first()).toBeVisible();
  await expect(first.getByText(NOTICE)).toHaveCount(0);
  for(const page of [first,second])expect(await page.locator('body').innerText()).not.toMatch(asksToCloseTabs);
  await second.screenshot({path:info.outputPath('release-notice.png'),fullPage:true});
  // With the network cut, a reload shows AC08's offline view of the new release.
  await context.setOffline(true);
  await first.reload();
  await expect(first.locator('#release-marker')).toHaveText('Release two');
  await expect(first.getByText(/^You're offline\./)).toBeVisible();
  await expect(first.locator('.cycle-screen')).toHaveAttribute('data-screen','overview');
 }finally{
  await context.close();
  for(const f of files)await writeFile(root+'/'+f,backup[f]);
 }
});
test('an unreachable server without a saved copy says so and shows no rows',async({},info)=>{
 const context=await chromium.launchPersistentContext(info.outputPath('unsaved'),browserOptions(info));
 try{
  const page=await context.newPage();await login(page,'owner',true);await loaded(page);await shell(page);
  await page.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('lifebuckets.tracker-cache.'))localStorage.removeItem(k)});
  await context.setOffline(true);await page.reload();
  await expect(page.getByText('LifeBuckets cannot reach the server. Check your connection and try again.')).toBeVisible();
  await expect(page.locator('.lucket-row')).toHaveCount(0);
 }finally{await context.close()}
});
test('sign-out clears all tabs and allows a different account',async({context,page})=>{
 await login(page,'owner',true);await toPlan(page);
 const second=await context.newPage();await second.goto('/');await ready(second);
 await signout(page);
 await expect(second.locator('.category-row')).toHaveCount(0);
 await login(page,'other',true);await loaded(page);
});
test('a cleanup blocked by an old tab still removes the saved tracker first',async({context,page})=>{
 const saved=(p:Page)=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('lifebuckets.tracker-cache.')));
 await login(page,'owner',true);await loaded(page);
 expect(await saved(page)).toHaveLength(1);
 // An old tab still holding the earlier Firestore cache open blocks its deletion.
 const holder=await context.newPage();await holder.goto('/');await loaded(holder);
 await holder.evaluate(async()=>{await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('firestore/lifebuckets/demo-lifebuckets/main');r.onerror=()=>reject(r.error);r.onsuccess=()=>{(window as any).held=r.result;r.result.onversionchange=()=>{};resolve()}})});
 await page.getByRole('button',{name:'Account',exact:true}).click();
 await page.locator('#account-panel').getByRole('button',{name:'Sign out',exact:true}).click();
 await expect(page.getByText('Cleanup is blocked.',{exact:false})).toBeVisible({timeout:10000});
 expect(await saved(page)).toEqual([]);
 expect(await page.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage}))).not.toContain(CANARY_ROW);
 await holder.close();
 await page.getByRole('button',{name:'Retry device cleanup'}).click();
 await expect(page.getByRole('button',{name:'Log in with your Google account'})).toBeVisible();
});
test('unsupported persistence gives an actionable error',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw new Error('Storage unavailable')}}));
 await login(page,'owner',true);
 await expect(page.getByRole('alert')).toContainText('Persistence is unavailable');
});
