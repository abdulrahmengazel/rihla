import {SettingsTemplate} from '../../rds/src/index';
import type {State} from '../../v3/src/model';
import {DataPage} from './data';
type Props={state:State;change:(fn:(s:State)=>State)=>void};
export function SettingsPage({state,change}:Props){
return <><DataPage state={state} change={change}/><SettingsTemplate groups={[{id:'theme',title:'المظهر',items:[{id:'dark',label:'الوضع الداكن',control:<input aria-label="الوضع الداكن" type="checkbox" checked={state.theme==='dark'} onChange={e=>change(s=>({...s,theme:e.target.checked?'dark':'light'}))}/>}]}]}/></>;
}
