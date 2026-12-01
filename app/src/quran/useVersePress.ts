import {useEffect,useRef,type PointerEvent} from 'react';
export function useVersePress(onVerse?: (key:string)=>void){
 const pending=useRef<{id:number;x:number;y:number;timer:ReturnType<typeof setTimeout>}>();
 function cancel(){if(pending.current){clearTimeout(pending.current.timer);pending.current=undefined}}
 useEffect(()=>()=>cancel(),[]);
 function start(e:PointerEvent,key?:string){cancel();if(!key||!onVerse||!e.isPrimary||e.button!==0)return;const id=e.pointerId;pending.current={id,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{cancel();onVerse(key)},500)}}
 function move(e:PointerEvent){const p=pending.current;if(p&&p.id===e.pointerId&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>12)cancel()}
 return {start,move,cancel};
}
