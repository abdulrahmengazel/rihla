import {useState} from 'react';
import {Card,Stack,Typography,Progress,TextField,Button} from './design/index';
import {shift,type State,type Day} from './core/model';
import {tasks,targets} from './quran-plan';
import {publicReaderEnabled,publicReaderHref} from './quran/mushaf-public-config';
import {QuranPage} from './services';
type Props={state:State;date:string;day:Day;onRead:(read:number)=>void};
export function QuranSection({state,date,day,onRead}:Props){
const enabled=publicReaderEnabled();
const [showText,setShowText]=useState(false);
return <Stack>{tasks.map((task,i)=>shift(state.start,i)===date?<Card key={i}><Stack><Typography variant="title">ورد الختمة · اليوم {i+1}</Typography><Typography>{task}</Typography><Progress label="تقدم ورد الختمة" value={day.read} max={targets[i]}/><TextField label={i<3?'نسبة القراءة %':'الأجزاء المقروءة'} type="number" min={0} max={targets[i]} step={i<3?1:.05} value={day.read} onChange={e=>{const n=Math.max(0,Math.min(targets[i],Number(e.target.value)||0));onRead(n)}}/><Button variant="tonal" onClick={()=>{if(confirm('هل أتممت ورد القراءة لهذا اليوم؟'))onRead(targets[i])}}>تسجيل إتمام الورد</Button></Stack></Card>:null)}{enabled&&<Card><Stack><Typography variant="title">المصحف</Typography><Typography>صفحات مصحف المدينة بتوزيع الأسطر الأصلي والتجويد الملون وتلاوة المنشاوي المعلم.</Typography><Button onClick={()=>location.assign(publicReaderHref())}>فتح المصحف</Button><Button variant="outlined" aria-expanded={showText} onClick={()=>setShowText(v=>!v)}>{showText?'إخفاء القراءة النصية':'القراءة النصية والسور المحملة (اختياري)'}</Button></Stack></Card>}{(!enabled||showText)&&<QuranPage/>}</Stack>;
}
