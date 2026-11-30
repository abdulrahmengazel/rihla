import {key,parse,type State} from "./model";
export interface StateRepository {load():State;save(state:State):void}
export class LocalStateRepository implements StateRepository {
 constructor(private readonly storage:Storage){}
 load(){return parse(this.storage.getItem(key))}
 save(state:State){const raw=this.storage.getItem(key);if(raw&&!this.storage.getItem("rihla-v2-before-v3")){parse(raw);this.storage.setItem("rihla-v2-before-v3",raw)}this.storage.setItem(key,JSON.stringify(state))}
}
