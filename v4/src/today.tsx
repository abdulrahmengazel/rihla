import type {ReactNode} from 'react';
import {Card,Stack,Button,Typography,ResponsiveGrid,TemplateSection,ProgressRing,Icon,Progress} from '../../rds/src/index';
import {completion,type State,type Day,type Habit} from '../../v3/src/model';
export function TodayPage({state,date,day,renderHabit,onNavigate}:{state:State;date:string;day:Day;renderHabit:(h:Habit)=>ReactNode;onNavigate:(page:string,sub?:string)=>void}){
const prayers=state.habits.filter(h=>h.group==='prayer'),others=state.habits.filter(h=>h.group!=='prayer');
const done=prayers.filter(h=>(day.values[h.id]??0)>=h.target).length;
return <Stack><Card variant="hero"><Stack><Typography variant="label">رحلة مع الله</Typography><Typography variant="headline">خطوة كل يوم</Typography><ProgressRing label="إنجاز العادات المسجلة" value={state.days[date]?completion(state,date)*100:null}/></Stack></Card>
<ResponsiveGrid><Card><Stack><Icon name="prayer" size={32}/><Typography variant="title">صلوات اليوم</Typography><Typography>{done} / {prayers.length}</Typography><Progress label="الصلوات المسجلة" value={done} max={Math.max(1,prayers.length)}/><Button variant="tonal" onClick={()=>onNavigate('worship')}>مواقيت الصلاة والأذكار</Button></Stack></Card><Card><Stack><Icon name="quran" size={32}/><Typography variant="title">ورد القرآن</Typography><Button onClick={()=>onNavigate('quran')}>فتح المصحف</Button><Button variant="tonal" onClick={()=>onNavigate('journey','plan')}>متابعة الختمة</Button></Stack></Card></ResponsiveGrid>
<TemplateSection title="الصلوات"><ResponsiveGrid>{prayers.map(renderHabit)}</ResponsiveGrid></TemplateSection>
<TemplateSection title="ورد اليوم"><ResponsiveGrid>{others.map(renderHabit)}</ResponsiveGrid></TemplateSection>
<TemplateSection title="رحلتي"><div className="rds-row"><Button variant="tonal" onClick={()=>onNavigate('journey','programs')}>برامجي</Button><Button variant="tonal" onClick={()=>onNavigate('journey','journal')}>تدوين اليوم</Button><Button variant="tonal" onClick={()=>onNavigate('journey','stats')}>عرض التقدم</Button></div></TemplateSection></Stack>}
