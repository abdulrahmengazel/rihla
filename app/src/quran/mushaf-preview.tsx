import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PrivacyGate} from '../privacy-gate';
import {MushafPageView} from './MushafPageView';
import {preparePreviewShell} from './mushaf-preview-shell';
import {MushafDownloads} from './MushafDownloads';
import {MushafIndex} from './MushafIndex';
import {useMushafAudio} from './useMushafAudio';
import {MushafAudioControls} from './MushafAudioControls';
import {VerseActions,BookmarkLibrary} from './MushafVerseActions';
import {readMushafBookmarks,writeMushafBookmarks} from './mushaf-bookmarks';
import {readMushafTheme,writeMushafTheme,themeOptions,type MushafTheme} from './mushaf-theme';
import {trackFor,surahFor} from './mushaf-audio-data';
import {PAGE_COUNT,pageNumber} from './mushaf-repository';
import {migrateLegacyReaderData,PAGE_KEY as storageKey} from './mushaf-legacy-migration';
function savedPage(){try{if(new URLSearchParams(location.search).get('integrated')==='1')migrateLegacyReaderData(localStorage)}catch{/* Preserve old data and retry on next open. */}try{const p=Number(localStorage.getItem(storageKey));return pageNumber(p)?p:1}catch{return 1}}
function normalizePage(value:string){return Number(value.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0)))}
function Preview(){
 const [page,P]=useState(savedPage),[open,O]=useState(false),[input,I]=useState(String(page)),[error,E]=useState(''),[selected,V]=useState<string>();
 const integrated=new URLSearchParams(location.search).get('integrated')==='1';
 const independent=integrated||new URLSearchParams(location.search).get('independent')==='1';
 const freshOfficial=integrated||independent||location.pathname.endsWith('/mushaf-official.html');
 const official=freshOfficial||new URLSearchParams(location.search).get('source')==='qf';
 const tajweedKey='rihla-mushaf-tajweed-v1';
 const [tajweed,TJ]=useState(()=>{if(!independent)return official;try{return localStorage.getItem(tajweedKey)!=='off'}catch{return true}});
 function toggleTajweed(){const next=!tajweed;TJ(next);if(independent){try{localStorage.setItem(tajweedKey,next?'on':'off')}catch{}}O(false)}
 const [theme,H]=useState(()=>readMushafTheme(localStorage)),[themeNotice,TN]=useState('');
 function setTheme(next:MushafTheme){H(next);try{writeMushafTheme(localStorage,next);TN('')}catch{TN('تعذر حفظ المظهر على الجهاز')}}
 const start=useRef<{x:number;y:number}|null>(null);
 const [downloads,D]=useState(false),[shellReady,SR]=useState(false);
 useEffect(()=>{if(freshOfficial)return;let alive=true;void preparePreviewShell().then(ready=>{if(alive)SR(ready)},()=>{});return()=>{alive=false}},[freshOfficial]);
 const [modal,M]=useState<'verse'|'bookmarks'>(),[bookmarks,B]=useState(()=>readMushafBookmarks(localStorage));
 function toggle(key:string){if(!trackFor(key))return false;const next=bookmarks.includes(key)?bookmarks.filter(k=>k!==key):[...bookmarks,key];try{writeMushafBookmarks(localStorage,next);B(next);return true}catch{return false}}
 function chooseVerse(key:string){if(trackFor(key)){start.current=null;V(key);M('verse')}}
 function move(p:number){if(!pageNumber(p))return;P(p);I(String(p));V(undefined);M(undefined);E('');try{localStorage.setItem(storageKey,String(p))}catch{}}
 const audio=useMushafAudio(p=>{if(p!==page)move(p)});
 function go(p:number){if(!pageNumber(p))return;audio.stop();move(p)}
 return <main className="mushaf-preview" data-integrated={integrated} data-theme={theme} onKeyDown={e=>{if(['INPUT','SELECT','BUTTON','TEXTAREA','SUMMARY'].includes((e.target as HTMLElement).tagName)||open||modal)return;if(e.key==='ArrowRight')go(page+1);if(e.key==='ArrowLeft')go(page-1)}}>
 {integrated?<button className="mushaf-menu-trigger" type="button" aria-label="فتح التنقل" aria-expanded={open} onClick={()=>{I(String(page));O(true)}}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>:<header className="mushaf-preview-toolbar"><button aria-label="فتح التنقل" aria-expanded={open} onClick={()=>{I(String(page));O(true)}}>☰</button><strong>{independent?'المصحف الرسمي · معاينة مستقلة':official?'المصحف الرسمي · QF 03':'المصحف — معاينة'}</strong><span dir="ltr">{page} / {PAGE_COUNT}</span></header>}
 <section className="mushaf-preview-reading" tabIndex={integrated?0:undefined} aria-label={integrated?'صفحة المصحف؛ اسحب للتنقل بين الصفحات':undefined} onTouchStart={e=>{const t=e.changedTouches[0];start.current={x:t.clientX,y:t.clientY}}} onTouchCancel={()=>start.current=null} onTouchEnd={e=>{const p=start.current;start.current=null;if(!p)return;const t=e.changedTouches[0],dx=t.clientX-p.x,dy=t.clientY-p.y;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)go(page+(dx>0?1:-1))}}>
 <MushafPageView compact={integrated} page={page} selected={selected} playing={audio.track?.key} onVerse={chooseVerse} bookmarks={bookmarks} tajweed={tajweed} official={official} independent={independent}/>
 </section>
 {!integrated&&<footer className="mushaf-preview-toolbar"><button disabled={page===1} onClick={()=>go(page-1)}>السابق</button><span>{selected?'الآية '+selected:'صفحة '+page}</span><button disabled={page===PAGE_COUNT} onClick={()=>go(page+1)}>التالي</button></footer>}
 <MushafAudioControls engine={audio} page={page} selected={selected}/>
 {open&&<div className="mushaf-preview-overlay" onClick={()=>O(false)}><aside className="mushaf-preview-drawer" aria-label="التنقل بين الصفحات" onKeyDown={e=>{if(e.key==='Escape')O(false)}} onClick={e=>e.stopPropagation()}><button onClick={()=>O(false)}>إغلاق</button>{integrated&&<div className="mushaf-drawer-home"><button type="button" onClick={()=>location.replace("./")}>عودة إلى رحلة</button><span dir="ltr">{page} / {PAGE_COUNT}</span></div>}<button type="button" onClick={()=>{O(false);M('bookmarks')}}>العلامات المرجعية ({bookmarks.length})</button>{freshOfficial?<p>المصدر الرسمي — معاينة مباشرة دون تخزين واجهة القارئ؛ التنزيل الرسمي قيد التطوير.</p>:<><button type="button" aria-expanded={downloads} onClick={()=>D(v=>!v)}>التنزيل دون إنترنت</button>{downloads&&<MushafDownloads page={page} shellReady={shellReady}/>}</>}<fieldset className="mushaf-theme-picker"><legend>مظهر المصحف</legend><div>{themeOptions.map(t=><button key={t.id} type="button" aria-pressed={theme===t.id} onClick={()=>setTheme(t.id)}>{t.label}</button>)}</div>{themeNotice&&<p role="status">{themeNotice}</p>}</fieldset><fieldset className="mushaf-theme-picker"><legend>التجويد الملون</legend><button type="button" aria-pressed={tajweed} onClick={toggleTajweed}>{independent?(tajweed?'إيقاف التجويد الملون':'تفعيل التجويد الملون'):(tajweed?'إيقاف التجويد التجريبي':'تفعيل التجويد التجريبي')}</button><p>معاينة بحثية غير معتمدة، تتطلب الاتصال بالإنترنت. الخطوط من Quran Foundation.</p></fieldset><h2>الانتقال إلى صفحة</h2><form onSubmit={e=>{e.preventDefault();const p=normalizePage(input);if(!pageNumber(p)){E('أدخل رقماً من 1 إلى 604');return}go(p);O(false)}}><label>رقم الصفحة<input inputMode="numeric" value={input} onChange={e=>I(e.target.value)}/></label><button type="submit">انتقال</button>{error&&<p role="alert">{error}</p>}</form><MushafIndex page={page} onSelect={entry=>{go(entry.page);O(false)}}/></aside></div>}
 {modal==='verse'&&selected&&<VerseActions key={selected} verse={selected} saved={bookmarks.includes(selected)} onToggle={()=>toggle(selected)} onClose={()=>M(undefined)} onListen={()=>{audio.changeRepeat('none');audio.playVerse(selected,page);M(undefined)}} onRepeat={()=>{audio.changeRepeat('verse');audio.playVerse(selected,page);M(undefined)}} onListenSurah={()=>{audio.changeRepeat('none');audio.playSurah(surahFor(selected));M(undefined)}} onListenFromVerse={()=>{audio.changeRepeat('none');audio.playFromVerse(selected,page);M(undefined)}}/>}
 {modal==='bookmarks'&&<BookmarkLibrary keys={bookmarks} onClose={()=>M(undefined)} onRemove={toggle} onOpen={key=>{const item=trackFor(key);if(item){go(item.page);V(key)}}}/>}
 </main>
}
createRoot(document.getElementById('root')!).render(<PrivacyGate><Preview/></PrivacyGate>);
