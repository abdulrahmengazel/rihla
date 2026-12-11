import {test,expect} from '@playwright/test';
import {fresh} from '../src/core/model';
const origin='https://abdulrahmengazel.github.io';
const axePath=process.env.RIHLA_AXE_PATH;
if(!axePath)throw Error('RIHLA_AXE_PATH must reference a pinned local axe-core installation');

async function capture(page,info,name){
 await page.addScriptTag({path:axePath});
 const result=await page.evaluate(async()=>{
  const axe=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});
  const root=document.documentElement;
  return {dir:root.dir,viewport:innerWidth,scrollWidth:root.scrollWidth,horizontalOverflow:root.scrollWidth-innerWidth,violations:axe.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,targets:v.nodes.map(n=>n.target)})),incomplete:axe.incomplete.map(v=>({id:v.id,count:v.nodes.length})),activeElement:document.activeElement?.tagName,activeLabel:document.activeElement?.getAttribute('aria-label'),resources:performance.getEntriesByType('resource').length,navigation:performance.getEntriesByType('navigation').map(n=>({domContentLoaded:n.domContentLoadedEventEnd,load:n.loadEventEnd}))};
 });
 console.log('D0_EVIDENCE '+JSON.stringify({project:info.project.name,case:name,...result}));
 await info.attach(name+'-metrics',{body:JSON.stringify(result,null,2),contentType:'application/json'});
 await info.attach(name+'-screen',{body:await page.screenshot({fullPage:true,animations:'disabled'}),contentType:'image/png'});
 // Findings remain evidence even if a baseline violates accessibility or overflow criteria.
 expect(result.dir).toBe('rtl');
 return result;
}

test('D0 loaded integrated reader: appearance, navigation, dialog and narrow viewport',async({page,baseURL},info)=>{
 await page.route(origin+'/rihla/**',async route=>{
  const url=new URL(route.request().url());
  await route.fulfill({response:await route.fetch({url:new URL(url.pathname.slice('/rihla'.length)+url.search,baseURL).href})});
 });
 await page.addInitScript(()=>{
  localStorage.setItem('rihla-v4-religious-consent-v1','accepted');
  localStorage.setItem('rihla-mushaf-preview-page','11');
  localStorage.setItem('rihla-mushaf-legacy-migrated-v1','1');
  localStorage.setItem('rihla-mushaf-tajweed-v1','off');
  localStorage.setItem('rihla-mushaf-preview-theme-v1','light');
  localStorage.setItem('rihla-mushaf-preview-bookmarks-v1','["2:73"]');
 });
 await page.goto(origin+'/rihla/mushaf-preview.html?source=qf&integrated=1');
 const sheet=page.locator('.mushaf-sheet[data-page="11"][data-independent="true"]');
 await expect(sheet).toBeVisible({timeout:60000});
 const menu=page.getByRole('button',{name:'فتح التنقل'});
 await capture(page,info,'reader-light-plain');
 for(const [theme,label] of [['dark','داكن'],['paper','ورقي']]){
  await menu.click();
  await page.getByRole('button',{name:label,exact:true}).click();
  await expect(page.locator('.mushaf-preview')).toHaveAttribute('data-theme',theme);
  await page.getByRole('button',{name:'إغلاق',exact:true}).click();
  await capture(page,info,'reader-'+theme+'-plain');
 }
 await menu.click();
 await page.getByRole('button',{name:'تفعيل التجويد الملون',exact:true}).click();
 await expect(sheet).toHaveAttribute('data-tajweed-mode','color');
 await capture(page,info,'reader-color');
 await menu.focus();
 await page.keyboard.press('Enter');
 await expect(page.getByRole('complementary',{name:'التنقل بين الصفحات'})).toBeVisible();
 await capture(page,info,'reader-drawer');
 await page.getByRole('button',{name:'العلامات المرجعية (1)',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'العلامات المرجعية'})).toBeVisible();
 await capture(page,info,'reader-bookmarks');
 await page.keyboard.press('Escape');
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.locator('.mushaf-glyph[data-verse="2:73"][role="button"]').focus();
 await page.keyboard.press('Enter');
 await expect(page.getByRole('dialog')).toBeVisible();
 await capture(page,info,'reader-verse-actions');
 await page.keyboard.press('Escape');
 await page.locator('.mushaf-audio summary').click();
 await capture(page,info,'reader-audio');
 await page.locator('.mushaf-audio summary').click();
 await page.setViewportSize({width:320,height:640});
 await capture(page,info,'reader-narrow-320');
});

test('D0 synthetic populated app: light/dark dashboard, worship, journey and settings',async({page},info)=>{
 const date='2026-12-04';
 const state=fresh();
 state.start=date;state.theme='light';
 state.programs=state.programs.map(p=>({...p,start:date}));
 state.days={[date]:{values:{w0:1,w1:1,w2:1,ist:67,good:2,dua:1},notes:{effort:'بيانات اختبار اصطناعية للمراجعة البصرية'},charity:[{kind:'صدقة',detail:'سجل تجريبي'}],read:12}};
 await page.addInitScript(({state})=>{
  localStorage.setItem('rihla-v4-religious-consent-v1','accepted');
  localStorage.setItem('rihla-v4-preview',JSON.stringify(state));
 },{state});
 // Provider failure is an intentional baseline case; no real location is sent.
 await page.route('https://api.aladhan.com/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.route('https://api.alquran.cloud/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.goto('/');
 await page.locator('input[type=date]').fill(date);
 const nav=page.getByRole('navigation');
 await expect(nav.getByRole('button',{name:'اليوم',exact:true})).toBeVisible();
 await capture(page,info,'app-populated-light');
 await nav.getByRole('button',{name:'العبادات',exact:true}).click();
 const worship=page.getByRole('group',{name:'أقسام العبادات'});
 await expect(worship).toBeVisible();
 await capture(page,info,'app-prayer-provider-unavailable');
 await worship.getByRole('button',{name:'الأذكار',exact:true}).click();
 await capture(page,info,'app-adhkar');
 await nav.getByRole('button',{name:'رحلتي',exact:true}).click();
 const journey=page.getByRole('group',{name:'أقسام رحلتي'});
 await expect(journey).toBeVisible();
 await capture(page,info,'app-programs');
 await journey.getByRole('button',{name:'الإحصائيات',exact:true}).click();
 await capture(page,info,'app-statistics');
 await nav.getByRole('button',{name:'المزيد',exact:true}).click();
 const dark=page.getByRole('checkbox',{name:'الوضع الداكن'});
 await expect(dark).toBeVisible();
 await dark.check();
 await expect(page.locator('.rds')).toHaveAttribute('data-theme','dark');
 await capture(page,info,'app-settings-dark');
 await nav.getByRole('button',{name:'اليوم',exact:true}).click();
 await capture(page,info,'app-populated-dark');
 await page.setViewportSize({width:320,height:640});
 await capture(page,info,'app-narrow-320');
});
