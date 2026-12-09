import {test,expect} from '@playwright/test';
import {resetTracker,resetLinks,report,CANARY_ROW,PASSWORD} from '../../scripts/fixtures/seed.mjs';

test.beforeEach(async()=>{await resetTracker();await resetLinks()});

test('Assistant real ChatKit greeting, follow-up, new chat and map preservation',async({page,request},info)=>{
 const health=await request.get('/api/chatkit/health');
 test.skip(!health.ok(),'Start npm run chat:server for the ChatKit integration check');
 expect((await health.json()).provider).toBe('simulated');
 // No tracker row may reach the Assistant.
 const chat:string[]=[];page.on('request',r=>{if(r.url().includes('/api/chatkit'))chat.push(r.postData()||'')});
 await page.goto('/');
 await page.getByLabel('Email',{exact:true}).fill('owner@example.test');
 await page.getByLabel('Password',{exact:true}).fill(PASSWORD);
 await page.getByLabel('Remember data').check();
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 // The map is only on Plan: open the day, then pass Feel and the check-in.
 await page.getByRole('button',{name:/^Open today/}).click();
 await page.getByRole('button',{name:'Next: Check in',exact:true}).click();
 await page.getByRole('button',{name:'Next: Plan',exact:true}).click();
 await expect(page.getByRole('button',{name:'Life',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Life',exact:true}).click();
 const row=page.locator('[data-code="A1"]');
 // A tap steps the green circle to blue.
 await row.getByRole('button',{name:/^Status for Mind: green\./}).click();
 await expect(row.getByRole('button',{name:/^Status for Mind: blue\./})).toBeVisible();
 await page.getByRole('link',{name:/Assistant/}).click();
 await expect(page.getByText('Local test · simulated replies')).toBeVisible();
 // Page 27, fix 3: the Assistant page shows the user's own initial, and its HTML holds no email.
 await expect(page.locator('.assistant-avatar')).toHaveText('O');
 expect(await page.content()).not.toContain('owner@example.test');
 const frame=page.frameLocator('iframe[title="LifeBuckets Assistant"]');
 await expect(frame.getByText('A little space to talk.')).toBeVisible({timeout:30000});
 const dictation=frame.locator('button[data-variant="ghost"][data-size="lg"]');
 await expect(dictation).toBeVisible();
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:info.outputPath('assistant-phone-dictation.png'),fullPage:true});
 await frame.getByRole('button',{name:/Say hello/}).click();
 await expect(frame.getByText(/This is a simulated reply/)).toBeVisible({timeout:20000});
 await expect(page.locator('.assistant-status')).toHaveText('');
 const composer=frame.getByRole('textbox');
 await composer.fill('How are you?');
 await composer.press('Enter');
 await expect(frame.getByText(/simulated follow-up/)).toBeVisible({timeout:20000});
 await expect(page.locator('.assistant-status')).toHaveText('');
 // The CDN widget animates message entry after its response.end event.
 await page.waitForTimeout(1200);
 await page.screenshot({path:info.outputPath('assistant-phone-chat.png'),fullPage:true});
 for(const width of [320,1440]){
  await page.setViewportSize({width,height:900});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.screenshot({path:info.outputPath('assistant-desktop-chat.png'),fullPage:true});
 await composer.fill('Draft survives offline');
 await page.context().setOffline(true);
 await expect(page.getByText(/You’re offline/)).toBeVisible();
 await page.context().setOffline(false);
 await expect(composer).toHaveText('Draft survives offline');
 await page.getByRole('button',{name:/New chat/}).click();
 await expect(frame.getByText('A little space to talk.')).toBeVisible();
 await page.reload();
 await expect(frame.getByText('A little space to talk.')).toBeVisible();
 // Back on the map, the stored phase, Plan, shows again.
 await page.getByRole('link',{name:'← Life map'}).click();
 await page.getByRole('button',{name:'Life',exact:true}).click();
 await expect(row.getByRole('button',{name:/^Status for Mind: blue\./})).toBeVisible();
 expect((await report()).writes.filter((w:any)=>w.range==='Daily!E4')).toEqual([expect.objectContaining({value:2})]);
 expect(chat.length).toBeGreaterThan(0);
 for(const body of chat){expect(body).not.toContain(CANARY_ROW);expect(body).not.toContain('Read before bed')}
});
