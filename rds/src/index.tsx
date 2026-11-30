import {useEffect,useId,useState,type ReactNode,type ButtonHTMLAttributes,type InputHTMLAttributes} from 'react';
import './tokens.css';
export type Theme='light'|'dark'|'system';
export function ThemeProvider({theme='system',children}:{theme?:Theme;children:ReactNode}){const [system,setSystem]=useState(()=>typeof matchMedia!=='undefined'&&matchMedia('(prefers-color-scheme: dark)').matches);useEffect(()=>{const m=matchMedia('(prefers-color-scheme: dark)');const update=()=>setSystem(m.matches);update();m.addEventListener('change',update);return()=>m.removeEventListener('change',update)},[]);return <div className="rds" dir="rtl" lang="ar" data-theme={theme==='system'?(system?'dark':'light'):theme}>{children}</div>}
export function Button({variant='filled',type='button',className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:'filled'|'tonal'|'outlined'|'text'}){return <button {...props} type={type} className={'rds-button '+className} data-variant={variant}/>}
export function Card({variant='filled',children}:{variant?:'filled'|'outlined'|'hero';children:ReactNode}){return <section className="rds-card" data-variant={variant}>{children}</section>}
export function Stack({children}:{children:ReactNode}){return <div className="rds-stack">{children}</div>}
export function TextField({label,error,...props}:InputHTMLAttributes<HTMLInputElement>&{label:string;error?:string}){const id=useId();return <label className="rds-field" htmlFor={id}>{label}<input {...props} id={id} aria-invalid={!!error} aria-describedby={error?id+'-error':undefined}/>{error&&<small id={id+'-error'}>{error}</small>}</label>}
export function Progress({value,max=100,label}:{value:number;max?:number;label:string}){const limit=Number.isFinite(max)&&max>0?max:100;return <progress className="rds-progress" aria-label={label} max={limit} value={Number.isFinite(value)?Math.max(0,Math.min(value,limit)):0}/>}
export function DhikrCounter({value,target,onChange,label}:{value:number;target:number;onChange:(value:number)=>void;label:string}){return <Card><div className="rds-counter"><h2>{label}</h2><button type="button" className="rds-counter-main" aria-label="زيادة العداد" onClick={()=>onChange(value+1)}>{value}</button><Progress label="تقدم الذكر" value={value} max={target}/><span>{value} / {target}</span><div className="rds-row"><Button variant="outlined" disabled={value<=0} onClick={()=>onChange(Math.max(0,value-1))}>−1</Button><Button variant="tonal" onClick={()=>onChange(0)}>تصفير</Button></div></div></Card>}
export * from './layouts';

export * from './feedback';

export * from './typography';

export * from './domain';

export * from './analytics';

export * from './templates';
