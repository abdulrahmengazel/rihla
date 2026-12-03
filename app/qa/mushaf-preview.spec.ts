import {test,expect,type Page} from '@playwright/test';
import {mushafIndex,searchIndex,isIndexEntryOnPage} from '../src/quran/mushaf-index';
import {tracks,pageTracks,nextTrack,recitationUrl,trackFor,surahTracks,playbackRange,SURAH_VERSE_COUNTS} from '../src/quran/mushaf-audio-data';
import {readMushafBookmarks,writeMushafBookmarks,BOOKMARK_KEY} from '../src/quran/mushaf-bookmarks';
import {tafsirUrl,validateTafsir} from '../src/quran/mushaf-tafsir';
import {readMushafTheme,writeMushafTheme,THEME_KEY} from '../src/quran/mushaf-theme';
import {fontUrl} from '../src/quran/mushaf-fonts';
test.use({serviceWorkers:'block'});
async function mockAudio(page:Page){
 await page.addInitScript(()=>{
  const player:HTMLAudioElement[]=[];
  const w=window as typeof window&{testAudio:HTMLAudioElement[]};w.testAudio=player;
  window.Audio=function(){const a=document.createElement('audio');let src='';Object.defineProperty(a,'src',{get:()=>src,set:(value:string)=>{src=value}});Object.defineProperty(a,'play',{value:()=>{a.dispatchEvent(new Event('playing'));return Promise.resolve()}});Object.defineProperty(a,'pause',{value:()=>{a.dispatchEvent(new Event('pause'))}});Object.defineProperty(a,'load',{value:()=>{}});player.push(a);return a} as unknown as typeof Audio;
 });
}
const currentAudio=(page:Page)=>page.evaluate(()=>(window as typeof window&{testAudio:HTMLAudioElement[]}).testAudio.at(-1)?.src);
const emitAudio=(page:Page,type:string)=>page.evaluate(t=>{const a=(window as typeof window&{testAudio:HTMLAudioElement[]}).testAudio.at(-1)!;a.dispatchEvent(new Event(t))},type);

