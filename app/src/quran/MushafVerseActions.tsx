import {useEffect,useRef,useState,type ReactNode} from 'react';
import {verseLabel} from './mushaf-bookmarks';
import {trackFor} from './mushaf-audio-data';
import {loadTafsir} from './mushaf-tafsir';
function Sheet({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close()}},[]);
 return <dialog ref={ref} className="mushaf-verse-dialog" aria-labelledby="mushaf-dialog-title" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose()}}}><div className="mushaf-dialog-body"><header><h2 id="mushaf-dialog-title">{title}</h2><button type="button" autoFocus onClick={onClose}>إغلاق</button></header>{children}</div></dialog>
}
type TafsirState={status:'idle'}|{status:'loading'}|{status:'error'}|{status:'ready';text:string};
export function VerseActions({verse,saved,onToggle,onListen,onRepeat,onListenSurah,onListenFromVerse,onClose}:{verse:string;saved:boolean;onToggle:()=>boolean;onListen:()=>void;onRepeat:()=>void;onListenSurah:()=>void;onListenFromVerse:()=>void;onClose:()=>void}){
 const [show,T]=useState(false),[attempt,A]=useState(0),[state,S]=useState<TafsirState>({status:'idle'}),[notice,N]=useState('');
 useEffect(()=>{if(!show)return;const controller=new AbortController();S({status:'loading'});loadTafsir(verse,controller.signal).then(text=>{if(!controller.signal.aborted)S({status:'ready',text})},()=>{if(!controller.signal.aborted)S({status:'error'})});return()=>controller.abort()},[verse,show,attempt]);
 return <Sheet title={verseLabel(verse)} onClose={onClose}><div className="mushaf-verse-actions"><button type="button" onClick={()=>T(v=>!v)} aria-expanded={show}>التفسير الميسر</button><button type="button" onClick={onListen}>استماع إلى الآية</button><button type="button" onClick={onRepeat}>تكرار الآية للحفظ</button><button type="button" onClick={onListenSurah}>استماع للسورة كاملة</button><button type="button" onClick={onListenFromVerse}>استماع من الآية حتى نهاية السورة</button><button type="button" aria-pressed={saved} onClick={()=>N(onToggle()?'':'تعذر حفظ العلامة المرجعية')}>{saved?'إزالة العلامة المرجعية':'حفظ علامة مرجعية'}</button></div>{notice&&<p role="alert">{notice}</p>}{show&&<section aria-label="نص التفسير الميسر">{state.status==='loading'||state.status==='idle'?<p role="status">جارٍ تحميل التفسير…</p>:state.status==='error'?<p role="alert">تعذر تحميل التفسير الصحيح. <button type="button" onClick={()=>A(n=>n+1)}>إعادة محاولة التفسير</button></p>:<><p className="mushaf-tafsir-text">{state.text}</p><small>المصدر: التفسير الميسر — Al Quran Cloud</small></>}</section>}</Sheet>
}
export function BookmarkLibrary({keys,onOpen,onRemove,onClose}:{keys:readonly string[];onOpen:(key:string)=>void;onRemove:(key:string)=>boolean;onClose:()=>void}){
 const [error,E]=useState(false);
 return <Sheet title="العلامات المرجعية" onClose={onClose}>{error&&<p role="alert">تعذر تحديث العلامة المرجعية</p>}{!keys.length?<p>لا توجد آيات محفوظة.</p>:<ul className="mushaf-bookmarks-list">{keys.map(key=><li key={key}><button type="button" onClick={()=>onOpen(key)}>{verseLabel(key)} · صفحة {trackFor(key)?.page}</button><button type="button" aria-label={'حذف '+verseLabel(key)} onClick={()=>E(!onRemove(key))}>حذف</button></li>)}</ul>}</Sheet>
}
