import {herokuConfig} from './heroku-config.mjs';
import {createHerokuService} from './heroku-service.mjs';
let service;
try{
 service=createHerokuService({settings:herokuConfig(process.env)});
 await service.start();
 console.log('Reminder HTTP service started');
 let stopping=false;
 const stop=async()=>{if(stopping)return;stopping=true;try{await service.stop()}catch{process.exitCode=1}};
 process.once('SIGTERM',()=>void stop());
 process.once('SIGINT',()=>void stop());
}catch{
 console.error('Reminder service configuration or startup failed');
 await service?.stop().catch(()=>{});
 process.exitCode=1;
}