test('QCF4 font addresses follow source naming and reject unknown fonts',()=>{
 expect(fontUrl('QCF4_Hafs_01')).toContain('/QCF4_Hafs_01_W.woff2');
 expect(fontUrl('QCF4_QBSML')).toContain('/QCF4_QBSML.woff2');
 expect(()=>fontUrl('QCF4_Hafs_48')).toThrow();
});
test('preview bounds navigation and remembers page; failed requests never display glyphs',async({page})=>{
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/5130511027e769f0a8f4eeb7f00f46bde3788d60/pages/**',r=>r.fulfill({status:503,body:''}));
 await page.goto('/mushaf-preview.html');
 await expect(page.getByRole('alert')).toContainText('تعذر عرض الصفحة');
 await expect(page.locator('.mushaf-glyph')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'السابق',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByLabel('رقم الصفحة').fill('٦٠٥');
 await page.getByRole('button',{name:'انتقال',exact:true}).click();
 await expect(page.getByText('أدخل رقماً من 1 إلى 604')).toBeVisible();
 await page.getByLabel('رقم الصفحة').fill('٦٠٤');
 await page.getByRole('button',{name:'انتقال',exact:true}).click();
 await expect(page.getByRole('button',{name:'التالي',exact:true})).toBeDisabled();
 await page.reload();
 await expect(page.getByRole('button',{name:'التالي',exact:true})).toBeDisabled();
});
test('glyphs remain hidden when the font cannot load',async({page})=>{
 const data={page:3,font:'QCF4_Hafs_01',surahs:[{id:2,name:'fixture',name_arabic:'fixture',verse_start:6,verse_end:6}],lines:Array.from({length:15},(_,i)=>({line:i+1,words:[{code:0xf100+i,char:String.fromCodePoint(0xf100+i),font:'QCF4_Hafs_01',text:'fixture',type:i===14?'end':'word',verse_key:'2:6',position:i+1}]}))};
 await page.addInitScript(()=>localStorage.setItem('rihla-mushaf-preview-page','3'));
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/5130511027e769f0a8f4eeb7f00f46bde3788d60/pages/**',r=>r.fulfill({json:data,headers:{'access-control-allow-origin':'*'}}));
 let requested=false;
 await page.route('https://cdn.jsdelivr.net/gh/MohamadHajjRabee/quran-qcf4@5130511027e769f0a8f4eeb7f00f46bde3788d60/fonts-woff2/**',r=>{requested=true;return r.abort()});
 await page.goto('/mushaf-preview.html');
 await expect(page.getByRole('alert')).toContainText('تعذر عرض الصفحة');
 expect(requested).toBe(true);
 await expect(page.locator('.mushaf-glyph')).toHaveCount(0);
});

test('index contains all divisions, searchable Arabic names and QCF4 page ranges',()=>{
 expect([mushafIndex.surah.length,mushafIndex.juz.length,mushafIndex.hizb.length]).toEqual([114,30,60]);
 expect(searchIndex('surah','آل عِمران')[0]).toMatchObject({id:3,page:50});
 expect(searchIndex('juz','٣٠')[0]).toMatchObject({id:30,page:582});
 expect(searchIndex('hizb','٦٠')[0]).toMatchObject({id:60,key:'87:1'});
 expect(mushafIndex.surah[79]).toMatchObject({id:80,page:585,lastPage:586});
 expect(isIndexEntryOnPage(mushafIndex.surah[79],586)).toBe(true);
 expect(isIndexEntryOnPage(mushafIndex.surah[80],586)).toBe(true);
 expect(searchIndex('surah','not-found')).toEqual([]);
 for(const kind of Object.keys(mushafIndex) as (keyof typeof mushafIndex)[])for(const entry of mushafIndex[kind]){expect(entry.page).toBeGreaterThanOrEqual(1);expect(entry.lastPage).toBeGreaterThanOrEqual(entry.page);expect(entry.lastPage).toBeLessThanOrEqual(604)}
});
test('index navigation works while page service is unavailable',async({page})=>{
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/5130511027e769f0a8f4eeb7f00f46bde3788d60/pages/**',r=>r.fulfill({status:503,body:''}));
 await page.goto('/mushaf-preview.html');
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByLabel('البحث في الفهرس').fill('آل عِمران');
 await page.getByRole('button',{name:/آل عمران/}).click();
 await expect(page.getByText('50 / 604',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await expect(page.getByRole('button',{name:/آل عمران/})).toHaveAttribute('aria-current','location');
 await page.getByRole('button',{name:'الأجزاء',exact:true}).click();
 await page.getByLabel('البحث في الفهرس').fill('٣٠');
 await page.getByRole('button',{name:/الجزء 30/}).click();
 await expect(page.getByText('582 / 604',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByRole('button',{name:'الأحزاب',exact:true}).click();
 await page.getByLabel('البحث في الفهرس').fill('٦٠');
 await page.getByRole('button',{name:/الحزب 60/}).click();
 await expect(page.getByText('591 / 604',{exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByText('591 / 604',{exact:true})).toBeVisible();
});

test('recitation uses canonical verse order, exact filenames and bounded repeat',()=>{
 expect(tracks).toHaveLength(6236);expect(new Set(tracks.map(t=>t.key)).size).toBe(6236);
 expect(recitationUrl('2:255')).toBe('https://everyayah.com/data/Minshawy_Teacher_128kbps/002255.mp3');
 expect(()=>recitationUrl('1:8')).toThrow();expect(()=>recitationUrl('114:7')).toThrow();
 const last=pageTracks(1).at(-1)!;expect(last.key).toBe('1:7');
 expect(nextTrack(last,'none')).toEqual(pageTracks(2)[0]);expect(nextTrack(last,'verse')).toEqual(last);expect(nextTrack(last,'page')).toEqual(pageTracks(1)[0]);
 expect(nextTrack(tracks.at(-1)!,'none')).toBeUndefined();expect(pageTracks(604).at(-1)?.key).toBe('114:6');
});
test('audio player repeats, advances, retries and stops on manual navigation',async({page})=>{
 await mockAudio(page);
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/5130511027e769f0a8f4eeb7f00f46bde3788d60/pages/**',r=>r.fulfill({status:503,body:''}));
  await page.goto('/mushaf-preview.html');
 await page.getByText('التلاوة · المنشاوي المعلم',{exact:true}).click();
 await page.getByRole('button',{name:'تلاوة مستمرة',exact:true}).click();
 const emit=(type:string)=>emitAudio(page,type);
 const current=()=>currentAudio(page);
 await expect.poll(current).toContain('001001.mp3');
 await page.getByLabel('التكرار').selectOption('verse');await emit('ended');await expect.poll(current).toContain('001001.mp3');
 await page.getByLabel('التكرار').selectOption('page');for(let i=0;i<7;i++)await emit('ended');await expect.poll(current).toContain('001001.mp3');
 await page.getByLabel('التكرار').selectOption('none');await emit('ended');await expect.poll(current).toContain('001002.mp3');
 await page.getByLabel('سرعة التلاوة').selectOption('0.75');await expect.poll(()=>page.evaluate(()=>(window as typeof window&{testAudio:HTMLAudioElement[]}).testAudio.at(-1)?.playbackRate)).toBe(.75);
 await page.getByRole('button',{name:'إيقاف مؤقت'}).click();await page.getByRole('button',{name:'استئناف التلاوة'}).click();
 await emit('error');await page.getByRole('button',{name:'إعادة محاولة التلاوة'}).click();await expect.poll(current).toContain('001002.mp3');
 for(let i=0;i<6;i++)await emit('ended');
 await expect.poll(current).toContain('002001.mp3');
 await expect(page.getByText('2 / 604',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'التالي',exact:true}).click();
 await expect(page.getByRole('button',{name:'إيقاف التلاوة'})).toHaveCount(0);
});

test('tafsir and bookmark data reject unknown verses and wrong editions',()=>{
 const data={code:200,data:{surah:{number:2},numberInSurah:6,edition:{identifier:'ar.muyassar'},text:'test fixture'}};
 expect(tafsirUrl('2:6')).toBe('https://api.alquran.cloud/v1/ayah/2:6/ar.muyassar');
 expect(()=>tafsirUrl('1:8')).toThrow();expect(validateTafsir(data,'2:6')).toBe('test fixture');
 expect(()=>validateTafsir(data,'2:7')).toThrow();
 expect(()=>validateTafsir({...data,data:{...data.data,edition:{identifier:'other'}}},'2:6')).toThrow();
 let value='["2:6","2:6","1:8",null]';
 const storage={getItem:()=>value,setItem:(_key:string,next:string)=>{value=next}};
 expect(readMushafBookmarks(storage)).toEqual(['2:6']);writeMushafBookmarks(storage,['2:6','1:1']);expect(readMushafBookmarks(storage)).toEqual(['2:6','1:1']);expect(()=>writeMushafBookmarks(storage,['1:8'])).toThrow();
});
test('long press opens verse options, validates tafsir, and bookmarks survive reload',async({page})=>{
 await mockAudio(page);
 await page.addInitScript(()=>{localStorage.setItem('rihla-mushaf-preview-page','3');window.FontFace=class{status='loaded';load(){return Promise.resolve(this)}} as unknown as typeof FontFace;Object.defineProperty(document.fonts,'add',{value:()=>document.fonts})});
 const data={page:3,font:'QCF4_Hafs_01',surahs:[{id:2,name:'fixture',name_arabic:'fixture',verse_start:6,verse_end:6}],lines:Array.from({length:15},(_,i)=>({line:i+1,words:[{code:0xf100+i,char:String.fromCodePoint(0xf100+i),font:'QCF4_Hafs_01',text:'fixture',type:i===14?'end':'word',verse_key:'2:6',position:i+1}]}))};
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/5130511027e769f0a8f4eeb7f00f46bde3788d60/pages/**',r=>r.fulfill({json:data,headers:{'access-control-allow-origin':'*'}}));
 await page.route('https://cdn.jsdelivr.net/gh/MohamadHajjRabee/quran-qcf4@5130511027e769f0a8f4eeb7f00f46bde3788d60/fonts-woff2/**',r=>r.fulfill({body:'fixture',headers:{'access-control-allow-origin':'*'}}));
 let requests=0;
 await page.route('https://api.alquran.cloud/v1/ayah/2:6/ar.muyassar',r=>r.fulfill({json:{code:200,data:{surah:{number:2},numberInSurah:++requests===1?7:6,edition:{identifier:'ar.muyassar'},text:'fixture tafsir'}},headers:{'access-control-allow-origin':'*'}}));
 await page.goto('/mushaf-preview.html');
 const glyph=page.locator('[data-verse="2:6"]').first();await expect(glyph).toBeVisible();
 await glyph.dispatchEvent('pointerdown',{pointerId:1,isPrimary:true,button:0,clientX:10,clientY:10});
 await glyph.dispatchEvent('pointermove',{pointerId:1,isPrimary:true,clientX:50,clientY:10});
 await page.waitForTimeout(550);await expect(page.getByRole('dialog')).toHaveCount(0);
 await glyph.dispatchEvent('pointerdown',{pointerId:1,isPrimary:true,button:0,clientX:10,clientY:10});
 await expect(page.getByRole('dialog')).toBeVisible();await glyph.dispatchEvent('pointerup',{pointerId:1,isPrimary:true});
 await page.getByRole('button',{name:'التفسير الميسر',exact:true}).click();await expect(page.getByRole('alert')).toContainText('تعذر تحميل التفسير الصحيح');
 await page.getByRole('button',{name:'إعادة محاولة التفسير'}).click();await expect(page.getByText('fixture tafsir')).toBeVisible();
 await page.getByRole('button',{name:'حفظ علامة مرجعية'}).click();await expect(page.getByRole('button',{name:'إزالة العلامة المرجعية'})).toBeVisible();
 await page.getByRole('button',{name:'إغلاق',exact:true}).click();await page.reload();
 await expect(page.locator('[data-bookmarked="true"]')).toHaveCount(15);
 await page.getByRole('button',{name:'فتح التنقل'}).click();await page.getByRole('button',{name:'العلامات المرجعية (1)'}).click();
 await page.getByRole('button',{name:/البقرة · الآية 6 · صفحة 3/}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.locator('[data-selected="true"]')).toHaveCount(15);
 await page.getByRole('button',{name:'فتح التنقل'}).click();await page.getByRole('button',{name:'العلامات المرجعية (1)'}).click();await page.getByRole('button',{name:/حذف البقرة/}).click();
 await expect(page.getByText('لا توجد آيات محفوظة.')).toBeVisible();expect(await page.evaluate(key=>localStorage.getItem(key),BOOKMARK_KEY)).toBe('[]');
 await page.getByRole('button',{name:'إغلاق',exact:true}).click();
 await page.locator('[data-verse="2:6"]').first().dispatchEvent('contextmenu');
 await page.getByRole('button',{name:'استماع من الآية حتى نهاية السورة',exact:true}).click();
 await expect.poll(()=>currentAudio(page)).toContain('002006.mp3');
 await emitAudio(page,'ended');
 await expect.poll(()=>currentAudio(page)).toContain('002007.mp3');
});

test('reader theme validates saved preference and falls back safely',()=>{
 let value='bad';const storage={getItem:()=>value,setItem:(_key:string,next:string)=>{value=next}};
 expect(readMushafTheme(storage)).toBe('system');writeMushafTheme(storage,'paper');expect(readMushafTheme(storage)).toBe('paper');
});
test('explicit theme persists and overrides operating system theme',async({page})=>{
 await page.emulateMedia({colorScheme:'dark'});
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/**',r=>r.fulfill({status:503,body:''}));
 await page.goto('/mushaf-preview.html');
 const root=page.locator('.mushaf-preview');await expect(root).toHaveAttribute('data-theme','system');await expect(root).toHaveCSS('color','rgb(238, 230, 210)');
 await page.getByRole('button',{name:'فتح التنقل'}).click();await page.getByRole('button',{name:'فاتح',exact:true}).click();await expect(root).toHaveCSS('color','rgb(36, 38, 34)');
 await page.getByRole('button',{name:'ورقي',exact:true}).click();await expect(root).toHaveCSS('color','rgb(62, 48, 34)');
 await page.reload();await expect(root).toHaveAttribute('data-theme','paper');expect(await page.evaluate(key=>localStorage.getItem(key),THEME_KEY)).toBe('paper');
 await page.getByRole('button',{name:'فتح التنقل'}).click();await page.getByRole('button',{name:'داكن',exact:true}).click();await expect(root).toHaveCSS('color','rgb(238, 230, 210)');
});

test('download range saves validated page, fonts and tafsir locally and can clear content',async({page,context})=>{
 await page.addInitScript(()=>{localStorage.setItem('rihla-mushaf-preview-page','3');window.FontFace=class{status='loaded';load(){return Promise.resolve(this)}} as unknown as typeof FontFace;Object.defineProperty(document.fonts,'add',{value:()=>document.fonts})});
 const data={page:3,font:'QCF4_Hafs_01',surahs:[{id:2,name:'fixture',name_arabic:'fixture',verse_start:6,verse_end:6}],lines:Array.from({length:15},(_,i)=>({line:i+1,words:[{code:0xf100+i,char:String.fromCodePoint(0xf100+i),font:'QCF4_Hafs_01',text:'fixture',type:i===14?'end':'word',verse_key:'2:6',position:i+1}]}))};
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/**',r=>r.fulfill({json:data,headers:{'access-control-allow-origin':'*'}}));
 await page.route('https://cdn.jsdelivr.net/gh/MohamadHajjRabee/quran-qcf4@*/fonts-woff2/**',r=>r.fulfill({body:'fixture',headers:{'access-control-allow-origin':'*'}}));
 await page.route('https://api.alquran.cloud/v1/ayah/2:6/ar.muyassar',r=>r.fulfill({json:{code:200,data:{surah:{number:2},numberInSurah:6,edition:{identifier:'ar.muyassar'},text:'offline fixture tafsir'}},headers:{'access-control-allow-origin':'*'}}));
 await page.route('https://everyayah.com/data/Minshawy_Teacher_128kbps/002006.mp3',r=>r.fulfill({body:Buffer.concat([Buffer.from('ID3'),Buffer.alloc(200)]),headers:{'access-control-allow-origin':'*','content-type':'audio/mpeg'}}));
 await page.goto('/mushaf-preview.html');await expect(page.locator('.mushaf-glyph')).toHaveCount(15);
 await page.getByRole('button',{name:'فتح التنقل'}).click();await page.getByRole('button',{name:'التنزيل دون إنترنت',exact:true}).click();
 await page.getByLabel('التفسير الميسر',{exact:true}).check();await page.getByLabel('التلاوة — المنشاوي المعلم',{exact:true}).check();await page.getByRole('button',{name:'تنزيل الصفحات والخطوط'}).click();
 await expect(page.getByText('اكتمل تنزيل النطاق المحدد.')).toBeVisible();
 const counts=await page.evaluate(async()=>{const keys=(await caches.keys()).filter(k=>k.startsWith('rihla-mushaf-'));return Promise.all(keys.map(async k=>(await (await caches.open(k)).keys()).length))});
 expect(counts.filter(n=>n===1).length).toBe(4);
 await page.unrouteAll();await page.route('https://raw.githubusercontent.com/**',r=>r.abort());await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());await page.route('https://api.alquran.cloud/**',r=>r.abort());await page.route('https://everyayah.com/**',r=>r.abort());
 await page.reload();await expect(page.locator('.mushaf-glyph')).toHaveCount(15);
 await page.locator('[data-verse="2:6"]').first().dispatchEvent('contextmenu');await page.getByRole('button',{name:'التفسير الميسر',exact:true}).click();await expect(page.getByText('offline fixture tafsir')).toBeVisible();await page.getByRole('button',{name:'إغلاق',exact:true}).click();
 await page.getByRole('button',{name:'فتح التنقل'}).click();await page.getByRole('button',{name:'التنزيل دون إنترنت',exact:true}).click();await page.getByRole('button',{name:'حذف المحتوى المخزن'}).click();await page.getByRole('button',{name:'تأكيد الحذف'}).click();await expect(page.getByText('حُذف المحتوى المخزن فقط.')).toBeVisible();
 expect(await page.evaluate(async()=>{const keys=await caches.keys();return (await Promise.all(keys.filter(k=>k.startsWith('rihla-mushaf-')).map(async k=>(await (await caches.open(k)).keys()).length))).reduce((a,b)=>a+b,0)})).toBe(0);
});

test('all 114 surahs have exact playback boundaries and repeat starts',()=>{
 for(let s=1;s<=114;s++){
  const group=surahTracks(s);
  expect(group).toHaveLength(SURAH_VERSE_COUNTS[s-1]);
  expect(group[0].key).toBe(s+':1');
  const last=group.at(-1)!;
  expect(last.key).toBe(s+':'+SURAH_VERSE_COUNTS[s-1]);
  const bounds=playbackRange(group[0],'surah')!;
  expect(nextTrack(last,'none',bounds)).toBeUndefined();
  expect(nextTrack(last,'surah',bounds)).toEqual(group[0]);
  const tail=playbackRange(last,'surah-tail')!;
  expect(nextTrack(last,'none',tail)).toBeUndefined();
  expect(nextTrack(last,'verse',tail)).toEqual(last);
  for(let i=0;i<group.length-1;i++)expect(nextTrack(group[i],'none',bounds)).toEqual(group[i+1]);
 }
 expect(surahTracks(0)).toEqual([]);expect(surahTracks(115)).toEqual([]);
 const page=pageTracks(2),bounds=playbackRange(page[0],'page')!;
 expect(nextTrack(page.at(-1)!,'none',bounds)).toBeUndefined();
 expect(nextTrack(page.at(-1)!,'page',bounds)).toEqual(page[0]);
 const single=trackFor('2:6')!;
 expect(nextTrack(single,'none',playbackRange(single,'verse'))).toBeUndefined();
 expect(nextTrack(single,'none',playbackRange(single,'surah-tail'))?.key).toBe('2:7');
});
test('surah playback begins at the first verse, advances pages and stops or repeats at the chapter boundary',async({page})=>{
 await mockAudio(page);
 await page.route('**/api/mushaf/*',r=>r.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:''}));
 await page.goto('/mushaf-preview.html?source=qf&integrated=1');
 await page.locator('.mushaf-audio summary').click();
 await page.getByLabel('السورة',{exact:true}).selectOption('2');
 await page.getByRole('button',{name:'استماع للسورة كاملة',exact:true}).click();
 await expect.poll(()=>currentAudio(page)).toContain('002001.mp3');
 for(let i=0;i<5;i++)await emitAudio(page,'ended');
 await expect.poll(()=>currentAudio(page)).toContain('002006.mp3');
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('rihla-mushaf-preview-page'))).toBe('3');
 await page.getByRole('button',{name:'إيقاف التلاوة',exact:true}).click();
 await page.getByLabel('السورة',{exact:true}).selectOption('112');
 await page.getByRole('button',{name:'استماع للسورة كاملة',exact:true}).click();
 await expect.poll(()=>currentAudio(page)).toContain('112001.mp3');
 for(let i=0;i<3;i++)await emitAudio(page,'ended');
 await expect.poll(()=>currentAudio(page)).toContain('112004.mp3');
 await emitAudio(page,'ended');
 await expect(page.getByRole('button',{name:'إيقاف التلاوة',exact:true})).toHaveCount(0);
 await expect.poll(()=>currentAudio(page)).toContain('112004.mp3');
 await page.getByLabel('السورة',{exact:true}).selectOption('112');
 await page.getByRole('button',{name:'استماع للسورة كاملة',exact:true}).click();
 await page.getByLabel('التكرار',{exact:true}).selectOption('surah');
 for(let i=0;i<4;i++)await emitAudio(page,'ended');
 await expect.poll(()=>currentAudio(page)).toContain('112001.mp3');
 await page.getByLabel('التكرار',{exact:true}).selectOption('none');
 for(let i=0;i<4;i++)await emitAudio(page,'ended');
 await expect(page.getByRole('button',{name:'إيقاف التلاوة',exact:true})).toHaveCount(0);
});
