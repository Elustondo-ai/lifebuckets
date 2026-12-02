import {test,expect,chromium,type Page,type BrowserContext} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {resetTracker,resetLinks,report,setTabs,trackerTabs,TAXONOMY,CANARY_ROW,CANARY_TOKEN,PASSWORD} from '../scripts/fixtures/seed.mjs';

async function login(page:Page,owner='owner',trusted=false){
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill(owner+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 if(trusted)await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
}
async function ready(page:Page){
 await expect(page.getByRole('button',{name:'Life',exact:true})).toBeVisible();
 await expect(page.getByText(/^Tracker loaded /)).toBeVisible();
}
async function shell(page:Page){
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
}
async function signout(page:Page){
 await page.getByRole('button',{name:'Account',exact:true}).click();
 await page.getByRole('button',{name:'Sign out and clear this device'}).click();
 await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeVisible();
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

test('the map is the Daily tab in sheet order, five parts per row, with collapsible buckets',async({page},info)=>{
 const firestore:string[]=[];page.on('request',r=>{if(/firestore|:8080/.test(r.url()))firestore.push(r.url())});
 await login(page,'owner');await ready(page);
 await page.setViewportSize({width:420,height:920});
 await page.screenshot({path:info.outputPath('collapsed-420.png'),fullPage:true});
 const taxonomy=JSON.parse(await readFile(TAXONOMY,'utf8'));
 expect(await page.locator('.category-row').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')))).toEqual(taxonomy.categories.map((c:any)=>c.name));
 for(const name of taxonomy.categories.map((c:any)=>c.name))await page.getByRole('button',{name,exact:true}).click();
 const buckets=page.locator('.lucket-row[data-level="bucket"]');
 await expect(buckets).toHaveCount(49);
 expect(await buckets.locator('.row-code').allTextContents()).toEqual(taxonomy.categories.flatMap((c:any)=>c.luckets.map((r:any)=>r.code)));
 expect(await buckets.locator('.row-name').allTextContents()).toEqual(taxonomy.categories.flatMap((c:any)=>c.luckets.map((r:any)=>r.name+(r.code==='A1'?' ▸':''))));
 // Each row: circle, square, code, name, Current Focus, and no control but the two colors (and a bucket's own toggle).
 const parts=await page.locator('[data-code="A1"]').evaluate(row=>Array.from(row.children).map(c=>c.className.split(' ')[0]+(c.querySelector('.indicator')?':'+c.querySelector('.indicator')!.className.split(' ')[1]:'')));
 expect(parts).toEqual(['color-trigger:circle','color-trigger:square','row-code','row-name','row-focus']);
 await expect(page.locator('[data-code="A1"] .row-focus')).toHaveText('Read before bed');
 expect(await page.locator('.life-map input, .life-map textarea, .life-map [contenteditable]').count()).toBe(0);
 const subRows=page.locator('[data-level="sub-bucket"]');
 await expect(subRows.first()).toBeHidden();
 const mind=page.getByRole('button',{name:'Mind',exact:true});
 await mind.click();await expect(mind).toHaveAttribute('aria-expanded','true');
 await expect(subRows).toHaveText([/Morning pages/,new RegExp(CANARY_ROW)]);
 await mind.click();await expect(subRows.first()).toBeHidden();
 await expect(page.locator('time')).toHaveAttribute('datetime',/^\d{4}-\d{2}-\d{2}$/);
 for(const width of [320,1440]){
  await page.setViewportSize({width,height:1000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.locator('[data-code="C8"]')).toBeVisible();
  await page.screenshot({path:info.outputPath('expanded-'+width+'.png'),fullPage:true});
 }
 expect(firestore).toEqual([]);
 // Loading wrote nothing to the Daily tab; the only write opened the day.
 expect((await report()).writes.map((w:any)=>w.range)).toEqual(['LifeBuckets!B1']);
});
test('a change made in the sheet appears after a reload',async({page})=>{
 await login(page,'owner',true);await ready(page);
 await page.getByRole('button',{name:'Life',exact:true}).click();
 await expect(page.locator('[data-code="A2"]').getByRole('img',{name:'Status: white'})).toBeVisible();
 const tabs:any=await trackerTabs();
 tabs.Daily.find((r:any[])=>r[0]==='A2')[4]=-2;
 tabs.LifeBuckets=(await report()).sheets['sim-owner-tracker-sheet'].tabs.LifeBuckets;
 await setTabs('owner',tabs);
 await page.reload();await ready(page);
 await page.getByRole('button',{name:'Life',exact:true}).click();
 await expect(page.locator('[data-code="A2"]').getByRole('img',{name:'Status: red'})).toBeVisible();
});
test('session-only sign-in does not survive reload and keeps nothing on the device',async({page,context})=>{
 await login(page);await ready(page);await shell(page);
 expect(await deviceText(page,context)).not.toContain(CANARY_ROW);
 await page.reload();await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeVisible();
 expect(await deviceText(page,context)).not.toContain(CANARY_ROW);
});
test('a trusted device opens the last tracker offline, read-only, with its load time',async({},info)=>{
 const profile=info.outputPath('profile');
 let context=await chromium.launchPersistentContext(profile,{headless:true,baseURL:'http://127.0.0.1:4173'});
 try{
  const page=await context.newPage();await login(page,'owner',true);await ready(page);await shell(page);
  expect(await deviceText(page,context)).toContain(CANARY_ROW);
  await context.close();
  const writes=(await report()).writes.length;
  context=await chromium.launchPersistentContext(profile,{headless:true,baseURL:'http://127.0.0.1:4173',offline:true});
  const offline=await context.newPage();await offline.goto('/');
  await expect(offline.getByRole('button',{name:'Life',exact:true})).toBeVisible();
  await expect(offline.getByText(/^Offline · loaded .+ · read-only$/).first()).toBeVisible();
  await offline.getByRole('button',{name:'Life',exact:true}).click();
  const triggers=offline.locator('.color-trigger');
  expect(await triggers.count()).toBeGreaterThan(0);
  expect(await triggers.evaluateAll(nodes=>nodes.every(n=>(n as HTMLButtonElement).disabled))).toBe(true);
  await offline.getByRole('button',{name:'Account',exact:true}).click();
  await expect(offline.getByRole('button',{name:'Close day'})).toBeDisabled();
  await expect(offline.getByRole('button',{name:'Link a different tracker'})).toBeDisabled();
  await offline.screenshot({path:info.outputPath('offline-restart.png'),fullPage:true});
  await context.setOffline(false);
  await expect(offline.getByText(/^Tracker loaded /)).toBeVisible();
  expect((await report()).writes.length).toBe(writes);
  await offline.getByRole('button',{name:'Sign out and clear this device'}).click();
  await expect(offline.getByRole('button',{name:'Sign in',exact:true})).toBeVisible();
  const text=await deviceText(offline,context);
  expect(text).not.toContain(CANARY_ROW);expect(text).not.toContain(CANARY_TOKEN);
  await context.setOffline(true);await offline.reload();
  await expect(offline.getByRole('button',{name:'Sign in',exact:true})).toBeVisible();
  await expect(offline.locator('.lucket-row')).toHaveCount(0);
 }finally{await context.close()}
});
test('a new release shows after one reload while another tab stays open',async({},info)=>{
 // Page 27, fix 5: serve one build to two tabs, swap in a second build with a visible marker, and reload one tab once.
 const root='build/client',files=['index.html','sw.js'];
 const backup=Object.fromEntries(await Promise.all(files.map(async f=>[f,await readFile(root+'/'+f,'utf8')] as const)));
 const NOTICE='A new version of LifeBuckets is ready.';
 const asksToCloseTabs=/close (all|other) LifeBuckets tabs/i;
 const context=await chromium.launchPersistentContext(info.outputPath('release'),{headless:true,baseURL:'http://127.0.0.1:4173'});
 try{
  const first=await context.newPage();await login(first,'owner',true);await ready(first);await shell(first);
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
  await second.getByRole('button',{name:'Life',exact:true}).click();
  await expect(second.locator('[data-code="A1"]')).toBeVisible();
  await expect(first.getByText(NOTICE)).toHaveCount(0);
  for(const page of [first,second])expect(await page.locator('body').innerText()).not.toMatch(asksToCloseTabs);
  await second.screenshot({path:info.outputPath('release-notice.png'),fullPage:true});
  // With the network cut, a reload shows AC08's offline view of the new release.
  await context.setOffline(true);
  await first.reload();
  await expect(first.locator('#release-marker')).toHaveText('Release two');
  await expect(first.getByText(/^Offline · loaded .+ · read-only$/).first()).toBeVisible();
  await expect(first.getByRole('button',{name:'Life',exact:true})).toBeVisible();
 }finally{
  await context.close();
  for(const f of files)await writeFile(root+'/'+f,backup[f]);
 }
});
test('an unreachable server without a saved copy says so and shows no rows',async({},info)=>{
 const context=await chromium.launchPersistentContext(info.outputPath('unsaved'),{headless:true,baseURL:'http://127.0.0.1:4173'});
 try{
  const page=await context.newPage();await login(page,'owner',true);await ready(page);await shell(page);
  await page.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('lifebuckets.tracker-cache.'))localStorage.removeItem(k)});
  await context.setOffline(true);await page.reload();
  await expect(page.getByText('LifeBuckets cannot reach the server. Check your connection and try again.')).toBeVisible();
  await expect(page.locator('.lucket-row')).toHaveCount(0);
 }finally{await context.close()}
});
test('sign-out clears all tabs and allows a different account',async({context,page})=>{
 await login(page,'owner',true);await ready(page);
 const second=await context.newPage();await second.goto('/');await ready(second);
 await signout(page);
 await expect(second.locator('.category-row')).toHaveCount(0);
 await login(page,'other',true);await ready(page);
});
test('a cleanup blocked by an old tab still removes the saved tracker first',async({context,page})=>{
 const saved=(p:Page)=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('lifebuckets.tracker-cache.')));
 await login(page,'owner',true);await ready(page);
 expect(await saved(page)).toHaveLength(1);
 // An old tab still holding the earlier Firestore cache open blocks its deletion.
 const holder=await context.newPage();await holder.goto('/');await ready(holder);
 await holder.evaluate(async()=>{await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('firestore/lifebuckets/demo-lifebuckets/main');r.onerror=()=>reject(r.error);r.onsuccess=()=>{(window as any).held=r.result;r.result.onversionchange=()=>{};resolve()}})});
 await page.getByRole('button',{name:'Account',exact:true}).click();
 await page.getByRole('button',{name:'Sign out and clear this device'}).click();
 await expect(page.getByText('Cleanup is blocked.',{exact:false})).toBeVisible({timeout:10000});
 expect(await saved(page)).toEqual([]);
 expect(await page.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage}))).not.toContain(CANARY_ROW);
 await holder.close();
 await page.getByRole('button',{name:'Retry device cleanup'}).click();
 await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeVisible();
});
test('unsupported persistence gives an actionable error',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw new Error('Storage unavailable')}}));
 await login(page,'owner',true);
 await expect(page.getByRole('alert')).toContainText('Persistence is unavailable');
});
