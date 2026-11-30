import {Card,Stack,Typography,Progress,TextField,Button} from '../../rds/src/index';
import {shift,type State,type Day} from '../../v3/src/model';
import {tasks,targets} from './quran-plan';
import {QuranPage} from './services';
type Props={state:State;date:string;day:Day;onRead:(read:number)=>void};
export function QuranSection({state,date,day,onRead}:Props){
return <Stack>{tasks.map((task,i)=>shift(state.start,i)===date?<Card key={i}><Stack><Typography variant="title">ورد الختمة · اليوم {i+1}</Typography><Typography>{task}</Typography><Progress label="تقدم ورد الختمة" value={day.read} max={targets[i]}/><TextField label={i<3?'نسبة القراءة %':'الأجزاء المقروءة'} type="number" min={0} max={targets[i]} step={i<3?1:.05} value={day.read} onChange={e=>{const n=Math.max(0,Math.min(targets[i],Number(e.target.value)||0));onRead(n)}}/><Button variant="tonal" onClick={()=>{if(confirm('هل أتممت ورد القراءة لهذا اليوم؟'))onRead(targets[i])}}>تسجيل إتمام الورد</Button></Stack></Card>:null)}<QuranPage/></Stack>;
}
