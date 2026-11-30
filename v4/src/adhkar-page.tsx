import {useState} from 'react';
import {AdhkarLibraryTemplate,DhikrCard,Stack,Typography,Card,Progress,Button,Icon} from '../../rds/src/index';
import {adhkar} from './adhkar';
import {categories,countKey,completedCount,habitProgress} from './adhkar-progress';
export function AdhkarPage({date,onProgress}:{date:string;onProgress?:(values:Record<string,number>)=>void}){
const [selected,S]=useState<string|null>(null),[error,E]=useState(''),[step,T]=useState(0);
const key='rihla-v4-dhikr-'+date;
const [counts,C]=useState<Record<string,number>>(()=>{try{return JSON.parse(localStorage.getItem(key)??localStorage.getItem('rihla-v3-dhikr-'+date)??'{}')??{}}catch{return {}}});
const category=categories.find(c=>c.id===selected);const index=category?.indices[Math.min(step,category.indices.length-1)];
const complete=(c:typeof categories[number])=>completedCount(c,counts);const total=categories.reduce((n,c)=>n+c.indices.length,0),done=categories.reduce((n,c)=>n+complete(c),0);
function change(i:string,n:number){const next={...counts,[i]:Math.max(0,n)};try{localStorage.setItem(key,JSON.stringify(next));C(next);E('');const values=habitProgress(next,i);if(Object.keys(values).length)onProgress?.(values)}catch{E('تعذر حفظ العداد')}}
return <Stack><Card variant="hero"><Stack><Typography variant="title">ورد الذكر</Typography><Typography>{done} / {total} أذكار مكتملة</Typography><Progress label="تقدم ورد الذكر" value={done} max={total}/></Stack></Card>{error&&<p role="alert">{error}</p>}<AdhkarLibraryTemplate categories={categories.map(c=>({id:c.id,title:c.title,completed:complete(c),total:c.indices.length,onOpen:()=>{T(0);S(c.id)}}))} onBack={()=>S(null)} detail={category?<Stack><Typography variant="headline">{category.title}</Typography>{index!==undefined&&<Card><Stack><Typography variant="label">الذكر {step+1} من {category.indices.length}</Typography><Progress label="التنقل بين الأذكار" value={step+1} max={category.indices.length}/><DhikrCard key={index} {...adhkar[index]} value={counts[countKey(category.id,index)]??0} onChange={n=>change(countKey(category.id,index),n)}/>{(counts[countKey(category.id,index)]??0)>=adhkar[index].target&&<Typography><Icon name="check"/> تم إكمال الذكر</Typography>}<div className="rds-row"><Button variant="outlined" disabled={step===0} onClick={()=>T(step-1)}>السابق</Button><Button onClick={()=>step+1<category.indices.length?T(step+1):S(null)}>{step+1<category.indices.length?'التالي':'العودة للأقسام'}</Button></div></Stack></Card>}<Button variant="tonal" onClick={()=>S(null)}>العودة إلى الأقسام</Button></Stack>:undefined}/></Stack>
}
