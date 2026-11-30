import {Button} from '../../rds/src/index';
import type {State} from '../../v3/src/model';
import {QuranPlan,CharityPage,HabitsPage,ProgramsPage,JournalPage} from './journey';
import {StatisticsPage} from './statistics-page';
type Props={state:State;date:string;change:(fn:(s:State)=>State)=>void;sub:string;onSection:(id:string)=>void;onDateSelect:(date:string)=>void};
export function JourneyPage({state,date,change,sub,onSection,onDateSelect}:Props){
return <><div className="v4-section-nav" role="group" aria-label="أقسام رحلتي">{[['programs','البرامج'],['habits','العادات'],['charity','الخير'],['plan','الختمة'],['journal','اليوميات'],['stats','الإحصائيات']].map(([id,label])=><Button key={id} variant={sub===id?'filled':'tonal'} aria-pressed={sub===id} onClick={()=>onSection(id)}>{label}</Button>)}</div>{sub==='programs'&&<ProgramsPage {...{state,date,change}}/>}{sub==='habits'&&<HabitsPage {...{state,date,change}}/>}{sub==='charity'&&<CharityPage {...{state,date,change}}/>}{sub==='plan'&&<QuranPlan {...{state,date,change}}/>}{sub==='journal'&&<JournalPage {...{state,date,change}}/>}{sub==='stats'&&<StatisticsPage state={state} date={date} onSelect={onDateSelect}/>}</>;
}
