import {useEffect,useState} from 'react';
import {Button,Card,Stack,Typography} from './design/index';
import {notificationPermission,readReminderPreferences,saveReminderPreferences,reminderDelays,type ReminderPreferences} from './reminder-preferences';
import {BackgroundReminderSettings} from './background-reminder-settings';
import {readPrayerLocation} from './prayer-storage';

export function ReminderSettings({onChange}:{onChange:()=>void}){
 const [prefs,P]=useState(()=>readReminderPreferences(localStorage));
 const [permission,S]=useState(notificationPermission);
 const [message,M]=useState('');
 const [busy,B]=useState(false);
 useEffect(()=>{const sync=()=>S(notificationPermission());window.addEventListener('focus',sync);return()=>window.removeEventListener('focus',sync)},[]);
 function save(next:ReminderPreferences){try{saveReminderPreferences(localStorage,next);P(next);M('');onChange()}catch{M('تعذر حفظ إعدادات الإشعارات')}}
 async function request(){if(busy||permission!=='default')return;B(true);try{const result=await Notification.requestPermission();S(result);if(result==='granted')onChange();if(result!=='granted')M('لم يتم منح إذن الإشعارات. يمكنك تغييره من إعدادات المتصفح.')}catch{M('تعذر طلب إذن الإشعارات')}finally{B(false)}}
 return <Card><Stack>
  <Typography as="h2" variant="title">الإشعارات والتذكيرات</Typography>
  <Typography>اختيارية، وتعمل محلياً أثناء فتح التطبيق حالياً. يتطلب الإرسال عند إغلاق التطبيق اشتراكاً خلفياً منفصلاً.</Typography>
  <label className="rihla-reminder-toggle"><input type="checkbox" checked={prefs.prayer} onChange={e=>save({...prefs,prayer:e.target.checked})}/> إشعارات مواقيت الصلاة</label>
  <label className="rihla-reminder-toggle"><input type="checkbox" checked={prefs.dhikr} onChange={e=>save({...prefs,dhikr:e.target.checked})}/> إشعارات الأذكار</label>
  <label className="rihla-reminder-delay">التذكير بالأذكار بعد الأذان <select disabled={!prefs.dhikr} value={prefs.delayMinutes} onChange={e=>save({...prefs,delayMinutes:Number(e.target.value)})}>{reminderDelays.map(n=><option key={n} value={n}>{n} دقيقة</option>)}</select></label>
  <Typography variant="label">{permission==='granted'?'إذن المتصفح ممنوح':permission==='denied'?'الإشعارات محظورة في إعدادات المتصفح':permission==='unsupported'?'الإشعارات غير مدعومة على هذا الجهاز':'إذن الإشعارات غير ممنوح'}</Typography>
  {permission==='default'&&(prefs.prayer||prefs.dhikr)&&<Button disabled={busy} onClick={()=>void request()}>السماح بالإشعارات</Button>}
  {!readPrayerLocation(localStorage)&&<Typography variant="label">حدد موقع الصلاة في قسم العبادات لتحديد مواعيد التذكيرات.</Typography>}
  <BackgroundReminderSettings onChange={onChange}/>
  {message&&<p role="status">{message}</p>}
 </Stack></Card>
}
