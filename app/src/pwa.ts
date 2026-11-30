export function registerOffline(){
if(!import.meta.env.PROD||!window.isSecureContext||!('serviceWorker' in navigator))return;
const start=async()=>{try{
const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
let refreshing=false;
const offer=()=>{if(!registration.waiting||document.getElementById('v4-update'))return;
const button=document.createElement('button');button.id='v4-update';button.type='button';button.textContent='يتوفر تحديث — اضغط للتحديث';button.dir='rtl';button.style.cssText='position:fixed;inset-inline:16px;top:12px;z-index:10000;padding:14px;border:0;border-radius:20px;background:#176b50;color:white;font:inherit;box-shadow:0 4px 16px #0003';
button.onclick=()=>{if(registration.waiting){refreshing=true;button.disabled=true;registration.waiting.postMessage({type:'RIHLA_ACTIVATE'})}};document.body.append(button)};
navigator.serviceWorker.addEventListener('controllerchange',()=>{if(refreshing)window.location.reload()});
registration.addEventListener('updatefound',()=>{const worker=registration.installing;worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)offer()})});offer();if(navigator.onLine)registration.update().catch(()=>{});
}catch(e){console.warn('V4 offline registration failed',e)}};
if(document.readyState==='complete')void start();else window.addEventListener('load',()=>void start(),{once:true});
}
