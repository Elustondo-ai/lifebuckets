import {test,expect} from '@playwright/test';
import {resetTracker,resetLinks,setTabs,HEADER,PASSWORD} from '../scripts/fixtures/seed.mjs';

test.beforeEach(async()=>{await resetTracker();await resetLinks()});
test('matrix boundaries, semantic states, ordering and responsive alignment',async({page},info)=>{
 // Four categories with 0, 1, 10 and 11 buckets; sub-buckets never count toward the matrix.
 const daily:any[][]=[HEADER];
 for(const [index,count] of [0,1,10,11].entries()){
  const code=String.fromCharCode(65+index),category='Category '+code+' with a long label';
  daily.push([code,category]);
  for(let n=0;n<count;n++){
   daily.push([code+n,category,'Item '+n,'',[null,0,'x',-2,2][n%5],1]);
   if(code==='C'&&n===0)daily.push([code+'0a',category,'Item 0','Detail',2,2]);
  }
 }
 await setTabs('matrix',{Daily:daily,LifeBuckets:[['Open day']]});
 await page.goto('/');await page.getByLabel('Email',{exact:true}).fill('matrix@example.test');await page.getByLabel('Password',{exact:true}).fill(PASSWORD);await page.getByRole('button',{name:'Log in with your Google account'}).click();
 // The whole map is the tree view, which the menu opens in Plan: open the day, pass Awareness and Feel, then the
 // overview, and open the tree (S010-AC32). Its category rows carry page 13's strip.
 await expect(page.locator('.category-row')).toHaveCount(0);
 await page.getByRole('button',{name:/^Open today/}).click();
 await page.getByRole('button',{name:'Continue to Feel',exact:true}).click();
 await page.getByRole('button',{name:'Start planning',exact:true}).click();
 await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','overview');
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 await page.getByRole('dialog',{name:'Menu'}).getByRole('button',{name:/LifeBuckets tree/}).click();
 await expect(page.locator('.cycle-screen')).toHaveAttribute('data-screen','tree');
 await expect(page.locator('.category-row')).toHaveCount(4);
 for(const [code,count] of [['A',0],['B',1],['C',10],['D',0]] as const)await expect(page.locator('.category-row[data-code="'+code+'"] .matrix-column')).toHaveCount(count);
 await expect(page.locator('.matrix-overflow')).toContainText('More than 10 buckets');
 const c=page.locator('.category-row[data-code="C"]');
 expect(await c.locator('.matrix-column').evaluateAll(ns=>ns.map(n=>n.getAttribute('data-lucket')))).toEqual(Array.from({length:10},(_,i)=>'C'+i));
 await expect(c.locator('[data-lucket="C0"] .circle')).toHaveClass(/white/);
 await expect(c.locator('[data-lucket="C1"] .circle')).toHaveClass(/white/);
 await expect(c.locator('[data-lucket="C2"] .circle')).toHaveClass(/unknown/);
 await expect(c.locator('[data-lucket="C3"] .circle')).toHaveClass(/red/);
 await expect(c.locator('[data-lucket="C4"] .circle')).toHaveClass(/blue/);
 await expect(c.locator('[data-lucket="C0"] .square')).toHaveClass(/green/);
 await expect(c).toHaveAccessibleDescription(/C0 Item 0: status white; action green\./);
 await expect(c).toHaveAccessibleDescription(/C2 Item 2: status unknown value;/);
 for(const width of [320,1440]){
  await page.setViewportSize({width,height:1000});
  const b=await page.locator('.category-row[data-code="B"] .category-matrix').boundingBox(),box=await c.locator('.category-matrix').boundingBox();
  expect(Math.abs(b!.x-box!.x)).toBeLessThan(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const mark=await c.locator('.indicator').first().boundingBox();expect(mark!.width).toBe(11);
  await page.screenshot({path:info.outputPath('boundaries-'+width+'.png'),fullPage:true});
 }
 await c.focus();await page.keyboard.press('Enter');await expect(c).toHaveAttribute('aria-expanded','true');await expect(c).toBeFocused();
 await page.locator('.category-row[data-code="D"]').click();
 await expect(page.locator('.category-group').last().locator('.lucket-row')).toHaveCount(11);
 await expect(page.locator('.category-group').nth(2).locator('.lucket-row[data-level="sub-bucket"]')).toHaveCount(1);
});
