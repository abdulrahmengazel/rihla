export function registerOffline(){
 if(!import.meta.env.PROD||!window.isSecureContext||!('serviceWorker' in navigator))return;
 const start=async()=>{try{
  const serviceWorker=navigator.serviceWorker;
  let controller=serviceWorker.controller,registration:ServiceWorkerRegistration|undefined;
  let refreshing=false,changed=false,checking=false,lastCheck=0;
  const offer=()=>{
   if((!registration?.waiting&&!changed)||document.getElementById('v4-update'))return;
   const button=document.createElement('button');
   button.id='v4-update';button.type='button';button.textContent='يتوفر تحديث — اضغط للتحديث';button.dir='rtl';
   button.style.cssText='position:fixed;inset-inline:16px;top:12px;z-index:10000;padding:14px;border:0;border-radius:20px;background:#176b50;color:white;font:inherit;box-shadow:0 4px 16px #0003';
   button.onclick=()=>{
    if(registration?.waiting){refreshing=true;button.disabled=true;registration.waiting.postMessage({type:'RIHLA_ACTIVATE'});}
    else if(changed)window.location.reload();
    else button.remove();
   };
   document.body.append(button);
  };
  // Automatic activation changes the controller, not the open document.
  // Never reload an active form or Quran reading session without user action.
  serviceWorker.addEventListener('controllerchange',()=>{
   const next=serviceWorker.controller;
   if(!next||next===controller)return;
   if(refreshing){window.location.reload();return}
   if(controller)changed=true;
   controller=next;offer();
  });
  registration=await serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  const check=async()=>{
   if(checking||!navigator.onLine||document.visibilityState==='hidden'||Date.now()-lastCheck<30000)return;
   checking=true;lastCheck=Date.now();
   try{await registration?.update();offer()}catch{/* Keep the working offline version. */}finally{checking=false}
  };
  registration.addEventListener('updatefound',()=>{
   const worker=registration?.installing;
   worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&serviceWorker.controller)offer()});
  });
  offer();void check();
  window.addEventListener('online',()=>void check());
  window.addEventListener('focus',()=>void check());
  window.addEventListener('pageshow',()=>void check());
  document.addEventListener('visibilitychange',()=>void check());
  window.setInterval(()=>void check(),60000);
 }catch(e){console.warn('V4 offline registration failed',e)}};
 if(document.readyState==='complete')void start();else window.addEventListener('load',()=>void start(),{once:true});
}
