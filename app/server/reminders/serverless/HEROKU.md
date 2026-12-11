# رحلة — مرشح Heroku

حالة 2026-12-10: طلب العرض الطلابي قيد المراجعة. لا شراء، ولا إنشاء تطبيق أو إضافة قاعدة بيانات أو نشر حتى قبول العرض والتحقق من شروط الرصيد. مسار Netlify محفوظ؛ GitHub Pages ووسيط القرآن لا يتغيران.

## البناء

من جذر المستودع على engineering/w4-ux:

```sh
docker build -f app/server/reminders/Dockerfile.heroku -t rihla-reminders:preview app/server/reminders
docker run --rm -e PORT=8787 -p 127.0.0.1:8787:8787 rihla-reminders:preview
```

GET /healthz يعيد running/reminders=false/cron=false. واجهة الإشعارات تعيد 503. لا اتصال بقاعدة بيانات في هذا الوضع. لا تضمّن الصورة مفاتيح أو SQLite أو ملفات البيئة. تستعمل npm ci وNode 22 وتعمل كمستخدم غير root.

## عند اعتماد عرض الاستضافة

- استخدم تطبيق اختبار مستقل على Heroku مع PostgreSQL، وعملية web واحدة تستمع على PORT. راجع رصيد الطالب وسعر الـdyno والـadd-on وأي رسوم تتجاوز الرصيد قبل التفعيل. لا تشترِ موارد أو تفعّل شحناً تلقائياً ضمن هذه المرحلة.
- مرر DATABASE_URL من إضافة PostgreSQL، وأصل التطبيق التجريبي HTTPS وقائمة أصول مزودي Push، وVAPID عبر متغيرات سرية. يبقى RIHLA_PUSH_ENABLED=false وRIHLA_PUSH_CRON_ENABLED=false افتراضياً. يتطلب اتصال PostgreSQL TLS مع التحقق من الشهادة؛ اضبط RIHLA_PG_CA_PEM بشهادة CA الموثوقة عند الحاجة، ولا تعطل التحقق. Heroku: https://devcenter.heroku.com/articles/connecting-heroku-postgres
- الترحيل والإعداد الإداري داخل صورة المرشح: node serverless/admin.mjs migrate ثم node serverless/admin.mjs provision. نفّذ من جلسة إدارة مصرح بها مع البيئة الخاصة. إنشاء الرمز صالح 15 دقيقة. لا تعرضه أو تطبعه في CI العام.
- نشر الحاوية لاحقاً عبر Heroku Container Registry فقط بعد الموافقة؛ لا توجد خطوة نشر تلقائية في CI. ملف Dockerfile.heroku ليس في الجذر لتجنب تغيير طريقة نشر المشاريع الأخرى. راجع https://devcenter.heroku.com/articles/container-registry-and-runtime
- فعّل API بعد اختبار الاتصال والهجرة؛ فعّل الجدولة منفصلة عند تجربة هاتف حقيقي. العملية تفحص كل 15 ثانية، دفعة 8 أحداث، وتتوقف بأمان عند SIGTERM. إعادة تشغيل dyno قد تؤخر الإرسال؛ claims ذرية لكن التسليم غير مضمون. اختبار حقيقي للإذن، إلغاء الاشتراك والخصوصية وحالة الهاتف المقفل شرط للقبول. لا نقل لوسيط القرآن الآن.
- في واجهة الاختبار وحدها اضبط VITE_RIHLA_PUSH_ORIGIN على أصل HTTPS لخدمة Heroku. لا تغيّر GitHub Pages أو main قبل الموافقة.

## تحقق CI

اختبارات PostgreSQL 16 السابقة محفوظة؛ أضيفت 3 اختبارات لوضع الإيقاف الآمن، تهيئة PORT وTLS، وعزل دورات dispatch وإغلاق الاتصال. يبني CI الحاوية ويختبر healthz و503 دون أسرار أو خدمة مدفوعة. إثبات ذلك لا يعادل نشر Heroku أو اختبار تسليم Web Push الحقيقي.

## تحديث 2026-12-11 — Heroku الفعلي والواجهة الخاصة

