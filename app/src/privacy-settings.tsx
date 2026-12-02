import {useState} from 'react';
import {CONSENT_KEY} from './privacy-gate';
import {Card,Stack,Button,Typography} from './design/index';
import {removeRihlaLocalData,removeRihlaMushafCaches} from './privacy-storage';

export function PrivacySettings(){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 function withdraw(){if(!window.confirm('سحب الموافقة وإيقاف الوصول إلى سجلات رحلة؟ ستبقى البيانات المحلية محفوظة حتى تحذفها أو توافق مجدداً.'))return;try{localStorage.removeItem(CONSENT_KEY);location.reload()}catch{setError('تعذر سحب الموافقة. أعد المحاولة.')}}
 async function erase(){
  if(busy||!window.confirm('حذف سجلات رحلة الحالية والقديمة والإعدادات والموقع والعلامات المرجعية وتنزيلات المصحف من هذا المتصفح؟ لا يمكن التراجع عن الحذف.'))return;
  setBusy(true);setError('');
  try{
   if('caches' in window)await removeRihlaMushafCaches(window.caches);
   removeRihlaLocalData(window.localStorage);
   removeRihlaLocalData(window.sessionStorage);
   window.location.reload();
  }catch{
   setError('تعذر إكمال حذف البيانات. قد تكون بعض البيانات حُذفت؛ أعد المحاولة.');
   setBusy(false);
  }
 }
 return <Card><Stack>
  <Typography variant="title">الخصوصية والبيانات</Typography>
  <Typography>تُحفظ سجلاتك على هذا المتصفح. تستخدم رحلة خدمات خارجية لجلب مواقيت الصلاة ومحتوى القرآن والتلاوة.</Typography>
  <Typography>يمكنك حذف بيانات رحلة من هذا الجهاز. لا يشمل الحذف ملفات النسخ الاحتياطية التي صدّرتها أو سجلات الخدمات الخارجية.</Typography>
  <p><a href="./privacy.html" target="_blank" rel="noopener noreferrer">سياسة الخصوصية (مسودة)</a> · <a href="./terms.html" target="_blank" rel="noopener noreferrer">شروط الاستخدام (مسودة)</a></p>
  <Typography>مصدر محتوى المصحف الرسمي وخطوطه: Quran Foundation.</Typography>
  <Button variant="outlined" disabled={busy} onClick={withdraw}>سحب الموافقة</Button>
  <Button variant="outlined" disabled={busy} onClick={()=>void erase()}>{busy?'جارٍ الحذف…':'حذف بيانات رحلة المحلية'}</Button>
  {error&&<p role="alert">{error}</p>}
 </Stack></Card>;
}
