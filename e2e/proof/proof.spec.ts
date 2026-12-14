import {test,expect,type Page} from '@playwright/test';
import {resetTracker,resetLinks,PASSWORD} from '../../scripts/fixtures/seed.mjs';

// SPRINT-013 phase 1's hidden experiment page (S013-AC24, AC26; 06's pages 18 to 20). With the flag off, which is how
// the suite normally runs, the routes don't exist and the page says so. Run with LIFEBUCKETS_PROOF=on exported, the
// local server serves the proof against its simulated two-identity Drive, and the page consents through the static
// callback page, registers a folder by its link and runs discovery. Hosting's ** rewrite sends /proof to the app on
// dev; the local static server doesn't, so this spec answers /proof with the built app shell, as Hosting would.
const ON=process.env.LIFEBUCKETS_PROOF==='on';
test.use({timezoneId:'UTC',viewport:{width:1100,height:900}});

async function signIn(page:Page,name:string){
 await page.route(url=>url.pathname==='/proof',route=>route.fulfill({path:'build/client/index.html'}));
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill(name+'@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Register with your Google account'}).click();
 await expect(page.getByRole('region',{name:'Where your work is saved'})).toBeVisible();
}
test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test.describe('flag off',()=>{
 test.skip(ON,'runs when LIFEBUCKETS_PROOF is off');
 test('S013-AC24: every proof route is absent and the page says the proof is not available',async({page})=>{
  for(const [method,path] of [['GET','/api/proof/status'],['POST','/api/proof/start'],['POST','/api/proof/callback'],['POST','/api/proof/run']] as const){
   const answer=method==='GET'?await page.request.get(path):await page.request.post(path,{data:{}});
   expect([404,405]).toContain(answer.status());
  }
  await signIn(page,'fresh');
  await page.goto('/proof');
  await expect(page.getByRole('status')).toHaveText('The proof isn’t available here.');
 });
});

test.describe('flag on, local simulated run',()=>{
 test.skip(!ON,'runs only with LIFEBUCKETS_PROOF=on');
 test('S013-AC26: consent returns through the static page, the folder registers by its link, and discovery passes',async({page})=>{
  await signIn(page,'fresh');
  const links=await (await page.request.post('/api/proof/simulated',{data:{owner:'fresh@example.test'}})).json();
  await page.goto('/proof');
  await expect(page.getByRole('button',{name:'Connect',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Connect',exact:true}).click();
  await page.waitForURL(url=>url.pathname==='/proof');
  expect(page.url()).not.toContain('code=');
  await expect(page.getByText('connected',{exact:false}).first()).toBeVisible();
  await page.getByLabel('Folder link').fill(links.root);
  await page.getByRole('button',{name:'Register folder'}).click();
  await expect(page.getByRole('listitem',{name:'Run 1: bind'})).toContainText('registered');
  await page.getByRole('button',{name:'Run A',exact:true}).click();
  await expect(page.getByRole('listitem',{name:'Run 2: A'})).toContainText('pass');
  await expect(page.getByRole('table',{name:'Rows'})).toContainText('Existing Doc');
  await expect(page.getByRole('table',{name:'Rows'})).not.toContainText('sim-');
 });
});
