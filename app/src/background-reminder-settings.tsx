import {useEffect,useState} from 'react';
import {Button,Stack,Typography,TextField} from './design/index';
import {pushOrigin,readPushDevice,enableBackgroundPush,disableBackgroundPush,syncBackgroundPush,backgroundPushSelfEnrollment} from './push-client';
import {notificationPermission} from './reminder-preferences';
import {pushStatusEvent} from './use-background-push';

export function BackgroundReminderSettings({onChange}:{onChange:()=>void}){
 const [selfEnrollment,SE]=useState(false),[checked,SC]=useState(false);
 const [device,D]=useState(readPushDevice),[code,C]=useState(''),[accepted,A]=useState(false),[busy,B]=useState(false),[message,M]=useState('');
 useEffect(()=>{
  const sync=(event:Event)=>{D(readPushDevice());if((event as CustomEvent).detail==='failed')M('تعذرت مزامنة المواعيد الخلفية؛ أعد المحاولة عند الاتصال.');else M('تم تحديث حالة الاشتراك')};
  window.addEventListener(pushStatusEvent,sync);window.addEventListener('storage',sync);
  return()=>{window.removeEventListener(pushStatusEvent,sync);window.removeEventListener('storage',sync)};
 },[]);
 useEffect(()=>{let alive=true;if(!pushOrigin||device)return;SC(false);backgroundPushSelfEnrollment().then(value=>{if(alive)SE(value)}).catch(()=>{if(alive)SE(false)}).finally(()=>{if(alive)SC(true)});return()=>{alive=false}},[device?.id]);
 if(!pushOrigin&&!device)return null;
 async function act(mode:'enable'|'sync'|'disable'){
  if(busy)return;
  B(true);M(mode==='enable'&&selfEnrollment?'جارٍ التحقق من وصول إشعار اختبار إلى جهازك…':'');
  try{
   if(mode==='enable'){await enableBackgroundPush(selfEnrollment?'':code.trim(),accepted);C('');A(false);M('تم تسجيل الجهاز ومزامنة جدول التذكيرات')}
   else if(mode==='sync'){await syncBackgroundPush();M('تم تحديث حالة الاشتراك')}
   else{await disableBackgroundPush();M('تم إلغاء الاشتراك')}
  }catch(error){M((error as {status?:number})?.status===429?'وصلت الخدمة إلى حد التسجيل المؤقت. حاول لاحقاً.':mode==='disable'?'تعذر تأكيد إلغاء الاشتراك بالخادم. أُوقفت بوابة العرض المحلية؛ أعد المحاولة عند الاتصال.':'لم تكتمل العملية. تحقق من الإذن والموقع والاتصال.')}
  finally{D(readPushDevice());B(false);onChange()}
 }
 return <Stack>
  <Typography variant="title" as="h3">الإشعارات الخلفية (تجريبية)</Typography>
  <Typography>تستخدم خدمة مستقلة لحفظ اشتراك الجهاز ومواعيد التذكير للأيام السبعة المقبلة. لا ترسل سجلات القراءة أو الذكر أو الموقع الخام. يلزم فتح التطبيق دورياً لتجديد الجدول، ولا نضمن وصول كل إشعار.</Typography>
  {device?<><Typography variant="label">{device.revoking?'إلغاء الاشتراك قيد التأكيد':device.expires<=Date.now()?'انتهت صلاحية الاشتراك':'الجهاز مسجل؛ قد يلزم تحديث الجدول'}</Typography>
   {!device.revoking&&device.origin===pushOrigin&&<Button disabled={busy} variant="tonal" onClick={()=>void act('sync')}>مزامنة التذكيرات الخلفية</Button>}
   <Button disabled={busy} variant="outlined" onClick={()=>void act('disable')}>إلغاء الاشتراك الخلفي</Button></>:<>
   <label className="rihla-reminder-toggle"><input type="checkbox" checked={accepted} disabled={busy} onChange={e=>A(e.target.checked)}/> أوافق على إرسال اشتراك جهازي ومواعيد التذكيرات إلى خدمة رحلة الخلفية.</label>
   {!checked?<Typography>جارٍ التحقق من إتاحة التسجيل…</Typography>:selfEnrollment?<Typography>سيصلك إشعار تحقق واحد عند التفعيل؛ لا تحتاج إلى رمز تسجيل أو حساب.</Typography>:<TextField label="رمز التسجيل التجريبي" value={code} autoComplete="off" type="password" onChange={e=>C(e.target.value)}/>}
   <Button disabled={busy||!checked||!accepted||(!selfEnrollment&&!code.trim())||notificationPermission()!=='granted'} onClick={()=>void act('enable')}>تفعيل الإشعارات الخلفية</Button>
  </>}
  {message&&<p role="status">{message}</p>}
 </Stack>
}
