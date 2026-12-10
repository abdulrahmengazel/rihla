import {useEffect,useRef,useState} from 'react';
import {AdhkarLibraryTemplate,DhikrCard,Stack,Typography,Card,Progress,Button,Icon,TextField} from './design/index';
import {adhkar} from './adhkar';
import {categories,countKey,completedCount,habitProgress,readDhikrCounts,saveDhikrCounts} from './adhkar-progress';

type Category=typeof categories[number];
const normalize=(value:string)=>value.normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').trim().toLowerCase();
function resumeStep(category:Category,counts:Record<string,number>){
 const first=category.indices.findIndex(i=>(counts[countKey(category.id,i)]??0)<adhkar[i].target);
 return first<0?0:first;
}
export function AdhkarPage({date,onProgress,initialCategory}:{date:string;initialCategory?:string;onProgress?:(values:Record<string,number>)=>void}){
 const [counts,C]=useState<Record<string,number>>(()=>readDhikrCounts(localStorage,date));
 const [selected,S]=useState<string|null>(()=>categories.some(c=>c.id===initialCategory)?initialCategory!:null);
 const [step,T]=useState(()=>{const c=categories.find(c=>c.id===initialCategory);return c?resumeStep(c,counts):0});
 const [error,E]=useState(''),[query,Q]=useState(''),[unfinished,F]=useState(false);
 const focusCounter=useRef(false),libraryRef=useRef<HTMLDivElement>(null),headingRef=useRef<HTMLHeadingElement>(null),returned=useRef(false);
 const category=categories.find(c=>c.id===selected);
 const index=category?.indices[step];
 const complete=(c:Category)=>completedCount(c,counts);
 const total=categories.reduce((n,c)=>n+c.indices.length,0),done=categories.reduce((n,c)=>n+complete(c),0);
 const visible=categories.filter(c=>(!unfinished||complete(c)<c.indices.length)&&normalize(c.title).includes(normalize(query)));
 useEffect(()=>{
  if(selected){if(focusCounter.current){headingRef.current?.closest('.rihla-dhikr-detail')?.querySelector<HTMLButtonElement>('.rds-counter-main')?.focus();focusCounter.current=false}else headingRef.current?.focus();return}
  if(returned.current){libraryRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();returned.current=false}
 },[selected,step]);
 function back(){returned.current=true;S(null)}
 function open(c:Category){T(resumeStep(c,counts));S(c.id)}
 function advance(){if(category&&step+1<category.indices.length)T(step+1);else back()}
 function change(i:string,n:number,target:number){
  const next={...counts,[i]:Math.min(target,Math.max(0,n))};
  try{saveDhikrCounts(localStorage,date,next);C(next);E('');const values=habitProgress(next,i);if(Object.keys(values).length)onProgress?.(values)}catch{E('تعذر حفظ العداد')}
 }
 return <Stack>
  {!category&&<div ref={libraryRef} className="rihla-dhikr-library"><Stack>
   <Card><Stack><Typography variant="title">تقدم الأذكار اليومي</Typography><Typography>{done} / {total} أذكار مكتملة</Typography><Progress label="تقدم ورد الذكر" value={done} max={total}/></Stack></Card>
   <TextField type="search" label="البحث في أقسام الأذكار" value={query} onChange={e=>Q(e.target.value)}/>
   <div className="rds-row rihla-dhikr-filter" role="group" aria-label="تصفية أقسام الأذكار">
    <Button variant={!unfinished?'tonal':'outlined'} aria-pressed={!unfinished} onClick={()=>F(false)}>الكل</Button>
    <Button variant={unfinished?'tonal':'outlined'} aria-pressed={unfinished} onClick={()=>F(true)}>غير المكتملة</Button>
   </div>
  </Stack></div>}
  {error&&<p role="alert">{error}</p>}
  <AdhkarLibraryTemplate categories={visible.map(c=>({id:c.id,title:c.title,completed:complete(c),total:c.indices.length,compact:true,onOpen:()=>open(c)}))} onBack={back} backLabel="العودة إلى الأقسام" emptyTitle={query?'لا توجد نتائج مطابقة':'لا توجد أقسام غير مكتملة'} detail={category?<div className="rihla-dhikr-detail"><Stack>
   <h2 ref={headingRef} tabIndex={-1} className="rds-type" data-variant="headline">{category.title}</h2>
   <Typography variant="label">الذكر {step+1} من {category.indices.length}</Typography>
   <Progress label="التنقل بين الأذكار" value={step+1} max={category.indices.length}/>
   {index!==undefined&&<><DhikrCard key={index} {...adhkar[index]} value={Math.min(adhkar[index].target,counts[countKey(category.id,index)]??0)} onChange={n=>{const key=countKey(category.id,index),target=adhkar[index].target;if(n>target&&(counts[key]??0)>=target){focusCounter.current=step+1<category.indices.length;advance();return}change(key,n,target)}}/>
    {(counts[countKey(category.id,index)]??0)>=adhkar[index].target&&<Typography><Icon name="check"/> تم إكمال الذكر</Typography>}
    <div className="rds-row"><Button variant="outlined" disabled={step===0} onClick={()=>T(step-1)}>السابق</Button><Button onClick={advance}>{step+1<category.indices.length?'التالي':'العودة للأقسام'}</Button></div>
   </>}
  </Stack></div>:undefined}/>
 </Stack>
}
