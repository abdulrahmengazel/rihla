import {useEffect,useState,type ReactNode} from 'react';
import {Card,Stack,Button,Typography,ResponsiveGrid,TemplateSection,ProgressRing,Icon,Progress,PrayerCard,DhikrCategory,PrayerChecklist} from './design/index';
import {completion,shift,dateKey,prayers as prayerNames,type State,type Day,type Habit} from './core/model';
import {tasks,targets} from './quran-plan';
import {summarizeDhikr} from './adhkar-progress';
import {readPrayerLocation} from './prayer-storage';
import {cachedLocationTimes} from './prayer-times';
import {nextPrayer} from './prayer-clock';
import {useRemote} from './use-remote';
import './today.css';
function NextPrayer({date,onOpen}:{date:string;onOpen:()=>void}){
 const [location]=useState(()=>readPrayerLocation(localStorage));
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(timer)},[]);
 const remote=useRemote(async()=>location&&date===dateKey()?Promise.all([cachedLocationTimes(date,location),cachedLocationTimes(shift(date,1),location).catch(()=>null)]):null,[date,location]);
 let next:ReturnType<typeof nextPrayer>=null;
 try{if(remote.data){const [a,b]=remote.data;next=nextPrayer(now,date,a.meta.timezone,a.timings,b?.timings)}}catch{}
 if(date!==dateKey(now))return null;
 if(next)return <PrayerCard name={prayerNames[next.index]} time={next.time} countdown={next.countdown} location={location&&'city' in location?location.city:'موقعك الحالي'} onOpen={onOpen}/>;
 return <Card><Stack><Typography variant="title">الصلاة القادمة</Typography><Typography>{!location?'حدد موقعك لعرض المواقيت':remote.status==='loading'?'جارٍ تحميل المواقيت…':'المواقيت غير متاحة حالياً'}</Typography><Button variant="tonal" onClick={onOpen}>إعدادات مواقيت الصلاة</Button></Stack></Card>;
}
export function TodayPage({state,date,day,renderHabit,onNavigate,onPrayerToggle}:{state:State;date:string;day:Day;renderHabit:(h:Habit)=>ReactNode;onNavigate:(page:string,sub?:string)=>void;onPrayerToggle:(id:string,n:number)=>void}){
 const prayers=state.habits.filter(h=>h.group==='prayer'),others=state.habits.filter(h=>h.group!=='prayer'&&h.group!=='dhikr'&&!['w5','w6','w7','w8'].includes(h.id));
 const done=prayers.filter(h=>(day.values[h.id]??0)>=h.target).length;
 const plan=tasks.findIndex((_,i)=>shift(state.start,i)===date);
 const dhikr=summarizeDhikr(localStorage,[date]);
 const ist=state.habits.find(h=>h.id==='ist');
 const active=state.programs.filter(p=>p.start<=date&&(p.duration===0||date<shift(p.start,p.duration)));
 const openPrayer=()=>onNavigate('worship','prayer'),openDhikr=()=>onNavigate('worship','adhkar');
 return <Stack><div className="today-summary"><ResponsiveGrid density="compact"><Card><Stack><Icon name="prayer" size={32}/><Typography variant="title">صلوات اليوم</Typography><Typography>{done} / {prayers.length}</Typography><Progress label="الصلوات المسجلة" value={done} max={Math.max(1,prayers.length)}/><PrayerChecklist compact prayers={prayerNames.map((name,i)=>({id:"w"+i,name,time:"—",done:!!day.values["w"+i]}))} onToggle={(id,checked)=>onPrayerToggle(id,+checked)}/><Button variant="tonal" onClick={openPrayer}>مواقيت الصلاة والأذكار</Button></Stack></Card>
 <Card><Stack><Icon name="quran" size={32}/><Typography variant="title">ورد القرآن</Typography>{plan>=0?<><Typography>{tasks[plan]}</Typography><Typography>{day.read} / {targets[plan]} {plan<3?'%':'جزء'}</Typography><Progress label="تقدم ورد اليوم" value={day.read} max={targets[plan]}/></>:<Typography>لا يوجد ورد مقرر لهذا التاريخ</Typography>}<Button onClick={()=>onNavigate('quran')}>فتح المصحف</Button><Button variant="tonal" onClick={()=>onNavigate('journey','plan')}>متابعة الختمة</Button></Stack></Card>
 <DhikrCategory title="أذكار اليوم" completed={dhikr.completed} total={dhikr.total} onOpen={openDhikr}/>
 {ist&&<Card><Stack><Typography variant="title">الاستغفار</Typography><Typography>{day.values.ist??dhikr.istighfar} / {ist.target}</Typography><Progress label="تقدم الاستغفار" value={day.values.ist??dhikr.istighfar} max={ist.target}/><Button variant="tonal" onClick={openDhikr}>متابعة الاستغفار</Button></Stack></Card>}</ResponsiveGrid></div>
 <div className="rihla-today-overview"><NextPrayer key={date} date={date} onOpen={openPrayer}/><div className="v4-compact-hero"><Card variant="hero"><Stack><Typography variant="label">رحلة</Typography><Typography variant="headline">خطوة كل يوم</Typography><ProgressRing label="إنجاز العادات المسجلة" value={state.days[date]?completion(state,date)*100:null}/></Stack></Card></div></div>
 <TemplateSection title="برامجي النشطة">{active.length?<ResponsiveGrid>{active.map(p=>{const habits=state.habits.filter(h=>p.ids.includes(h.id));const count=habits.filter(h=>(day.values[h.id]??0)>=h.target).length;return <Card key={p.id}><Stack><Typography variant="title">{p.name}</Typography><Typography>مهام اليوم: {count} / {habits.length}</Typography><Progress label={'تقدم اليوم في '+p.name} value={count} max={Math.max(1,habits.length)}/></Stack></Card>})}</ResponsiveGrid>:<Typography>لا توجد برامج نشطة لهذا التاريخ</Typography>}<Button variant="tonal" onClick={()=>onNavigate('journey','programs')}>برامجي</Button></TemplateSection>
 <TemplateSection title="ورد اليوم">{others.length?<ResponsiveGrid>{others.map(renderHabit)}</ResponsiveGrid>:<Typography>لا توجد عادات مقررة في ورد اليوم</Typography>}</TemplateSection>
 <TemplateSection title="رحلتي"><div className="rds-row"><Button variant="tonal" onClick={()=>onNavigate('journey','journal')}>تدوين اليوم</Button><Button variant="tonal" onClick={()=>onNavigate('journey','stats')}>عرض التقدم</Button></div></TemplateSection></Stack>
}
