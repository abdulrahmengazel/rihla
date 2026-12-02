export async function preparePreviewShell(){
 if(!('serviceWorker' in navigator)||import.meta.env.DEV)return false;
 const url=new URL('mushaf-preview-sw.js',document.baseURI);
 const scope=new URL('mushaf-preview.html',document.baseURI).href;
 const registration=await navigator.serviceWorker.register(url,{scope});
 if(registration.active&&navigator.serviceWorker.controller?.scriptURL===url.href)return true;
 return new Promise<boolean>(resolve=>{
  let timer:ReturnType<typeof setTimeout>;
  const done=(ready:boolean)=>{clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',check);resolve(ready)};
  const check=()=>{if(navigator.serviceWorker.controller?.scriptURL===url.href)done(true)};
  navigator.serviceWorker.addEventListener('controllerchange',check);timer=setTimeout(()=>done(false),20000);check();
 });
}
