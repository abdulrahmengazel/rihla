import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {createPostgresStore} from './postgres-store.mjs';
const command=process.argv[2];
const connectionString=process.env.RIHLA_PUSH_DATABASE_URL||process.env.NETLIFY_DB_URL;
if(!connectionString)throw Error('Private database connection required');
const pool=new pg.Pool({connectionString,max:1});
try{
 if(command==='migrate')await pool.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
 else if(command==='provision'){
  const allowedOrigins=(process.env.RIHLA_PUSH_PROVIDER_ORIGINS??'').split(',').map(x=>x.trim()).filter(Boolean);
  console.log(await createPostgresStore(pool,{allowedOrigins}).provision());
 }else throw Error('Unknown operator command');
}finally{await pool.end()}
