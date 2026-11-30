import {useState} from 'react';
import {Button,Stack} from '../../rds/src/index';
type ShareDua={title:string;text:string;source?:string};
export function formatDua(d:ShareDua){return [d.title,d.text,d.source].filter(Boolean).join('\n\n')}
export function DuaShareActions({dua}:{dua:ShareDua}){
 const [message,M]=useState(''),[manual,F]=useState(false);
 const text=formatDua(dua);
 async function copy(){try{await navigator.clipboard.writeText(text);M('تم نسخ الدعاء');F(false)}catch{F(true);M('انسخ النص يدوياً من الحقل أدناه')}}
 async function share(){if(typeof navigator.share!=='function'){await copy();return}try{await navigator.share({text});M('');F(false)}catch(e){if(e instanceof Error&&e.name==='AbortError')return;F(true);M('تعذرت المشاركة؛ يمكنك نسخ النص يدوياً')}}
 return <Stack><div className="rds-row"><Button variant="text" onClick={()=>void copy()}>نسخ الدعاء</Button><Button variant="text" onClick={()=>void share()}>مشاركة الدعاء</Button></div><span role="status">{message}</span>{manual&&<textarea aria-label="نص الدعاء للنسخ" readOnly value={text} rows={5} onFocus={e=>e.target.select()}/>}</Stack>
}
