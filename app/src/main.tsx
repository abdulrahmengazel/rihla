const JourneyPage=lazy(()=>import('./journey-page').then(m=>({default:m.JourneyPage})));
import type {WorshipSection} from './worship-page';
const WorshipPage=lazy(()=>import('./worship-page').then(m=>({default:m.WorshipPage})));
import './reader.css';
import {PrivacyGate} from './privacy-gate';
import {registerOffline} from './pwa';
import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';import {useState,useEffect,lazy,Suspense} from 'react';import {ThemeProvider,AppShell,Icon,Card,Stack,Button,Typography,Progress} from './design/index';import {dateKey,type Habit} from './core/model';import {usePreviewState,loadPreview} from './state';
import {publicReaderHref} from './quran/mushaf-public-config';
const SettingsPage=lazy(()=>import('./settings-page').then(m=>({default:m.SettingsPage})));
import {TodayPage} from './today';
import {useBackgroundPush} from './use-background-push';
import {useReminders} from './use-reminders';
import {categories} from './adhkar-progress';
const nav=[{id:'today',label:'اليوم',icon:<Icon name="home"/>},{id:'quran',label:'القرآن',icon:<Icon name="quran"/>},{id:'worship',label:'العبادات',icon:<Icon name="worship"/>},{id:'journey',label:'رحلتي',icon:<Icon name="journey"/>},{id:'more',label:'المزيد',icon:<Icon name="more"/>}];
function App(){const {state,date,setDate,error,change,day,changeDay}=usePreviewState();const [page,P]=useState('today'),[sub,S]=useState('programs'),[worship,W]=useState<WorshipSection>('prayer'),[initialDhikr,setInitialDhikr]=useState<string>(),[reminderRevision,bumpReminders]=useState(0);useReminders(reminderRevision);useBackgroundPush(reminderRevision);useEffect(()=>{if(page!=='today')return;const sync=()=>setDate(dateKey());sync();const timer=setInterval(sync,1000);document.addEventListener('visibilitychange',sync);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',sync)}},[page,setDate]);useEffect(()=>{
 const params=new URLSearchParams(location.search),section=params.get('section');
 if(section==='quran'){history.replaceState(history.state,'','./');location.assign(publicReaderHref());return}
 if(section!=='prayer'&&section!=='adhkar')return;
 const category=params.get('category'),recordDate=params.get('date');
 W(section==='prayer'?'prayer':'adhkar');P('worship');
 if(section==='adhkar'&&categories.some(c=>c.id===category))setInitialDhikr(category!);
 if(section==='adhkar'&&recordDate&&/^\d{4}-\d{2}-\d{2}$/.test(recordDate)&&Number.isFinite(Date.parse(recordDate))&&new Date(recordDate).toISOString().slice(0,10)===recordDate)setDate(recordDate);
 history.replaceState(history.state,'','./');
},[]);const navigate=(p:string)=>{setInitialDhikr(undefined);if(p==='today')setDate(dateKey());if(p==='quran'){flushSync(()=>P('today'));location.assign(publicReaderHref())}else P(p)};const value=(id:string,n:number)=>changeDay(d=>({...d,values:{...d.values,[id]:Math.max(0,n)}}));const habit=(h:Habit)=><Card key={h.id}><Stack><Typography variant="title">{h.name}</Typography><Progress label={h.name} value={day.values[h.id]??0} max={h.target}/>{h.type==='check'?<label><input type="checkbox" checked={!!day.values[h.id]} onChange={e=>value(h.id,+e.target.checked)}/> تم التسجيل</label>:<><Typography>{day.values[h.id]??0} / {h.target}</Typography><Button onClick={()=>value(h.id,(day.values[h.id]??0)+1)}>+1</Button><Button variant="tonal" onClick={()=>value(h.id,(day.values[h.id]??0)+10)}>+10</Button></>}</Stack></Card>;return <ThemeProvider theme={state.theme==='dark'?'dark':'light'}><AppShell hideHeader title={nav.find(n=>n.id===page)?.label??'رحلة'} items={nav} active={page} onNavigate={navigate}><Stack>{(page==='worship'||page==='journey')&&<label className="v4-date">التاريخ <input type="date" value={date} onChange={e=>e.target.value&&setDate(e.target.value)}/></label>}{error&&<p role="alert">{error}</p>}<Suspense fallback={<p role="status">جارٍ تحميل القسم…</p>}>{page==='today'&&<TodayPage key={date} {...{state,date,day}} renderHabit={habit} onOpenDhikr={(id,recordDate)=>{W('adhkar');setInitialDhikr(id);setDate(recordDate);P('worship')}} onNavigate={(p,s)=>{if(p==='worship')W(s==='adhkar'?'adhkar':'prayer');else if(s)S(s);navigate(p)}}/>}{page==='worship'&&<WorshipPage {...{state,date,day,worship,value,habit}} initialDhikr={initialDhikr} onSection={section=>{setInitialDhikr(undefined);W(section)}} onProgress={values=>changeDay(d=>({...d,values:{...d.values,...values}}))}/>}{page==='journey'&&<JourneyPage {...{state,date,change,sub}} onSection={S} onDateSelect={d=>setDate(d)}/>}{page==='more'&&<SettingsPage state={state} change={change} onReminderChange={()=>bumpReminders(n=>n+1)}/>}</Suspense></Stack></AppShell></ThemeProvider>}
function ConsentedApp(){try{loadPreview(localStorage)}catch{return <p role="alert">تعذر قراءة البيانات؛ لم يتم تعديلها.</p>}return <App/>}
createRoot(document.getElementById('root')!).render(<PrivacyGate><ConsentedApp/></PrivacyGate>);
registerOffline();
