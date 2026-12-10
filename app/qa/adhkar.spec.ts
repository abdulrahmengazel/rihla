import {test,expect,type Page} from '@playwright/test';
async function open(page:Page){await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();await page.getByRole('button',{name:'الأذكار',exact:true}).click()}
async function category(page:Page,title:string){await page.locator('.rds-card').filter({has:page.getByText(title,{exact:true})}).getByRole('button',{name:'فتح الأذكار'}).click()}
const counter=(page:Page)=>page.getByRole('button',{name:'زيادة العداد'});
test('morning evening and prayer counters are independent and persistent',async({page})=>{
 await page.goto('/');await open(page);await page.getByLabel('التاريخ',{exact:true}).fill('2026-11-30');
 await category(page,'أذكار الصباح');await expect(page.getByText('الذكر 1 من 17',{exact:true})).toBeVisible();await counter(page).click();await expect(counter(page)).toHaveText('1');
 await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();
 await category(page,'أذكار المساء');await expect(page.getByText('الذكر 1 من 15',{exact:true})).toBeVisible();await expect(counter(page)).toHaveText('0');
 await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();
 await category(page,'أذكار صلاة الفجر');await expect(page.getByText('الذكر 1 من 14',{exact:true})).toBeVisible();await expect(counter(page)).toHaveText('0');await counter(page).click();await expect(counter(page)).toHaveText('1');
 await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();
 await category(page,'أذكار صلاة الظهر');await expect(counter(page)).toHaveText('0');await expect(page.getByText('الذكر 1 من 12',{exact:true})).toBeVisible();await counter(page).click();await expect(counter(page)).toHaveText('1');
 await page.reload();await open(page);await page.getByLabel('التاريخ',{exact:true}).fill('2026-11-30');await category(page,'أذكار صلاة الفجر');await expect(counter(page)).toHaveText('1');await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();await category(page,'أذكار الصباح');await expect(counter(page)).toHaveText('1');
 await page.getByLabel('التاريخ',{exact:true}).fill('2026-12-01');await category(page,'أذكار الصباح');await expect(counter(page)).toHaveText('0');
});

test('Maghrib and Isha counters are independent and persist',async({page})=>{
 await page.goto('/');await open(page);await page.getByLabel('التاريخ',{exact:true}).fill('2026-11-30');
 await category(page,'أذكار صلاة المغرب');await expect(page.getByText('الذكر 1 من 13',{exact:true})).toBeVisible();await counter(page).click();await counter(page).click();await expect(counter(page)).toHaveText('2');
 for(let i=0;i<4;i++)await page.getByRole('button',{name:'التالي',exact:true}).click();await expect(page.getByText('الذكر 5 من 13',{exact:true})).toBeVisible();await counter(page).click();await expect(counter(page)).toHaveText('1');
 await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();await category(page,'أذكار صلاة العشاء');await expect(page.getByText('الذكر 1 من 12',{exact:true})).toBeVisible();await expect(counter(page)).toHaveText('0');await counter(page).click();
 await page.reload();await open(page);await page.getByLabel('التاريخ',{exact:true}).fill('2026-11-30');await category(page,'أذكار صلاة المغرب');await expect(counter(page)).toHaveText('2');for(let i=0;i<4;i++)await page.getByRole('button',{name:'التالي',exact:true}).click();await expect(counter(page)).toHaveText('1');await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();await category(page,'أذكار صلاة العشاء');await expect(counter(page)).toHaveText('1');
});

test('Asr counters are independent and persistent',async({page})=>{
 await page.goto('/');await open(page);await page.getByLabel('التاريخ',{exact:true}).fill('2026-11-30');
 await category(page,'أذكار صلاة العصر');await expect(page.getByText('الذكر 1 من 12',{exact:true})).toBeVisible();await expect(counter(page)).toHaveText('0');await counter(page).click();await expect(counter(page)).toHaveText('1');
 await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();await category(page,'أذكار صلاة الظهر');await expect(counter(page)).toHaveText('0');
 await page.reload();await open(page);await page.getByLabel('التاريخ',{exact:true}).fill('2026-11-30');await category(page,'أذكار صلاة العصر');await expect(counter(page)).toHaveText('1');
});

test('daily and evening counters persist independently',async({page})=>{
 await page.goto('/');await open(page);await page.getByLabel('التاريخ',{exact:true}).fill('2026-11-30');
 await category(page,'أذكار المساء');await expect(page.getByText('الذكر 1 من 15',{exact:true})).toBeVisible();await counter(page).click();await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();
 await category(page,'الأذكار اليومية');await expect(page.getByText('الذكر 1 من 5',{exact:true})).toBeVisible();await counter(page).click();await counter(page).click();await expect(counter(page)).toHaveText('2');
 await page.reload();await open(page);await page.getByLabel('التاريخ',{exact:true}).fill('2026-11-30');await category(page,'أذكار المساء');await expect(counter(page)).toHaveText('1');await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();await category(page,'الأذكار اليومية');await expect(counter(page)).toHaveText('2');
});
