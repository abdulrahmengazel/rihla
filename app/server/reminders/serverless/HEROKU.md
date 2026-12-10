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
