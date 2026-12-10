import type {ReactNode} from 'react';
import {Card,Stack,Typography,ResponsiveGrid,TemplateSection} from './design/index';
import type {State,Day,Habit} from './core/model';
import {PrayerPage,AdhkarPage} from './services';
import {DuaPage} from './dua-page';
import {SectionNavigation,worshipSections,type WorshipSection} from './design/section-navigation';
import './worship.css';
export type {WorshipSection} from './design/section-navigation';
type Props={initialDhikr?:string;state:State;date:string;day:Day;worship:WorshipSection;onSection:(section:WorshipSection)=>void;value:(id:string,n:number)=>void;onProgress:(values:Record<string,number>)=>void;habit:(h:Habit)=>ReactNode};
export function WorshipPage({state,date,day,worship,onSection,value,onProgress,habit,initialDhikr}:Props){
return <div className="rihla-worship"><Stack><SectionNavigation items={worshipSections} active={worship} onSection={onSection} label="أقسام العبادات" className="rds-row rihla-worship-nav"/>{worship==='dua'?<Stack><Card><Stack><Typography variant="title">متابعة الدعاء اليومية</Typography><label className="rds-domain-check"><input type="checkbox" checked={!!day.values.dua} onChange={e=>value('dua',+e.target.checked)}/> دعوت الله في هذا اليوم</label></Stack></Card><DuaPage/></Stack>:worship==='prayer'?<><PrayerPage date={date} day={day} onToggle={value}/><TemplateSection title="الوتر وقيام الليل"><Card><div className="v4-prayer-list">{state.habits.filter(h=>['w7','w8'].includes(h.id)).map(h=><label key={h.id} className="v4-prayer-row"><span>{h.name}</span><input type="checkbox" checked={!!day.values[h.id]} onChange={e=>value(h.id,+e.target.checked)}/></label>)}</div></Card></TemplateSection></>:<><AdhkarPage key={date+':'+(initialDhikr??'')} date={date} initialCategory={initialDhikr} onProgress={onProgress}/>{state.habits.some(h=>h.group==='dhikr'&&!['ist','w5','w6'].includes(h.id))&&<TemplateSection title="متابعة الورد"><ResponsiveGrid>{state.habits.filter(h=>h.group==='dhikr'&&!['ist','w5','w6'].includes(h.id)).map(habit)}</ResponsiveGrid></TemplateSection>}</>}</Stack></div>;
}
