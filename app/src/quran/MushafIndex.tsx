import {useState} from 'react';
import {searchIndex,isIndexEntryOnPage,type IndexKind,type IndexEntry} from './mushaf-index';
const tabs:{kind:IndexKind;label:string}[]=[{kind:'surah',label:'السور'},{kind:'juz',label:'الأجزاء'},{kind:'hizb',label:'الأحزاب'}];
export function MushafIndex({page,onSelect}:{page:number;onSelect:(entry:IndexEntry)=>void}){
 const [kind,K]=useState<IndexKind>('surah'),[query,Q]=useState('');
 const entries=searchIndex(kind,query);
 return <section className="mushaf-index" aria-label="فهرس المصحف"><h2>فهرس المصحف</h2><div className="mushaf-index-tabs" role="group" aria-label="نوع الفهرس">{tabs.map(t=><button key={t.kind} type="button" aria-pressed={kind===t.kind} onClick={()=>{K(t.kind);Q('')}}>{t.label}</button>)}</div><label>البحث في الفهرس<input type="search" value={query} onChange={e=>Q(e.target.value)} placeholder="الاسم أو الرقم"/></label><p role="status">{entries.length} نتيجة</p><ul className="mushaf-index-list">{entries.map(entry=><li key={entry.id}><button type="button" aria-current={isIndexEntryOnPage(entry,page)?'location':undefined} onClick={()=>onSelect(entry)}><span>{entry.id} · {entry.name}</span><small>صفحة {entry.page}</small></button></li>)}</ul></section>
}
