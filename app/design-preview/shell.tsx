import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, Button, Card, type Theme } from '../src/design/primitives';
import { AppShell } from '../src/design/layouts';
import { Icon } from '../src/design/typography';
import { TodayDashboardTemplate, PrayerDashboardTemplate, ProgramDetailsTemplate, JournalTemplate, AnalyticsTemplate } from '../src/design/templates';
import { StatCard, WeeklyBarChart } from '../src/design/analytics';
import { type PrayerEntry, type ProgramStep } from '../src/design/domain';
import './foundations.css';

const items = [
  {id:'home',label:'اليوم',icon:<Icon name="home"/>},
  {id:'prayer',label:'الصلاة',icon:<Icon name="prayer"/>},
  {id:'program',label:'البرامج',icon:<Icon name="journey"/>},
  {id:'journal',label:'الملاحظات',icon:<Icon name="journal"/>},
  {id:'stats',label:'الإحصاءات',icon:<Icon name="stats"/>},
];
function ShellPreview() {
  const baseline = new URLSearchParams(location.search).get('design') === 'baseline';
  const [active,setActive] = useState('home');
  const [theme,setTheme] = useState<Theme>('light');
  const [prayers,setPrayers] = useState<PrayerEntry[]>([{id:'fajr',name:'الفجر',time:'06:00',done:false}]);
  const [steps,setSteps] = useState<ProgramStep[]>([{id:'step',label:'مهمة تجريبية',done:false}]);
  const [note,setNote] = useState('');
  const [saved,setSaved] = useState('');
  const next = {name:'الفجر',time:'06:00',onOpen:()=>setActive('prayer')};
  const title = items.find(item=>item.id===active)?.label ?? 'اليوم';
  return <div className={baseline ? "d3-baseline" : "d1-preview"}><ThemeProvider theme={theme}>
    <AppShell title={title} items={items} active={active} onNavigate={setActive} actions={<Button variant="tonal" onClick={()=>setTheme(t=>t==='light'?'dark':'light')}>تبديل المظهر</Button>}>
      {active==='home' && <TodayDashboardTemplate prayer={next} quran={{title:'ورد تجريبي',read:2,target:5,onOpen:()=>setActive('program')}} habits={<Card>بيانات تجريبية فقط</Card>}/>}
      {active==='prayer' && <PrayerDashboardTemplate next={next} timeline={{prayers,onToggle:(id,done)=>setPrayers(old=>old.map(p=>p.id===id?{...p,done}:p))}} night={{start:'02:00',end:'06:00'}}/>}
      {active==='program' && <ProgramDetailsTemplate program={{title:'برنامج تجريبي',completed:steps.filter(s=>s.done).length,total:steps.length,onOpen:()=>setActive('program')}} timeline={{steps,onToggle:(id,done)=>setSteps(old=>old.map(s=>s.id===id?{...s,done}:s))}}/>}
      {active==='journal' && <JournalTemplate editor={{date:'2026-12-09',value:note,onChange:setNote,onSave:()=>setSaved(note)}} history={saved?<Card>{saved}</Card>:undefined}/>}
      {active==='stats' && <AnalyticsTemplate summary={<StatCard label="الصلوات المكتملة" value={prayers.filter(p=>p.done).length}/>}><WeeklyBarChart title="نشاط تجريبي" data={[{label:'اليوم',value:1}]}/></AnalyticsTemplate>}
    </AppShell>
  </ThemeProvider></div>;
}
createRoot(document.getElementById('root')!).render(<ShellPreview />);
