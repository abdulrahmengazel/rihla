import {readConfig} from './runtime.mjs';
import {previewConfig} from './preview.mjs';

// Heroku supplies DATABASE_URL and PORT. Do not persist state on its dyno filesystem.
export function herokuConfig(env){
 const port=Number(env.PORT??8787);
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid port');
 const preview=previewConfig(env);
 const extra=preview?{preview}:{};
 const publicAppOrigin=env.RIHLA_PUSH_PUBLIC_ENABLED==='true'?'https://abdulrahmengazel.github.io':undefined;
 if(publicAppOrigin&&!preview)throw Error('Public access requires a protected preview configuration');
 if(env.RIHLA_PUSH_ENABLED!=='true')return {port,enabled:false,cron:false,...extra};
 const raw=env.DATABASE_URL||env.RIHLA_PUSH_DATABASE_URL;
 if(!raw)throw Error('Database required');
 const url=new URL(raw);
 if(!['postgres:','postgresql:'].includes(url.protocol))throw Error('Invalid database URL');
 // Never let a URL parameter silently disable verification or override our TLS policy.
 for(const key of ['ssl','sslmode','sslcert','sslkey','sslrootcert','uselibpqcompat'])url.searchParams.delete(key);
 const ca=env.RIHLA_PG_CA_PEM;
 const config=readConfig({...env,RIHLA_PUSH_DATABASE_URL:url.href});
 if(publicAppOrigin){config.publicAppOrigin=publicAppOrigin;extra.publicAppOrigin=publicAppOrigin;}
 if(env.RIHLA_PUSH_SELF_ENROLLMENT==='true'){
  if(!publicAppOrigin||env.RIHLA_PUSH_CRON_ENABLED!=='true')throw Error('Self enrollment requires public API and cron');
  config.selfEnrollment=true;
 }
 return {...extra,port,enabled:true,cron:env.RIHLA_PUSH_CRON_ENABLED==='true',config,poolOptions:{ssl:{rejectUnauthorized:true,minVersion:'TLSv1.2',...(ca?{ca}: {})}}};
}
