import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Card, Stack, TextField, Progress, ThemeProvider, type Theme } from '../src/design/primitives';
import { Dialog, BottomSheet, Snackbar, Skeleton } from '../src/design/feedback';
import { ContentBoundary, type ContentStatus } from '../src/design/templates';
import { PrayerTimeline, HabitCard, JournalCard, type PrayerEntry } from '../src/design/domain';
import { StatCard, ProgressRing, WeeklyBarChart } from '../src/design/analytics';
import { ResponsiveGrid } from '../src/design/layouts';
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
    <h2>الإحصاءات</h2><ResponsiveGrid><StatCard label="قيمة مفقودة" value={null}/><Card><ProgressRing label="نسبة الإنجاز" value={40}/></Card><WeeklyBarChart title="النشاط التجريبي" data={[{label:'السبت',value:4},{label:'الأحد',value:null},{label:'الاثنين',value:0}]}/></ResponsiveGrid>
  </Stack></main></ThemeProvider></div>;
}
createRoot(document.getElementById('root')!).render(<Catalog />);
