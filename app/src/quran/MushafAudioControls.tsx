import {useState} from 'react';
import {mushafIndex} from './mushaf-index';
import {pageTracks,surahFor} from './mushaf-audio-data';
import {useMushafAudio} from './useMushafAudio';
type Engine=ReturnType<typeof useMushafAudio>;
export function MushafAudioControls({engine,page,selected}:{engine:Engine;page:number;selected?:string}){
 const {track,status,repeat,speed,scope,playPage,playContinuous,playSurah,playVerse,playFromVerse,pause,resume,retry,stop,changeRepeat,changeSpeed}=engine;
 const [choice,C]=useState<{page:number;surah:number}>();
 const currentSurah=selected?surahFor(selected):surahFor(pageTracks(page)[0]?.key??'1:1');
 const surah=choice?.page===page?choice.surah:currentSurah;
 return <section className="mushaf-audio" aria-label="مشغل التلاوة"><details><summary>التلاوة · المنشاوي المعلم{track?' · '+track.key:''}</summary><div className="mushaf-audio-panel">
 <div className="mushaf-audio-settings"><label>السورة<select aria-label="السورة" value={surah} onChange={e=>C({page,surah:Number(e.target.value)})}>{mushafIndex.surah.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><button type="button" onClick={()=>playSurah(surah)}>استماع للسورة كاملة</button></div>
 <div className="mushaf-audio-actions"><button type="button" onClick={()=>playPage(page)}>استماع للصفحة</button><button type="button" onClick={()=>playContinuous(page)}>تلاوة مستمرة</button>{selected&&<><button type="button" onClick={()=>playVerse(selected,page)}>استماع للآية المحددة</button><button type="button" onClick={()=>playFromVerse(selected,page)}>استماع من الآية حتى نهاية السورة</button></>}
 {track&&<>{status==='playing'||status==='loading'?<button type="button" onClick={pause}>إيقاف مؤقت</button>:status==='paused'?<button type="button" onClick={resume}>استئناف التلاوة</button>:null}{status==='error'&&<button type="button" onClick={retry}>إعادة محاولة التلاوة</button>}<button type="button" onClick={stop}>إيقاف التلاوة</button></>}</div>
 <div className="mushaf-audio-settings"><label>التكرار<select aria-label="التكرار" value={repeat} onChange={e=>changeRepeat(e.target.value as Engine['repeat'])}><option value="none">بدون تكرار</option><option value="verse">تكرار الآية</option><option value="page" disabled={!!track&&scope==='verse'}>تكرار الصفحة</option><option value="surah" disabled={!!track&&scope!=='surah'&&scope!=='continuous'}>تكرار السورة</option></select></label><label>سرعة التلاوة<select aria-label="سرعة التلاوة" value={speed} onChange={e=>changeSpeed(Number(e.target.value))}>{[.75,1,1.25,1.5].map(n=><option key={n} value={n}>{n}×</option>)}</select></label></div>
 <p role={status==='error'?'alert':'status'}>{status==='error'?'تعذر تشغيل التلاوة. تحقق من الاتصال وأعد المحاولة.':status==='loading'?'جارٍ تحميل التلاوة…':status==='playing'?'يتم تشغيل الآية '+track?.key:status==='paused'?'التلاوة متوقفة مؤقتاً':'اختر السورة أو الصفحة أو الآية للاستماع'}</p></div></details></section>;
}
