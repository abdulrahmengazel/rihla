# إتاحة الإشعارات من GitHub Pages — دفعة محدودة

2026-12-11. فرع engineering/public-push من main (4e32ecc). الإصدار السابق نُشر بنجاح في Actions 48800569696، ونسخة الرجوع release/backup-before-w4-2026-12-11. موافقة المستخدم على إتاحة الإشعارات العامة من Heroku. القبول الخاص: إشعار صلاة وصل والهاتف مقفل والتطبيق مغلق وفتح قسم الصلاة. بقية معايير W4 في w4-current-status.md لا تزال مفتوحة.

## نطاق الدفعة
- API يقبل أصل المعاينة الحالي وأصل https://abdulrahmengazel.github.io فقط عند RIHLA_PUSH_PUBLIC_ENABLED=true. الأصل لا يميز مسارات المشاريع الأخرى على github.io ولا يعد مصادقة؛ لا صلاحيات للطلبات بلا رمز تسجيل أحادي أو Bearer الجهاز. أصل المعاينة وكلمة المرور وVAPID وTLS لا تتغير.
- الوصول العام المقيد بمسارات /v1/reminders/ فقط، لا كشف ملفات المعاينة أو تجاوز جلسة الدخول لبقية المسارات. CORS دقيق، بلا cookies عبر الأصل العام. الحفاظ على حدود الطلبات وموافقة المستخدم والجدول المحدود 7 أيام.
- **دفعة دعوات وليست تسجيلًا ذاتيًا عامًا**: يظل رمز التسجيل الأحادي 15 دقيقة لازماً. لا فتح تسجيل غير محدود. لا تغيير مخطط PostgreSQL أو إضافة مورد مدفوع أو إعادة إصدار مفاتيح. تحديث الخصوصية يصف بيانات الاشتراك والجدولة، وهو مسودة تحتاج مراجعة المالك.
- بوابة Pages RIHLA_PUSH_PUBLIC_RELEASE=true فقط بعد جاهزية API. تفحص المفتاح العام وCORS وpreflight؛ الافتراضي معطل. لا تعرض مفاتيح خاصة.
- لاحقاً: تسجيل ذاتي يحتاج إثبات ملكية الاشتراك، حد أجهزة/تسجيلات وتكرار الطلبات ومراقبة الضغط وإساءة الاستخدام، واختبار سعة دفعة الإرسال 8 كل 15 ثانية ضمن مهلة 120 ثانية. لا تكفل الخطة الحالية سعة غير محدودة؛ لا زيادة موارد تلقائية.

## ترتيب التنفيذ
1. تأكد من نجاح CI لآخر التزام في فرع engineering/public-push (كل الوظائف الست)، ثم انشر مرشح Heroku من هذا الفرع على نفس التطبيق. الأوامر من جذر المستودع:

```sh
git fetch origin
git switch engineering/public-push
git pull --ff-only
docker buildx build --platform linux/amd64 --provenance=false --sbom=false --output=type=image,push=true,oci-mediatypes=false -f app/Dockerfile.preview -t registry.heroku.com/rihla-backend/web app
heroku config:set RIHLA_PUSH_PUBLIC_ENABLED=true -a rihla-backend
heroku container:release web -a rihla-backend
```

نفذ الخطوات بعد نجاح السابقة فقط. لا تغيير RIHLA_PUSH_APP_ORIGIN أو RIHLA_PREVIEW_ENABLED أو CA أو كلمة المرور أو المفاتيح.
2. تحقق من healthz (reminders=true,cron=true) وGET config وOPTIONS من أصل Pages، ورفض الأصل الأجنبي وحماية sw.js دون جلسة. لا تطبع مفاتيح خاصة أو رموز جهاز. اختبر المعاينة أيضاً.
```sh
base=https://rihla-backend-168f398248a9.herokuapp.com
curl -fsS "$base/healthz"
curl -sS -D - -o /dev/null -H 'Origin: https://abdulrahmengazel.github.io' "$base/v1/reminders/config"
curl -sS -D - -o /dev/null -X OPTIONS -H 'Origin: https://abdulrahmengazel.github.io' -H 'Access-Control-Request-Method: PUT' -H 'Access-Control-Request-Headers: authorization, content-type' "$base/v1/reminders/devices/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
curl -sS -o /dev/null -w '%{http_code}\n' "$base/sw.js"
```
المتوقع 200/204 مع Access-Control-Allow-Origin لأصل Pages، و401 للأصول الخاصة. 3. بعد نجاح الاختبارات الحية، اضبط متغير Actions غير السري RIHLA_PUSH_PUBLIC_RELEASE=true في GitHub Settings > Secrets and variables > Actions > Variables. دمج المرشح في main مع بوابات المصحف والنشر المعتمدة. لا نشر قبل تحقق الخادم. 
4. اختبر التسجيل في التطبيق العام مع رمز خاص يولد بأمر الإدارة السابق، الموافقة والمزامنة، الصلاة والأذكار والهاتف مقفل، الروابط وعدم التكرار والإلغاء. لا إعادة استخدام اشتراك المعاينة: الأصل مختلف. لا مشاركة الرموز أو لقطات SQL الحساسة.
5. مفتاح إيقاف الوصول العام RIHLA_PUSH_PUBLIC_ENABLED=false؛ لا يمحو الاشتراكات الموجودة ولا يوقف إرسال الأحداث المسجلة بالضرورة. لإيقاف جميع عمليات الإرسال مؤقتاً RIHLA_PUSH_CRON_ENABLED=false (يشمل المعاينة). قبل التراجع من الواجهة ألغِ اشتراكات المستخدمين أو تحقق من انتهائها، فإزالة إعداد البناء وحده لا تمحو بيانات الخادم. RIHLA_PUSH_PUBLIC_RELEASE=false وإعادة نشر Pages عند الحاجة، مع معالجة حالة المشتركين. لا حذف قاعدة البيانات.

## نتائج التنفيذ
- CI 48802139461: الوظائف الست ناجحة للالتزام 63e721e؛ 8/8 اختبارات serverless و14/14 cross-browser. الالتزام اللاحق 29531c0 توثيقي فقط.
- 2026-12-11: أكد المستخدم بعد نشر الحاوية أن healthz يعيد running/reminders=true/cron=true، وأن GET config من أصل Pages يعيد HTTP 200 مع Access-Control-Allow-Origin الصحيح وطرق GET/POST/PUT/DELETE/OPTIONS وترويسات Content-Type وAuthorization. لم نختبر الخادم مستقلاً. لم تُحفظ أسرار أو مفاتيح.
- المتبقي: OPTIONS الفعلي وحماية ملفات المعاينة، ضبط متغير Actions، الدمج والنشر واختبار جهاز فعلي من Pages. لا تعديل Netlify.
