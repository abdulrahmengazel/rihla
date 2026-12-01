import {useEffect,useRef,useState} from 'react';
import {cachedAudio,mayHaveAudio} from './mushaf-offline';
import {nextTrack,pageTracks,recitationUrl,trackFor,type RepeatMode,type Track} from './mushaf-audio-data';
type Status='idle'|'loading'|'playing'|'paused'|'error';
export function useMushafAudio(onPage:(page:number)=>void){
 const [track,T]=useState<Track>(),[status,S]=useState<Status>('idle'),[repeat,R]=useState<RepeatMode>('none'),[speed,F]=useState(1);
 const objectUrl=useRef<string>(),display=useRef<number>(),audio=useRef<HTMLAudioElement|null>(null),active=useRef<Track>(),mode=useRef<RepeatMode>('none'),rate=useRef(1),navigate=useRef(onPage),attempt=useRef(0);
 navigate.current=onPage;
 function dispose(){attempt.current++;const old=audio.current;audio.current=null;if(old){old.onended=null;old.onerror=null;old.onplaying=null;old.onpause=null;old.pause();old.removeAttribute('src');old.load()}if(objectUrl.current){URL.revokeObjectURL(objectUrl.current);objectUrl.current=undefined}}
 useEffect(()=>()=>dispose(),[]);
 function stop(){dispose();active.current=undefined;T(undefined);S('idle')}
 function playElement(player:HTMLAudioElement){const token=++attempt.current;S('loading');void player.play().catch(()=>{if(audio.current===player&&token===attempt.current)S('error')})}
 function start(track:Track,displayPage=track.page){
  dispose();const player=new Audio();audio.current=player;active.current=track;display.current=displayPage;T(track);S('loading');player.preload='auto';player.playbackRate=rate.current;
  player.onplaying=()=>{if(audio.current===player)S('playing')};
  player.onpause=()=>{if(audio.current===player&&!player.ended)S('paused')};
  player.onerror=()=>{if(audio.current===player)S('error')};
  player.onended=()=>{if(audio.current!==player)return;const next=nextTrack(track,mode.current);if(next)start(next,mode.current==='verse'?display.current:next.page);else stop()};
  navigate.current(displayPage);const begin=(blob?:Blob)=>{if(audio.current!==player)return;if(blob){objectUrl.current=URL.createObjectURL(blob);player.src=objectUrl.current}else player.src=recitationUrl(track.key);playElement(player)};
  if(mayHaveAudio())void cachedAudio(track.key).then(begin,()=>begin());else begin();
 }
 function playPage(page:number){const first=pageTracks(page)[0];if(first)start(first)}
 function playVerse(key:string,page?:number){const item=trackFor(key);if(item)start(item,page??item.page)}
 function pause(){const player=audio.current;if(player){attempt.current++;player.pause();S('paused')}}
 function resume(){const player=audio.current;if(player&&active.current)playElement(player)}
 function retry(){if(active.current)start(active.current,display.current)}
 function changeRepeat(value:RepeatMode){mode.current=value;R(value)}
 function changeSpeed(value:number){rate.current=value;F(value);if(audio.current)audio.current.playbackRate=value}
 return {track,status,repeat,speed,playPage,playVerse,pause,resume,retry,stop,changeRepeat,changeSpeed};
}
