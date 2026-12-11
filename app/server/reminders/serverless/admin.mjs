import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {createPostgresStore} from './postgres-store.mjs';
const command=process.argv[2];
const herokuUrl=process.env.DATABASE_URL;
let connectionString=herokuUrl||process.env.RIHLA_PUSH_DATABASE_URL||process.env.NETLIFY_DB_URL;
let ssl;
if(herokuUrl){
 const url=new URL(herokuUrl);
 for(const key of ['ssl','sslmode','sslcert','sslkey','sslrootcert','uselibpqcompat'])url.searchParams.delete(key);
 connectionString=url.href;
 ssl={rejectUnauthorized:true,minVersion:'TLSv1.2',...(process.env.RIHLA_PG_CA_PEM?{ca:process.env.RIHLA_PG_CA_PEM}:{})};
}
if(!connectionString)throw Error('Private database connection required');
const pool=new pg.Pool({connectionString,max:1,...(ssl?{ssl}:{})});
try{
 if(command==='migrate')await pool.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
 else if(command==='provision'){
  const allowedOrigins=(process.env.RIHLA_PUSH_PROVIDER_ORIGINS??'').split(',').map(x=>x.trim()).filter(Boolean);
  console.log(await createPostgresStore(pool,{allowedOrigins}).provision());
 }else throw Error('Unknown operator command');
}finally{await pool.end()}
