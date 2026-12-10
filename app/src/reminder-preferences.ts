import {defaultDhikrDelay} from './reminder-schedule';
import {readStored,writeStored} from './storage';

export const reminderPreferenceKey='rihla-v4-reminder-preferences';
export const reminderDelays=[5,10,15,20,30] as const;
export type ReminderPreferences={prayer:boolean;dhikr:boolean;delayMinutes:number};
export const defaultReminderPreferences:ReminderPreferences={prayer:false,dhikr:false,delayMinutes:defaultDhikrDelay};
export function validReminderPreferences(value:unknown):value is ReminderPreferences{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const p=value as Record<string,unknown>;
 return Object.keys(p).length===3&&typeof p.prayer==='boolean'&&typeof p.dhikr==='boolean'&&reminderDelays.some(n=>n===p.delayMinutes);
}
export function readReminderPreferences(storage:Storage){return readStored(storage,reminderPreferenceKey,JSON.parse,validReminderPreferences,{...defaultReminderPreferences})}
export function saveReminderPreferences(storage:Storage,p:ReminderPreferences){writeStored(storage,reminderPreferenceKey,p,validReminderPreferences,JSON.stringify)}
export function notificationPermission():NotificationPermission|'unsupported'{
 return typeof Notification!=='undefined'&&typeof navigator!=='undefined'&&'serviceWorker' in navigator&&window.isSecureContext?Notification.permission:'unsupported';
}
