import {shift,type State,type QuranGoal} from './core/model';
export const tasks=['سورة ق','سورة يوسف','الفرقان 63–77','الأجزاء 1–5','الأجزاء 6–10','الأجزاء 11–14','الأجزاء 15–18','الأجزاء 19–22','الأجزاء 23–26','الأجزاء 27–30'];
export const targets=[100,100,100,5,5,4,4,4,4,4];
export const quranUnits={pages:'صفحة',parts:'جزء',minutes:'دقيقة'} as const;
export function goalActive(goal:QuranGoal,date:string){return date>=goal.start&&(!goal.duration||date<shift(goal.start,goal.duration))&&(!goal.stoppedOn||date<goal.stoppedOn)}
export function activeQuranGoal(state:State,date:string){return [...(state.quranGoals??[])].reverse().find(g=>goalActive(g,date))}
export function legacyQuranRecords(state:State){return tasks.flatMap((task,i)=>{const date=shift(state.start,i),read=state.days[date]?.read??0;return read>0?[{task,date,read,target:targets[i],unit:i<3?'%':'جزء'}]:[]})}
export function quranPeriod(state:State,dates:readonly string[]){
 const legacy=legacyQuranRecords(state);
 const planned=dates.flatMap(date=>{
  const goal=[...(state.quranGoals??[])].reverse().find(g=>goalActive(g,date)||Object.prototype.hasOwnProperty.call(g.readings,date));
  const old=legacy.find(r=>r.date===date);
  const target=goal?.target??old?.target;
  const read=goal?(goal.readings[date]??0):(old?.read??0);
  return target?[{date,ratio:Math.max(0,Math.min(1,read/target))}]:[];
 });
 return {planned:planned.length,completed:planned.filter(d=>d.ratio===1).length,readingDays:planned.filter(d=>d.ratio>0).length,average:planned.length?Math.round(100*planned.reduce((sum,d)=>sum+d.ratio,0)/planned.length):null,trend:dates.map(date=>({label:date.slice(8),value:planned.some(d=>d.date===date)?Math.round(100*planned.find(d=>d.date===date)!.ratio):null}))};
}
