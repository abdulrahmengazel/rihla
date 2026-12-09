import {test,expect} from '@playwright/test';
for(const width of [320,360,412])test('compact dashboard at '+width,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.goto('/');
 await expect(page.locator('.v4-prayer-list')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'مواقيت الصلاة والأذكار'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 const cards=page.locator('.today-summary .rds-grid > *');
 await expect(cards).toHaveCount(4);
 const first=await cards.nth(0).boundingBox(),second=await cards.nth(1).boundingBox();
 expect(first).not.toBeNull();expect(second).not.toBeNull();
 if(width>=360)expect(Math.abs(first!.y-second!.y)).toBeLessThan(2);
 else expect(second!.y).toBeGreaterThan(first!.y);
 await page.screenshot({path:test.info().outputPath('dashboard-'+width+'.png'),fullPage:true});
 await page.getByRole('button',{name:'متابعة الختمة',exact:true}).click();
 await expect(page.getByRole('navigation').getByRole('button',{name:'رحلتي',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.getByRole('button',{name:'الختمة',exact:true})).toBeVisible();
});

for(const width of [320,390,1280])test('daily overview responsive layout at '+width,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.goto('/');
 await page.evaluate(()=>document.fonts.ready);
 const overview=page.locator('.rihla-today-overview');
 await expect(overview).toBeVisible();
 const hero=overview.locator('.v4-compact-hero');
 await expect(hero).toBeVisible();
 const prayer=overview.locator(':scope > .rds-card');
 await expect(prayer).toHaveCount(1);
 const a=await prayer.boundingBox(),b=await hero.boundingBox();
 expect(a).not.toBeNull();expect(b).not.toBeNull();
 if(width>=1024){
  expect(Math.abs(a!.y-b!.y)).toBeLessThan(2);
  const cards=page.locator('.today-summary .rds-grid > *');
  await expect(cards).toHaveCount(4);
  const boxes=await Promise.all([0,1,2,3].map(i=>cards.nth(i).boundingBox()));
  expect(Math.abs(boxes[0]!.y-boxes[1]!.y)).toBeLessThan(2);
  expect(Math.abs(boxes[2]!.y-boxes[3]!.y)).toBeLessThan(2);
  expect(boxes[2]!.y).toBeGreaterThan(boxes[0]!.y);
 }
 else expect(b!.y).toBeGreaterThan(a!.y);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:test.info().outputPath('daily-overview-'+width+'.png'),fullPage:true});
});
