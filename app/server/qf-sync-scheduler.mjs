// Run only in a long-lived worker with durable storage.
export function startSyncScheduler({sync,intervalMs=3600000,retryMs=30000,maxRetryMs=900000,onResult=()=>{},onError=()=>{},schedule=setTimeout,cancel=clearTimeout}) {
 if(typeof sync!=='function'||![intervalMs,retryMs,maxRetryMs].every(n=>Number.isSafeInteger(n)&&n>0&&n<=2147483647)||maxRetryMs<retryMs)throw Error('Invalid scheduler configuration');
 let stopped=false,timer,failures=0,active;
 function notify(fn,value){try{fn(value)}catch{/* observers must not interrupt scheduling */}}
 function enqueue(delay){if(!stopped)timer=schedule(tick,delay)}
 function tick(){
  if(stopped)return;
  active=(async()=>{
   let delay=intervalMs;
   try{const result=await sync();failures=0;notify(onResult,result)}
   catch{failures=Math.min(failures+1,31);delay=Math.min(maxRetryMs,retryMs*2**(failures-1));notify(onError,{failures,retryInMs:delay})}
   finally{enqueue(delay)}
  })();
  return active;
 }
 enqueue(0);
 return {async stop(){stopped=true;if(timer!==undefined)cancel(timer);await active}};
}
