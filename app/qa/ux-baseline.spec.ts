import {test,expect,type Locator} from '@playwright/test';
import {fresh,suggestedRizqProgram} from '../src/core/model';

const date='2026-12-09';
for(const scenario of ['fresh','populated'] as const)test('daily focused UX '+scenario,async({page},info)=>{
 await page.setViewportSize({width:390,height:844});
 await page.clock.setFixedTime(new Date(date+'T10:00:00Z'));
 if(scenario==='populated'){
  const state=fresh();
  state.start=date;
  state.programs=[suggestedRizqProgram(date)];
  state.days[date]={values:{w1:1,ist:15},notes:{note:'ملاحظة سابقة'},charity:[],read:20};
  await page.addInitScript(({state,date})=>{
   if(!localStorage.getItem('rihla-v4-preview')){
    localStorage.setItem('rihla-v4-preview',JSON.stringify(state));
    localStorage.setItem('rihla-v4-dhikr-'+date,JSON.stringify({'1':15}));
   }
  },{state,date});
 }
 const measures:Record<string,number>={};
 let actions=0;
 const start=async()=>{await page.goto('/');await expect(page.getByRole('navigation').getByRole('button',{name:'اليوم',exact:true})).toHaveAttribute('aria-current','page');actions=0;};
 const button=(name:string)=>page.getByRole('button',{name,exact:true});
 const click=async(locator:Locator)=>{await locator.click();actions++;};
 const fill=async(locator:Locator,value:string)=>{await locator.fill(value);actions++;};
 const check=async(locator:Locator)=>{await locator.check();actions++;};
 const record=(name:string,budget:number)=>{measures[name]=actions;expect(actions, name+' action count').toBe(budget);};

 await start();
 await click(button('مواقيت الصلاة والأذكار'));
 const prayer=page.getByRole('checkbox',{name:'تسجيل صلاة الفجر',exact:true});
 await check(prayer);
 await expect(prayer).toBeChecked();
 await expect.poll(()=>page.evaluate(d=>JSON.parse(localStorage.getItem('rihla-v4-preview')??'{}').days?.[d]?.values?.w0,date)).toBe(1);
 record('recordPrayer',2);

 await start();
 await click(button('فتح الأذكار'));
 await click(button('فتح الأذكار').first());
 const counter=button('زيادة العداد');
 await expect(counter).toHaveText('0');
 await click(counter);
 await expect(counter).toHaveText('1');
 record('incrementDhikr',3);

 await start();
 await click(page.getByText('أنشطتي وسجلاتي',{exact:true}));
 await click(button('متابعة الختمة'));
 await fill(page.getByRole('spinbutton',{name:'المقدار اليومي',exact:true}),'40');
 await click(button('تفعيل الورد'));
 const reading=page.getByRole('spinbutton',{name:'المقدار المقروء',exact:true});
 await fill(reading,'35');
 await expect(reading).toHaveValue('35');
 await expect.poll(()=>page.evaluate(d=>JSON.parse(localStorage.getItem('rihla-v4-preview')??'{}').quranGoals?.[0]?.readings?.[d],date)).toBe(35);
 record('recordReading',5);

 await start();
 await click(page.getByText('أنشطتي وسجلاتي',{exact:true}));
 await click(button('تدوين اليوم'));
 await fill(page.getByRole('textbox',{name:'ماذا تعلمت؟',exact:true}),'اختبار المسار اليومي');
 await expect.poll(()=>page.evaluate(d=>JSON.parse(localStorage.getItem('rihla-v4-preview')??'{}').days?.[d]?.notes?.note,date)).toBe('اختبار المسار اليومي');
 record('writeJournal',3);

 await start();
 await click(page.getByText('أنشطتي وسجلاتي',{exact:true}));
 await click(button('برامجي'));
 await click(button('إضافة برنامج'));
 await fill(page.getByRole('textbox',{name:'اسم البرنامج',exact:true}),'برنامج قياس');
 await check(page.getByRole('group',{name:'عادات البرنامج',exact:true}).getByRole('checkbox').first());
 await click(button('حفظ البرنامج'));
 await expect(page.getByText('برنامج قياس',{exact:true})).toBeVisible();
 record('createProgram',6);

 await start();
 await click(button('فتح المصحف'));
 await expect(page).toHaveURL(/mushaf-preview\.html\?source=qf&integrated=1/);
 record('openMushaf',1);
 expect(Object.values(measures).reduce((sum,value)=>sum+value,0)).toBe(20);
 await info.attach('ux-focused-'+scenario,{body:JSON.stringify({scenario,width:390,measures},null,2),contentType:'application/json'});
});
