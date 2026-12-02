import {useEffect,useState,type ReactNode} from 'react';
import {eraseRihlaBrowserData} from './privacy-storage';
export const CONSENT_KEY='rihla-v4-religious-consent-v1';
export function hasReligiousConsent(){try{return localStorage.getItem(CONSENT_KEY)==='accepted'}catch{return false}}
export function PrivacyGate({children}:{children:ReactNode}){
 const [allowed,setAllowed]=useState(hasReligiousConsent),[checked,setChecked]=useState(false),[error,setError]=useState('');
 useEffect(()=>{const sync=()=>{setAllowed(hasReligiousConsent());setChecked(false)};const listener=(e:StorageEvent)=>{if(e.key===CONSENT_KEY||e.key===null)sync()};window.addEventListener('storage',listener);window.addEventListener('pageshow',sync);return()=>{window.removeEventListener('storage',listener);window.removeEventListener('pageshow',sync)}},[]);
 async function erase(){if(!window.confirm('حذف بيانات رحلة المحلية؟ لا يمكن التراجع عن الحذف.'))return;try{await eraseRihlaBrowserData();location.reload()}catch{setError('تعذر إكمال حذف البيانات؛ أعد المحاولة.')}}
 if(allowed)return <>{children}</>;
 return <main dir="rtl" style={{maxWidth:'36rem',margin:'3rem auto',padding:'1.5rem',lineHeight:1.8}}>
 <h1>رحلة — خصوصيتك</h1>
 <p>يحفظ التطبيق سجلات العبادات والأذكار والقراءة والأدعية والعلامات المرجعية على جهازك. قد تكشف هذه البيانات معلومات عن معتقداتك الدينية. تُستخدم فقط لتقديم وظائف المتابعة الشخصية، ولا توجد مزامنة حسابات سحابية لهذه السجلات.</p>
 <p>تستطيع سحب الموافقة من الإعدادات وإيقاف معالجة سجلاتك أو حذفها. عدم الموافقة يمنع فتح وظائف التطبيق ولا يحذف سجلاتك السابقة.</p>
 <p><a href="./privacy.html" target="_blank" rel="noopener noreferrer">سياسة الخصوصية</a> · <a href="./terms.html" target="_blank" rel="noopener noreferrer">شروط الاستخدام</a></p>
 <label><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/> أوافق صراحةً على معالجة بياناتي الدينية محلياً لتقديم وظائف رحلة.</label>
 <p><button type="button" disabled={!checked} onClick={()=>{try{localStorage.setItem(CONSENT_KEY,'accepted');setAllowed(true);setError('')}catch{setError('تعذر حفظ الموافقة. لم تُفتح سجلاتك.')}}}>متابعة إلى رحلة</button></p>
 <p><button type="button" onClick={()=>void erase()}>حذف بيانات رحلة المحلية دون موافقة جديدة</button></p>
 {error&&<p role="alert">{error}</p>}
 </main>;
}
