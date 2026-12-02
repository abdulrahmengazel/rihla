import {SettingsTemplate} from './design/index';
import type {State} from './core/model';
import {DataPage} from './data';
import {PrivacySettings} from './privacy-settings';
type Props={state:State;change:(fn:(s:State)=>State)=>void};
export function SettingsPage({state,change}:Props){
return <><DataPage state={state} change={change}/><PrivacySettings/><SettingsTemplate groups={[{id:'theme',title:'المظهر',items:[{id:'dark',label:'الوضع الداكن',control:<input aria-label="الوضع الداكن" type="checkbox" checked={state.theme==='dark'} onChange={e=>change(s=>({...s,theme:e.target.checked?'dark':'light'}))}/>}]}]}/></>;
}
