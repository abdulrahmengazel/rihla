import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Card, Stack, TextField, Progress, ThemeProvider, type Theme } from '../src/design/primitives';
import { Dialog, BottomSheet, Snackbar, Skeleton } from '../src/design/feedback';
import { ContentBoundary, TemplateSection, SettingsTemplate, FeedTemplate, AdhkarLibraryTemplate, type ContentStatus } from '../src/design/templates';
import { PrayerTimeline, HabitCard, JournalCard, PrayerCard, LastThirdCard, QuranCard, DhikrCategory, DhikrCard, DuaCard, ProgramCard, ProgramTimeline, CharityCard, type PrayerEntry, type ProgramStep } from '../src/design/domain';
import { StatCard, ProgressRing, WeeklyBarChart, MonthlyTrendChart, ActivityHeatmap, ComparisonCard } from '../src/design/analytics';
import { ResponsiveGrid, AdaptiveNavigation, ListDetailLayout } from '../src/design/layouts';
import { Typography, Icon, IconButton } from '../src/design/typography';
import { SectionNavigation, worshipSections, journeySections, type WorshipSection, type JourneySection } from './section-navigation';
import './foundations.css';

const variants = ['filled', 'tonal', 'outlined', 'text'] as const;
const states: ContentStatus[] = ['ready', 'loading', 'empty', 'error', 'offline'];
const labels: Record<ContentStatus, string> = { ready: 'جاهز', loading: 'تحميل', empty: 'فارغ', error: 'خطأ', offline: 'دون اتصال' };
function Catalog() {
  const [theme, setTheme] = useState<Theme>('light');
  const [status, setStatus] = useState<ContentStatus>('ready');
  const [modal, setModal] = useState<'dialog' | 'sheet' | null>(null);
  const [notice, setNotice] = useState(false);
  const [count, setCount] = useState(0);
  const [value, setValue] = useState('');
  const [prayers, setPrayers] = useState<PrayerEntry[]>([{ id: 'fajr', name: 'الفجر', time: '06:00', done: false }]);
  const [dhikr, setDhikr] = useState(0);
  const [saved, setSaved] = useState(false);
  const [charity, setCharity] = useState(true);
  const [steps, setSteps] = useState<ProgramStep[]>([{id:'first',label:'الخطوة الأولى',done:false}]);
  const [selected, setSelected] = useState<string>();
  const [destination, setDestination] = useState('home');
  const [detail, setDetail] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [showFeed, setShowFeed] = useState(true);
  const [showCategory, setShowCategory] = useState(false);
  const [worshipSection, setWorshipSection] = useState<WorshipSection>('prayer');
  const [journeySection, setJourneySection] = useState<JourneySection>('programs');
  const data = [{label:'السبت',value:4},{label:'الأحد',value:null},{label:'الاثنين',value:0}];
  const notify = () => setNotice(true);
  return <div className="d1-preview"><ThemeProvider theme={theme}><main className="d1-content"><Stack>
    <h1>كتالوج مكونات رحلة</h1>
    <p>معاينة D2 معزولة — بيانات تجريبية، ألوان D1 مرشحة.</p>
    <div className="d1-actions" role="group" aria-label="المظهر">
      {(['light', 'dark', 'system'] as const).map(t => <Button key={t} aria-pressed={theme === t} onClick={() => setTheme(t)}>{t === 'light' ? 'فاتح' : t === 'dark' ? 'داكن' : 'النظام'}</Button>)}
    </div>
    <ResponsiveGrid>
      <Card><Stack><h2>العناصر الأساسية</h2><div className="d1-actions">{variants.map(v => <Button key={v} variant={v} onClick={() => setNotice(true)}>{v}</Button>)}<Button disabled>معطل</Button></div>
      <TextField label="عنوان" value={value} onChange={e => setValue(e.target.value)} error={value.trim() ? undefined : 'العنوان مطلوب'} />
      <Progress label="التقدم" value={count} max={10}/></Stack></Card>
      <Card><Stack><h2>التغذية الراجعة</h2><div className="d1-actions"><Button onClick={() => setModal('dialog')}>فتح الحوار</Button><Button onClick={() => setModal('sheet')}>فتح اللوحة</Button><Button onClick={() => setNotice(true)}>عرض رسالة</Button></div><Skeleton/>
      {notice && <Snackbar message="تم الإجراء" onDismiss={() => setNotice(false)} />}
      <Dialog open={modal === 'dialog'} title="حوار تجريبي" onClose={() => setModal(null)}>محتوى الحوار</Dialog>
      <BottomSheet open={modal === 'sheet'} title="لوحة تجريبية" onClose={() => setModal(null)}>محتوى اللوحة</BottomSheet></Stack></Card>
      <Card><Stack><h2>حالات المحتوى</h2><div className="d1-actions">{states.map(s => <Button key={s} variant="outlined" aria-pressed={status === s} onClick={() => setStatus(s)}>{labels[s]}</Button>)}</div><ContentBoundary status={status} onRetry={() => setStatus('ready')}><p>المحتوى جاهز</p></ContentBoundary></Stack></Card>
    </ResponsiveGrid>
    <h2>مكونات المجال</h2><ResponsiveGrid>
      <PrayerTimeline prayers={prayers} onToggle={(id, done) => setPrayers(items => items.map(p => p.id === id ? {...p, done} : p))}/>
      <HabitCard name="هدف تجريبي" value={count} target={10} onChange={setCount}/>
      <JournalCard date="2026-12-09" value={value} onChange={setValue} onSave={() => setNotice(true)}/>
    </ResponsiveGrid>
    <h2>مكونات العبادة والبرامج</h2>
    <ResponsiveGrid>
      <PrayerCard name="الفجر" time="06:00" countdown="00:15" location="موقع تجريبي" onOpen={notify}/>
      <LastThirdCard start="02:00" end="06:00" onOpen={notify}/>
      <QuranCard title="ورد القرآن" read={2} target={5} onOpen={notify}/>
      <DhikrCategory title="مجموعة تجريبية" completed={1} total={3} onOpen={notify}/>
      <DhikrCard text="سبحان الله" value={dhikr} target={33} onChange={setDhikr}/>
      <DuaCard title="دعاء تجريبي" text="رب اغفر لي" saved={saved} onBookmark={() => setSaved(v => !v)}/>
      <ProgramCard title="برنامج تجريبي" completed={steps.filter(s => s.done).length} total={steps.length} onOpen={notify}/>
      <ProgramTimeline steps={steps} onToggle={(id,done) => setSteps(items => items.map(s => s.id === id ? {...s,done} : s))}/>
      {charity && <CharityCard title="عمل خير تجريبي" detail="بيانات توضيحية" date="2026-12-09" onRemove={() => setCharity(false)}/>}
    </ResponsiveGrid>
    <h2>الإحصاءات</h2><ResponsiveGrid><StatCard label="قيمة مفقودة" value={null}/><Card><ProgressRing label="نسبة الإنجاز" value={40}/></Card><WeeklyBarChart title="النشاط التجريبي" data={data}/><MonthlyTrendChart title="الاتجاه التجريبي" data={data}/><ComparisonCard title="مقارنة الفترات" current={40} previous={null}/><ActivityHeatmap title="سجل النشاط" days={[{date:'2026-12-09',day:9,value:50},{date:'2026-12-10',day:10,value:null}]} selected={selected} onSelect={setSelected}/></ResponsiveGrid>
    <TemplateSection title="الخطوط والأيقونات">
      <Card><Stack>
        {(['display','headline','title','body','label'] as const).map(variant => <Typography key={variant} variant={variant}>نموذج الخط العربي — {variant}</Typography>)}
        <div className="d1-actions"><Icon name="back"/><Icon name="forward"/><IconButton icon="settings" label="إعدادات تجريبية" onClick={notify}/></div>
      </Stack></Card>
    </TemplateSection>
    <TemplateSection title="التخطيطات">
      <AdaptiveNavigation label="تنقل تجريبي" items={[{id:'home',label:'الرئيسية التجريبية',icon:<Icon name="home"/>},{id:'more',label:'المزيد التجريبي',icon:<Icon name="more"/>}]} active={destination} onNavigate={setDestination}/>
      <ListDetailLayout showDetail={detail} list={<Button onClick={() => setDetail(true)}>فتح التفاصيل التجريبية</Button>} detail={<Stack><p>تفاصيل تجريبية</p><Button onClick={() => setDetail(false)}>رجوع إلى القائمة</Button></Stack>}/>
    </TemplateSection>
    <TemplateSection title="التنقل الفرعي المشترك — D3.1">
      <Card><Stack><SectionNavigation items={worshipSections} active={worshipSection} onSection={setWorshipSection} label="أقسام العبادات"/>
        <p role="status" aria-label="قسم العبادة المحدد">{worshipSection}</p>
      </Stack></Card>
      <Card><Stack><SectionNavigation items={journeySections} active={journeySection} onSection={setJourneySection} label="أقسام رحلتي"/>
        <p role="status" aria-label="قسم الرحلة المحدد">{journeySection}</p>
      </Stack></Card>
    </TemplateSection>
    <TemplateSection title="القوالب">
      <SettingsTemplate groups={[{id:'demo',title:'خيارات تجريبية',items:[{id:'option',label:'خيار العرض',control:<input type="checkbox" aria-label="تفعيل خيار العرض" checked={enabled} onChange={e => setEnabled(e.target.checked)}/>}]}]}/>
      <FeedTemplate title="قائمة تجريبية" action={<Button onClick={() => setShowFeed(v => !v)}>تبديل عناصر القائمة</Button>} items={showFeed?[{id:'demo',content:<Card>عنصر تجريبي</Card>}]:[]} emptyTitle="القائمة التجريبية فارغة"/>
      <AdhkarLibraryTemplate categories={[{id:'demo',title:'فئة أذكار تجريبية',completed:0,total:1,onOpen:()=>setShowCategory(true)}]} detail={showCategory?<p>تفاصيل فئة الأذكار</p>:undefined} onBack={()=>setShowCategory(false)}/>
    </TemplateSection>
  </Stack></main></ThemeProvider></div>;
}
createRoot(document.getElementById('root')!).render(<Catalog />);
