import {loadConfig,openStores,createReminderService} from './service.mjs';
process.umask(0o077);
const command=process.argv[2]??'serve';
try{
 if(command==='keys'){
  // Generate on the server only. Never commit or paste the private key into VITE_*.
  const {default:webPush}=await import('web-push');
  console.log(JSON.stringify(webPush.generateVAPIDKeys()));
 }else if(command==='provision'){
  const config=loadConfig(process.env),stores=openStores(config);
  try{console.log(stores.registry.provision())}finally{stores.close()}
 }else if(command==='serve'){
  const config=loadConfig(process.env);
  const {default:webPush}=await import('web-push');
  const service=createReminderService({config,webPush});
  try{const address=await service.start();console.log('Reminder service listening on loopback port '+address.port)}catch(e){await service.stop();throw e}
  let stopping=false;
  const stop=async()=>{if(stopping)return;stopping=true;try{await service.stop()}catch{process.exitCode=1}};
  process.once('SIGTERM',()=>void stop());process.once('SIGINT',()=>void stop());
 }else throw Error('Unknown command');
}catch{
 console.error('Reminder service command failed. Check installation, private storage and configuration.');
 process.exitCode=1;
}