بحسب نتائج أوامر المستخدم، تم إنشاء rihla-backend في eu، Essential-0 وBasic، وبناء/رفع الحاوية. ترفض Registry صيغة OCI index؛ استخدم Docker buildx مع provenance=false وsbom=false وoci-mediatypes=false. تم إنشاء الجداول الثلاثة، وحُلّ UNABLE_TO_GET_ISSUER_CERT_LOCALLY باستخدام CA إقليمية eu-west-1 في RIHLA_PG_CA_PEM دون تعطيل التحقق. healthz أعاد reminders=true وcron=false؛ اختبارات الأصل المصرح 200 والأصل الآخر 403 أكدها المستخدم. لا مفاتيح خاصة في المستودع.

اعتمد المستخدم دمج واجهة المعاينة في الـdyno نفسه. Dockerfile.preview متعدد المراحل مستقل عن Dockerfile.heroku. سياق البناء app/؛ القيم العامة فقط VITE_RIHLA_PUSH_ORIGIN=https://rihla-backend-168f398248a9.herokuapp.com وVITE_QF_API_BASE=https://rihla-quran-api.netlify.app. لا تعديل لوسيط القرآن أو main أو GitHub Pages. CI الجديد heroku-preview يبني ويفحص الواجهة، صفحة الدخول، رفض الأصول دون جلسة، SW والـmanifest. تم نشر المرشح الخاص لاحقاً بحسب تجربة المستخدم؛ راجع تحديث الحالة أدناه.

بعد نجاح CI، من جذر المستودع:

```sh
git switch engineering/w4-ux
git pull --ff-only
docker buildx build --platform linux/amd64 --provenance=false --sbom=false --output=type=image,push=true,oci-mediatypes=false -f app/Dockerfile.preview -t registry.heroku.com/rihla-backend/web app
```

اضبط الإعدادات في حساب Heroku الحالي بدون طباعة القيم السرية، قبل release (الصورة القديمة لا تعرف خيار preview):

```sh
read -rs -p 'Preview password (32+ random URL-safe characters): ' PREVIEW_PASSWORD; echo
heroku config:set RIHLA_PREVIEW_ENABLED=true RIHLA_PREVIEW_PASSWORD="$PREVIEW_PASSWORD" RIHLA_PUSH_APP_ORIGIN=https://rihla-backend-168f398248a9.herokuapp.com RIHLA_PUSH_CRON_ENABLED=false -a rihla-backend >/dev/null
unset PREVIEW_PASSWORD
heroku container:release web -a rihla-backend
```

الدخول عبر / أو /__preview/login. كلمة مرور عشوائية قوية مستقلة؛ لا إعادة استعمال مفاتيح VAPID. جلسة موقعة 7 أيام Secure/HttpOnly/SameSite=Strict، الحد 10 محاولات في الدقيقة على مستوى العملية. الخادم يمنع تنزيل الأصول واستخدام API من دون جلسة، ويحتفظ بخطوة الموافقة والرمز الأحادي وBearer للمستخدم. لا تُعتبر الجلسة تشفيراً للتخزين المحلي؛ يعمل PWA دون اتصال وقد تبقى أصول وبيانات على الجهاز بعد انتهاء الجلسة، أعد تسجيل الدخول من /__preview/login عند الحاجة. لا تثبت على أجهزة مشتركة. يجب التحقق فعلياً من الوصول لوسيط المصحف من أصل Heroku ومن تثبيت العامل وإرسال إشعار حقيقي على الهاتف. لا تفعل cron قبل اختبار التسجيل والمزامنة. لا تضف Dyno ثانياً ولا تعد إنشاء PostgreSQL.

## تحديث القبول الفعلي — 2026-12-11

المرجع الحالي: [سجل استئناف W4](../../../../docs/audit/w4-current-status.md). بعد إصلاح Forbidden نجحت دورة CI 48752715381 بكل وظائفها الست، واختبار النموذج وAPI في Chromium/WebKit. أفاد المستخدم بصحة استعلامات تسجيل الجهاز ومزامنة الجدول؛ لا توجد أعداد SQL محفوظة. تم تقديم أمر تفعيل Cron لكن لم يؤكد تشغيله بعد، والتسليم الفعلي ما زال مفتوحاً. تحقق من healthz والجدول قبل التفعيل/الاختبار؛ راجع قائمة القبول في السجل. عائق المصحف CORS مفتوح ولا يُعدّل وسيطه دون موافقة. لا إعادة بناء أو تغيير كلمة المرور أو الموارد من أجل اختبار Cron وحده.
