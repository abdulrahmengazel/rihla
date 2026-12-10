import {SettingsTemplate} from './design/index';
import type {State} from './core/model';
import {DataPage} from './data';
import {ReminderSettings} from './reminder-settings';
import {PrivacySettings} from './privacy-settings';
import './settings.css';
type Props={onReminderChange:()=>void;state:State;change:(fn:(s:State)=>State)=>void};
export function SettingsPage({state,change,onReminderChange}:Props){
return <div className="rihla-settings"><SettingsTemplate groups={[{id:'theme',title:'المظهر',items:[{id:'dark',label:'الوضع الداكن',description:'تغيير مظهر التطبيق على هذا الجهاز',control:<input aria-label="الوضع الداكن" type="checkbox" checked={state.theme==='dark'} onChange={e=>change(s=>({...s,theme:e.target.checked?'dark':'light'}))}/>}]}]}/><div className="rihla-settings-panels"><ReminderSettings onChange={onReminderChange}/><DataPage state={state} change={change}/><PrivacySettings/></div></div>;
}
