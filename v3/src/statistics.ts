import {completion,dateKey,shift,type State} from "./model";
export function periodSummary(s:State,dates:readonly string[]){const recorded=dates.filter(d=>Object.prototype.hasOwnProperty.call(s.days,d));return {recorded:recorded.length,average:recorded.length?Math.round(100*recorded.reduce((a,d)=>a+completion(s,d),0)/recorded.length):null,prayers:recorded.reduce((a,d)=>a+s.habits.filter(h=>h.group==="prayer"&&(s.days[d].values[h.id]??0)>=h.target).length,0),charity:recorded.reduce((a,d)=>a+s.days[d].charity.length,0)}}
export function weekDates(end:string){return Array.from({length:7},(_,i)=>shift(end,i-6))}
export function monthSummary(s:State,month:string){const [y,m]=month.split("-").map(Number);const count=new Date(y,m,0).getDate();return periodSummary(s,Array.from({length:count},(_,i)=>dateKey(new Date(y,m-1,i+1))))}
export function previousMonth(month:string){const [y,m]=month.split("-").map(Number);return dateKey(new Date(y,m-2,1)).slice(0,7)}
