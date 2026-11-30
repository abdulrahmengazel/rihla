import type {ReactNode,ButtonHTMLAttributes} from 'react';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/amiri-quran/400.css';
import 'material-symbols/rounded.css';
import './typography.css';
export type TypeVariant='display'|'headline'|'title'|'body'|'label';
export function Typography({variant='body',as:Tag='p',children}:{variant?:TypeVariant;as?:'h1'|'h2'|'h3'|'p'|'span'|'div';children:ReactNode}){return <Tag className="rds-type" data-variant={variant}>{children}</Tag>}
export function QuranText({children}:{children:string}){return <p className="rds-quran" lang="ar" dir="rtl">{children}</p>}
export const symbols={home:'home',quran:'menu_book',worship:'favorite',journey:'route',more:'menu',back:'arrow_back',forward:'arrow_forward',search:'search',settings:'settings',dark:'dark_mode',light:'light_mode',close:'close',add:'add',delete:'delete',check:'check',play:'play_arrow',pause:'pause',bookmark:'bookmark',calendar:'calendar_month',stats:'bar_chart',offline:'wifi_off',error:'error',prayer:'schedule',dhikr:'touch_app',journal:'edit_note'} as const;
export type IconName=keyof typeof symbols;
export function Icon({name,size=24,filled=false}:{name:IconName;size?:18|20|24|32|48;filled?:boolean}){return <span aria-hidden="true" className="rds-symbol" data-filled={filled} data-mirror={name==='back'||name==='forward'} style={{fontSize:size}}>{symbols[name]}</span>}
export function IconButton({icon,label,filled=false,...props}:Omit<ButtonHTMLAttributes<HTMLButtonElement>,'children'|'aria-label'>&{icon:IconName;label:string;filled?:boolean}){return <button {...props} type={props.type??'button'} className={'rds-icon-button '+(props.className??'')} aria-label={label}><Icon name={icon} filled={filled}/></button>}