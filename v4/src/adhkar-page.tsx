import {useState} from 'react';
import {AdhkarLibraryTemplate,DhikrCard,Stack,Typography,Card,Progress,Button,Icon} from '../../rds/src/index';
import {adhkar} from './adhkar';
const categories=[{id:'daily',title:'الأذكار اليومية',indices:[0,1,7,8]},{id:'prayer',title:'أذكار دبر الصلاة',indices:[2,3,4,5]},{id:'istighfar',title:'سيد الاستغفار',indices:[6]}];
export function AdhkarPage({date}:{date:string}){
const [selected,S]=useState<string|null>(null),[error,E]=useState(''),[step,T]=useState(0);
const key='rihla-v4-dhikr-'+date;
const [counts,C]=useState<Record<number,number>>(()=>{try{return JSON.parse(localStorage.getItem(key)??localStorage.getItem('rihla-v3-dhikr-'+date)??'{}')??{}}catch{return {}}});
const category=categories.find(c=>c.id===selected);const index=category?.indices[Math.min(step,category.indices.length-1)];
const complete=(indices:number[])=>indices.filter(i=>(counts[i]??0)>=adhkar[i].target).length;
function change(i:number,n:number){const next={...counts,[i]:Math.max(0,n)};try{localStorage.setItem(key,JSON.stringify(next));C(next);E('')}catch{E('تعذر حفظ العداد')}}
return <Stack><Card variant="hero"><Stack><Typography variant="title">ورد الذكر</Typography><Typography>{complete(adhkar.map((_,i)=>i))} / {adhkar.length} أذكار مكتملة</Typography><Progress label="تقدم ورد الذكر" value={complete(adhkar.map((_,i)=>i))} max={adhkar.length}/></Stack></Card>{error&&<p role="alert">{error}</p>}<AdhkarLibraryTemplate categories={categories.map(c=>({id:c.id,title:c.title,completed:complete(c.indices),total:c.indices.length,onOpen:()=>{T(0);S(c.id)}}))} onBack={()=>S(null)} detail={category?<Stack><Typography variant="headline">{category.title}</Typography>{category.id==='prayer'&&<Typography variant="label">هذه العدادات يومية حالياً وليست مستقلة لكل صلاة.</Typography>}{index!==undefined&&<Card><Stack><Typography variant="label">الذكر {step+1} من {category.indices.length}</Typography><Progress label="التنقل بين الأذكار" value={step+1} max={category.indices.length}/><DhikrCard key={index} {...adhkar[index]} value={counts[index]??0} onChange={n=>change(index,n)}/>{(counts[index]??0)>=adhkar[index].target&&<Typography><Icon name="check"/> تم إكمال الذكر</Typography>}<div className="rds-row"><Button variant="outlined" disabled={step===0} onClick={()=>T(step-1)}>السابق</Button><Button onClick={()=>step+1<category.indices.length?T(step+1):S(null)}>{step+1<category.indices.length?'التالي':'العودة للأقسام'}</Button></div></Stack></Card>}<Button variant="tonal" onClick={()=>S(null)}>العودة إلى الأقسام</Button></Stack>:undefined}/></Stack>
}
