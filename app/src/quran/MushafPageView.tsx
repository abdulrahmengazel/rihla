import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {loadMushafPage,type MushafPage,type MushafLine} from './mushaf-repository';
import {loadPageFonts} from './mushaf-fonts';
import {useVersePress} from './useVersePress';
import './mushaf.css';

function Line({line,onVerse,selected,playing,bookmarks}:{line:MushafLine;onVerse?:(key:string)=>void;selected?:string;playing?:string;bookmarks?:readonly string[]}){
 const row=useRef<HTMLDivElement>(null),inner=useRef<HTMLDivElement>(null);
 const [scale,S]=useState(1);
 const press=useVersePress(onVerse);
 useLayoutEffect(()=>{
  const measure=()=>{if(row.current&&inner.current){const width=inner.current.offsetWidth;S(width?Math.min(1,row.current.clientWidth/width):1)}};
  measure();const observer=new ResizeObserver(measure);if(row.current)observer.observe(row.current);if(inner.current)observer.observe(inner.current);return()=>observer.disconnect();
 },[line]);
 return <div className="mushaf-line" ref={row} data-line={line.line}><div ref={inner} className="mushaf-line-inner" style={{transform:'scaleX('+scale+')'}}>
 {line.words.map((word,i)=><span key={i} className="mushaf-glyph" data-verse={word.verse_key} data-selected={!!selected&&selected===word.verse_key} data-playing={!!playing&&playing===word.verse_key} data-bookmarked={!!word.verse_key&&!!bookmarks?.includes(word.verse_key)} onPointerDown={e=>press.start(e,word.verse_key)} onPointerMove={press.move} onPointerUp={press.cancel} onPointerCancel={press.cancel} onPointerLeave={press.cancel} tabIndex={word.type==='end'&&onVerse?0:undefined} role={word.type==='end'&&onVerse?'button':undefined} onKeyDown={word.type==='end'&&word.verse_key&&onVerse?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();press.cancel();onVerse(word.verse_key!)}}:undefined} style={{fontFamily:word.font}} aria-label={word.type==='end'?'نهاية الآية '+word.verse_key:word.text} onContextMenu={word.verse_key&&onVerse?e=>{e.preventDefault();press.cancel();onVerse(word.verse_key!)}:undefined}>{word.char}</span>)}
 </div></div>
}
type LoadState={page:number;status:'loading'}|{page:number;status:'error'}|{page:number;status:'ready';data:MushafPage};
export function MushafPageView({page,onVerse,selected,playing,bookmarks}:{page:number;onVerse?:(key:string)=>void;selected?:string;playing?:string;bookmarks?:readonly string[]}){
 const [attempt,R]=useState(0),[state,S]=useState<LoadState>({page,status:'loading'});
 useEffect(()=>{let current=true;S({page,status:'loading'});(async()=>{try{const data=await loadMushafPage(page);await loadPageFonts(data);if(current)S({page,status:'ready',data})}catch{if(current)S({page,status:'error'})}})();return()=>{current=false}},[page,attempt]);
 if(state.page!==page||state.status==='loading')return <div className="mushaf-message" role="status">جارٍ تحميل صفحة المصحف والخطوط…</div>;
 if(state.status==='error')return <div className="mushaf-message" role="alert">تعذر عرض الصفحة بالخط الصحيح. <button type="button" onClick={()=>R(a=>a+1)}>إعادة المحاولة</button></div>;
 const data=state.data;
 return <article className="mushaf-sheet" dir="rtl" lang="ar" aria-label={'صفحة المصحف '+page} data-page={page} style={{'--mushaf-lines':data.lines.length} as CSSProperties}>
 <header className="mushaf-sheet-meta">{data.surahs.map(s=>s.name_arabic).join(' · ')}</header>
 <div className="mushaf-lines">{data.lines.map(line=><Line key={line.line} line={line} onVerse={onVerse} selected={selected} playing={playing} bookmarks={bookmarks}/>)}</div>
 <footer className="mushaf-sheet-meta">{page.toLocaleString('ar-EG')}</footer>
 </article>
}
