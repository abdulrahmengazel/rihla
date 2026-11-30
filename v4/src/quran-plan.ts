import {shift,type State} from '../../v3/src/model';
export const tasks=['سورة ق','سورة يوسف','الفرقان 63–77','الأجزاء 1–5','الأجزاء 6–10','الأجزاء 11–14','الأجزاء 15–18','الأجزاء 19–22','الأجزاء 23–26','الأجزاء 27–30'];
export const targets=[100,100,100,5,5,4,4,4,4,4];
export function quranPeriod(state:State,dates:readonly string[]){
 const planned=targets.map((target,i)=>{const date=shift(state.start,i);const read=state.days[date]?.read??0;return {date,ratio:Math.max(0,Math.min(1,read/target))}}).filter(d=>dates.includes(d.date));
 return {planned:planned.length,completed:planned.filter(d=>d.ratio===1).length,readingDays:planned.filter(d=>d.ratio>0).length,average:planned.length?Math.round(100*planned.reduce((sum,d)=>sum+d.ratio,0)/planned.length):null,trend:dates.map(date=>({label:date.slice(8),value:planned.some(d=>d.date===date)?Math.round(100*planned.find(d=>d.date===date)!.ratio):null}))};
}
