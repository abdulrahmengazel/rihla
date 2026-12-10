import {useEffect,useState,type ReactNode} from 'react';
import {Card,Stack,Button,Typography,ResponsiveGrid,TemplateSection,Progress} from './design/index';
import {shift,programActive,prayers as prayerNames,type State,type Day,type Habit} from './core/model';
import {categories,completedCount,readDhikrCounts} from './adhkar-progress';
import {readPrayerLocation} from './prayer-storage';
import {cachedLocationTimes} from './prayer-times';
import {nextPrayer,prayerKeys,prayerDate} from './prayer-clock';
import {currentDhikrWindow,type DhikrCategoryId} from './reminder-schedule';
import {activeQuranGoal,quranUnits} from './quran-plan';
import {useRemote} from './use-remote';
import './today.css';

export function TodayPage({state,date,day,renderHabit,onNavigate,onOpenDhikr}:{state:State;date:string;day:Day;renderHabit:(h:Habit)=>ReactNode;onNavigate:(page:string,sub?:string)=>void;onOpenDhikr:(id:DhikrCategoryId,date:string)=>void}){
 const [location]=useState(()=>readPrayerLocation(localStorage));
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(timer)},[]);
 const remote=useRemote(async()=>location?Promise.all([cachedLocationTimes(date,location),cachedLocationTimes(shift(date,1),location).catch(()=>null),cachedLocationTimes(shift(date,-1),location).catch(()=>null)]):null,[date,location]);
 const today=remote.data?.[0],tomorrow=remote.data?.[1],yesterday=remote.data?.[2];
 let next:ReturnType<typeof nextPrayer>=null;
 let window:ReturnType<typeof currentDhikrWindow>=null;
 try{
  if(today&&prayerDate(now,today.meta.timezone)===date){
   const zone=today.meta.timezone;
   next=nextPrayer(now,date,zone,today.timings,tomorrow?.meta.timezone===zone?tomorrow.timings:undefined);
   if(tomorrow?.meta.timezone===zone)window=currentDhikrWindow(now,date,zone,today.timings,tomorrow.timings,yesterday?.meta.timezone===zone?yesterday.timings:undefined);
  }
 }catch{}
 const counts=window?readDhikrCounts(localStorage,window.date):{};
 const suggestions=(window?.categories??[]).flatMap(id=>{const category=categories.find(c=>c.id===id);return category&&completedCount(category,counts)<category.indices.length?[{id,title:category.title}]:[]});
 const prayers=state.habits.filter(h=>h.group==='prayer');
 const done=prayers.filter(h=>(day.values[h.id]??0)>=h.target).length;
 const others=state.habits.filter(h=>h.group!=='prayer'&&h.group!=='dhikr'&&!['w5','w6','w7','w8'].includes(h.id));
 const activePrograms=state.programs.filter(p=>programActive(p,date));
 const goal=activeQuranGoal(state,date);
 const openPrayer=()=>onNavigate('worship','prayer');
 return <div className="rihla-focused-today"><Stack>
  <Card variant="hero"><Stack>
   <div className="rihla-next-prayer"><div>{next&&<Typography variant="label">الصلاة القادمة</Typography>}<Typography variant="headline" as="h2">{next?prayerNames[next.index]:'مواقيت الصلاة'}</Typography>{next&&<Typography>الموعد: <bdi>{next.time}</bdi></Typography>}</div>{next&&<div><bdi className="rihla-prayer-countdown">{next.countdown}</bdi><Typography variant="label">متبقي للأذان</Typography></div>}</div>
   {!next&&<Typography>{!location?'حدد موقعك لعرض المواقيت':remote.status==='loading'?'جارٍ تحميل المواقيت…':'المواقيت غير متاحة حالياً'}</Typography>}
   {today&&<div className="rihla-prayer-strip" role="list" aria-label="مواقيت الصلوات الخمس">{prayerKeys.map((key,i)=><div role="listitem" key={key} data-next={next?.index===i&&prayerDate(new Date(next.at),today.meta.timezone)===date}><span>{prayerNames[i]}</span><bdi>{today?.timings?.[key]?.slice(0,5)??'—'}</bdi></div>)}</div>}
   <Typography variant="label">الصلوات المسجلة: {done} / {prayers.length}</Typography><Progress label="الصلوات المسجلة" value={done} max={Math.max(1,prayers.length)}/>
   <Button variant="tonal" onClick={openPrayer}>مواقيت الصلاة والأذكار</Button>
  </Stack></Card>
  {suggestions.length>0&&<Card><Stack><Typography variant="title" as="h2">مقترح لك الآن</Typography>{suggestions.map(s=><Button key={s.id} variant="tonal" onClick={()=>onOpenDhikr(s.id,window!.date)}>{s.title}</Button>)}</Stack></Card>}
  {!window&&<Button variant="tonal" onClick={()=>onNavigate('worship','adhkar')}>فتح الأذكار</Button>}
  <Button onClick={()=>onNavigate('quran')}>فتح المصحف</Button>
  {goal&&<Card><Stack><Typography variant="title" as="h2">ورد القرآن</Typography><Typography>{goal.readings[date]??0} / {goal.target} {quranUnits[goal.unit]}</Typography><Progress label="تقدم ورد اليوم" value={goal.readings[date]??0} max={goal.target}/><Button variant="tonal" onClick={()=>onNavigate('journey','plan')}>تسجيل القراءة</Button></Stack></Card>}
  {activePrograms.length>0&&<Card><Stack><Typography variant="title" as="h2">برامجي النشطة</Typography>{activePrograms.map(p=>{const habits=state.habits.filter(h=>p.ids.includes(h.id));const done=habits.filter(h=>(day.values[h.id]??0)>=h.target).length;return <div key={p.id}><Typography>{p.name}</Typography><Typography variant="label">{done} / {habits.length} عادات</Typography>{habits.length>0&&<Progress label={p.name} value={done} max={habits.length}/>}</div>})}<Button variant="tonal" onClick={()=>onNavigate('journey','programs')}>عرض البرامج</Button></Stack></Card>}
  <details className="rihla-today-activities"><summary>أنشطتي وسجلاتي</summary><Stack>
   <div className="rds-row"><Button variant="tonal" onClick={()=>onNavigate('journey','plan')}>متابعة الختمة</Button><Button variant="tonal" onClick={()=>onNavigate('journey','programs')}>برامجي</Button><Button variant="tonal" onClick={()=>onNavigate('journey','journal')}>تدوين اليوم</Button><Button variant="tonal" onClick={()=>onNavigate('journey','stats')}>عرض التقدم</Button><Button variant="tonal" onClick={()=>onNavigate('worship','adhkar')}>متابعة الاستغفار</Button></div>
   {others.length>0&&<TemplateSection title="تسجيل العادات"><ResponsiveGrid>{others.map(renderHabit)}</ResponsiveGrid></TemplateSection>}
  </Stack></details>
 </Stack></div>
}
