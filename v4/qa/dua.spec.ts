import {test,expect,type Page} from '@playwright/test';
import {validExtra,decodeBackup,restore} from '../src/backup';
import {parse} from '../../v3/src/model';
import {duas} from '../src/dua';
import {duaFavoritesKey} from '../src/dua-favorites';
import {personalDuaKey} from '../src/personal-dua';
async function openDuas(page:Page){await page.getByRole('button',{name:'العبادات',exact:true}).click();await page.getByRole('button',{name:'الأدعية',exact:true}).click()}
test('catalog identifiers and backup validation',()=>{
 expect(new Set(duas.map(d=>d.id)).size).toBe(duas.length);
 const extras={[duaFavoritesKey]:JSON.stringify(['q201']),[personalDuaKey]:JSON.stringify([{id:'p-12345678-1234-1234-1234-123456789abc',title:'دعائي',text:'اللهم ارحمني'}])};
 expect(validExtra(duaFavoritesKey,'["unknown"]')).toBe(false);
 expect(validExtra(duaFavoritesKey,'["q201","q201"]')).toBe(false);
 expect(validExtra(personalDuaKey,'[{"id":"bad","title":"","text":""}]')).toBe(false);
 const backup=decodeBackup({format:'rihla-v4-backup',version:1,state:parse(null),extras});
 const map=new Map<string,string>();
 const storage={get length(){return map.size},key:(i:number)=>[...map.keys()][i]??null,getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)},removeItem:(k:string)=>{map.delete(k)}} as Storage;
 restore(storage,backup);
 for(const [k,v] of Object.entries(extras))expect(storage.getItem(k)).toBe(v);
});
test('search and favorites persist without recording daily dua',async({page})=>{
 await page.goto('./');await openDuas(page);
 await page.getByLabel('البحث في الأدعية').fill('زيادة العلم');
 await page.getByRole('button',{name:'حفظ الدعاء',exact:true}).click();
 await expect(page.getByLabel('دعوت الله في هذا اليوم')).not.toBeChecked();
 await page.reload();await openDuas(page);
 await page.getByRole('button',{name:'المفضلة (1)',exact:true}).click();
 await expect(page.getByText('زيادة العلم',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'إزالة الدعاء من المفضلة'}).click();
 await expect(page.getByText('لا توجد أدعية في المفضلة بعد')).toBeVisible();
});
test('personal dua create edit reload and delete',async({page})=>{
 await page.goto('./');await openDuas(page);
 await page.getByRole('button',{name:'أدعيتي الشخصية'}).click();
 await page.getByRole('button',{name:'إضافة دعاء شخصي'}).click();
 await page.getByRole('button',{name:'حفظ الدعاء الشخصي'}).click();
 await expect(page.getByText('أدخل عنوان الدعاء ونصه')).toBeVisible();
 await page.getByLabel('عنوان الدعاء').fill('دعائي الخاص');
 await page.getByLabel('نص الدعاء',{exact:true}).fill('اللهم ارحمني');
 await page.getByRole('button',{name:'حفظ الدعاء الشخصي'}).click();
 await page.reload();await openDuas(page);
 await page.getByRole('button',{name:'أدعيتي الشخصية'}).click();
 await expect(page.getByText('دعائي الخاص',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'تعديل الدعاء'}).click();
 await page.getByLabel('عنوان الدعاء').fill('دعائي المعدل');
 await page.getByRole('button',{name:'حفظ الدعاء الشخصي'}).click();
 await expect(page.getByText('دعائي المعدل',{exact:true})).toBeVisible();
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'حذف الدعاء',exact:true}).click();
 await expect(page.getByText('لا توجد أدعية شخصية بعد')).toBeVisible();
});
test('explicit daily dua is persisted and reversible',async({page})=>{
 await page.goto('./');await openDuas(page);
 await page.getByLabel('دعوت الله في هذا اليوم').check();
 await page.reload();await openDuas(page);
 await expect(page.getByLabel('دعوت الله في هذا اليوم')).toBeChecked();
 await page.getByLabel('دعوت الله في هذا اليوم').uncheck();
 await page.reload();await openDuas(page);
 await expect(page.getByLabel('دعوت الله في هذا اليوم')).not.toBeChecked();
});
