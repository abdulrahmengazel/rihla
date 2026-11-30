const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const url='http://localhost:8080';
const nav=(page,k)=>page.locator('#nav [data-value="'+k+'"]').click();
const action=(page,a,v)=>page.locator('#screen [data-action="'+a+'"]'+(v===undefined?'':'[data-value="'+v+'"]')).first();
for(const width of [360,412,768,1280]){
 test('responsive screens '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  fs.mkdirSync('prototype/screenshots',{recursive:true});
  for(const dark of [false,true]){
   if(dark)await page.locator('#theme').click();
   for(const [k,subpages] of Object.entries({home:[''],quran:['','favorites'],worship:['prayer','dhikr','dua'],journey:['programs','habits','charity','journal','stats'],more:['appearance','location','notifications','data','privacy']})){
    await nav(page,k);
    for(const sub of subpages){
     if(sub)await action(page,'page',sub).click();
     expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
     await page.screenshot({path:'prototype/screenshots/'+width+'-'+dark+'-'+k+'-'+sub+'.png',fullPage:true});
    }
   }
  }
  expect(errors).toEqual([]);
 });
}
test('interactive flows and storage isolation',async({page})=>{
 await page.goto(url);
 await page.evaluate(()=>localStorage.setItem('rihla-v2','sentinel'));
 await action(page,'prayer','2').click();
 await nav(page,'worship');
 await expect(action(page,'prayer','2')).toContainText('✓');
 await action(page,'page','dhikr').click();
 await action(page,'page','counter').first().click();
 await action(page,'count','1').click();
 await expect(page.locator('.counter')).toHaveText('1');
 await action(page,'reset').click();
 await expect(page.locator('.counter')).toHaveText('0');
 await nav(page,'quran');
 await page.locator('#search').fill('يوسف');
 await action(page,'surah','يوسف').click();
 await action(page,'favorite').click();
 await action(page,'page','index').click();
 await action(page,'page','favorites').click();
 await expect(action(page,'surah','يوسف')).toBeVisible();
 await nav(page,'journey');
 await action(page,'page','new-program').click();
 await page.locator('#entry').fill('برنامج تجريبي');
 await action(page,'add-program').click();
 await expect(page.getByRole('heading',{name:'برنامج تجريبي'})).toBeVisible();
 await action(page,'page','habits').click();
 await page.locator('#entry').fill('عادة تجريبية');
 await action(page,'add-habit').click();
 await expect(page.getByRole('button',{name:/عادة تجريبية/})).toBeVisible();
 await action(page,'page','charity').click();
 await page.locator('#entry').fill('خير تجريبي');
 await action(page,'add-charity').click();
 await expect(page.getByText('خير تجريبي',{exact:true})).toBeVisible();
 await action(page,'page','journal').click();
 await page.locator('[data-note=journal]').fill('ملاحظة تجريبية');
 await nav(page,'home');await nav(page,'journey');
 await action(page,'page','journal').click();
 await expect(page.locator('[data-note=journal]')).toHaveValue('ملاحظة تجريبية');
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v2'))).toBe('sentinel');
});