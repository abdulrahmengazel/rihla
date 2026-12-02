import {useEffect,useRef,useState} from 'react';
import {clearMushafContent,storageSummary} from './mushaf-cache';
import {clearAudioHint,downloadMushafRange,type DownloadProgress} from './mushaf-offline';
import {PAGE_COUNT,pageNumber} from './mushaf-repository';
const names=['صفحات مخزنة','خطوط مخزنة','تفاسير مخزنة','تلاوات مخزنة'];
const phases={page:'الصفحات',fonts:'الخطوط',tafsir:'التفسير',audio:'التلاوة'};
export function MushafDownloads({page,shellReady}:{page:number;shellReady:boolean}){
 const [from,F]=useState(String(page)),[to,T]=useState(String(page)),[audio,A]=useState(false),[tafsir,V]=useState(false),[busy,B]=useState(false),[confirm,C]=useState(false),[counts,N]=useState<number[]>(),[progress,P]=useState<DownloadProgress>(),[notice,S]=useState(''),[failed,E]=useState(false);
 const active=useRef<AbortController>();const mounted=useRef(true);
 async function refresh(){try{const c=await storageSummary();if(mounted.current)N(c)}catch{if(mounted.current){E(true);S('التخزين المحلي غير متاح')}}}
 useEffect(()=>{mounted.current=true;void refresh();return()=>{mounted.current=false;active.current?.abort()}},[]);
 async function run(){const start=Number(from),end=Number(to);if(!pageNumber(start)||!pageNumber(end)||start>end){E(true);S('اختر نطاقاً صحيحاً من 1 إلى 604');return}
 const controller=new AbortController();active.current=controller;B(true);P(undefined);E(false);S('');
 try{await downloadMushafRange(start,end,{audio,tafsir},p=>{if(mounted.current)P(p)},controller.signal);if(mounted.current)S('اكتمل تنزيل النطاق المحدد.')}
 catch{if(mounted.current){E(!controller.signal.aborted);S(controller.signal.aborted?'أُلغي التنزيل. بقيت الملفات المكتملة محفوظة.':'تعذر إكمال التنزيل. تحقق من الاتصال والمساحة وأعد المحاولة. الملفات المكتملة محفوظة.')}}
 finally{if(active.current===controller)active.current=undefined;if(mounted.current){B(false);void refresh()}}
 }
 async function clear(){B(true);C(false);try{await clearMushafContent();clearAudioHint();P(undefined);E(false);S('حُذف المحتوى المخزن فقط.')}catch{E(true);S('تعذر حذف المحتوى')}finally{B(false);void refresh()}}
 return <section className="mushaf-downloads" aria-label="التنزيل دون إنترنت"><h2>التنزيل دون إنترنت</h2><p role="status">{shellReady?'واجهة القارئ جاهزة للعمل دون إنترنت.':'لم تتأكد جاهزية واجهة القارئ دون إنترنت بعد.'}</p><p>تُحفظ الملفات على هذا الجهاز. تحتاج التلاوات إلى مساحة إضافية واتصال يسمح بتنزيلها.</p>{counts&&<dl>{names.map((name,i)=><div key={name}><dt>{name}</dt><dd>{counts[i]}</dd></div>)}</dl>}<form onSubmit={e=>{e.preventDefault();void run()}}><label>من صفحة<input type="number" min={1} max={PAGE_COUNT} required value={from} onChange={e=>F(e.target.value)} disabled={busy}/></label><label>إلى صفحة<input type="number" min={1} max={PAGE_COUNT} required value={to} onChange={e=>T(e.target.value)} disabled={busy}/></label><label className="mushaf-download-check"><input type="checkbox" checked={tafsir} onChange={e=>V(e.target.checked)} disabled={busy}/>التفسير الميسر</label><label className="mushaf-download-check"><input type="checkbox" checked={audio} onChange={e=>A(e.target.checked)} disabled={busy}/>التلاوة — المنشاوي المعلم</label><button type="submit" disabled={busy}>تنزيل الصفحات والخطوط</button>{busy&&active.current&&<button type="button" onClick={()=>active.current?.abort()}>إلغاء التنزيل</button>}</form>{progress&&<div><progress value={progress.done} max={progress.total}/><p>{progress.done} / {progress.total} · صفحة {progress.page} · {phases[progress.phase]}</p></div>}{notice&&<p role={failed?'alert':'status'}>{notice}</p>}{!confirm?<button type="button" disabled={busy} onClick={()=>C(true)}>حذف المحتوى المخزن</button>:<div><p>حذف الصفحات والخطوط والتفاسير والتلاوات المخزنة؟ تبقى العلامات والإعدادات.</p><button type="button" onClick={()=>void clear()}>تأكيد الحذف</button><button type="button" onClick={()=>C(false)}>إلغاء الحذف</button></div>}</section>
}
