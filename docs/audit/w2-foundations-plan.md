# W2 — الأسس الهندسية والتصميمية (نطاق مستقل)

4 ديسمبر 2026. بدأ النطاق المستقل استجابة لطلب المتابعة بعد اقتراح W2 المحدود. مرجع البدء 8e3eb992d150ca64eb2db94ef2d3fdac11cb66d3 على engineering/w1-stabilization؛ فرع W2 هو engineering/w2-foundations. تعتمد هذه الوثيقة على خطط A1/E2/D1/D2 المعتمدة، دون إغلاق P0 أو W1 أو تغيير main أو النشر. PR #22 السابق ما زال مسودة وقت البدء.

| الحزمة | التنفيذ | دليل القبول |
|---|---|---|
| A1.1 التخزين | فصل منافذ StorageReader/Writer وKeyValueStorage وStorageCatalog، نقل readStored/writeStored مع facade متوافق، توحيد تعويض restore | اختبارات الوحدة الجديدة والسلوك السابق للنسخ الاحتياطي. لا تغيير في المفاتيح أو schema. التعويض متزامن وليس معاملة ذرية أو قفلاً عبر tabs. |
| A1.2 الشبكة | عقود fetch/clock، timeout، validation/error، dedup وcache عند الحاجة؛ بدءاً من core/api.ts | الحفاظ على سياسات TTL الحالية، فحوص عقد مع stub، لا تغيير مسار القرآن الرسمي في هذا النطاق |
| E2 | ESLint وPrettier وVitest/coverage على دفعات، قياس baseline، تدرج نحو 80% | lockfile موثق، صفر أخطاء في النطاق المفروض، لا إسكات شامل للمخالفات أو تعديل شامل للتنسيق؛ الحفاظ على Node وPlaywright |
| D1 | جرد design/ الحالي، ألوان دلالية مرشحة من الخطة، تباين ومظاهر RTL ومقاسات لمس وحركة | معاينة معزولة واعتماد الهوية؛ لا تغيير خط أو CSS المصحف |
| D2 | كتالوج مكونات من النظام القائم وتوحيد الحالات المتكررة وفق DRY، تقييم Storybook | حالات تفاعلية واختبارات focus وRTL والوصول والاستجابة؛ لا ترحيل الشاشات قبل D3 |
 
## أول تنفيذ
- a74357e: shared/storage-contract.ts.
- 7cb663f: storage.ts يعيد تصدير العقد دون تغيير مفاتيح التطبيق.
- d9b2f61: backup.ts يستعمل التعويض المشترك ويحافظ على صيغة الخطأ والتراجع.
- d9d6e02: 7 اختبارات Node لعقد التخزين.
- e724eb9: W2 quality workflow: جميع وحدات Node وبناء TypeScript وPlaywright المحلية وnpm audit؛ فحوص المزودين الحية وعينة المصحف 16 حالة على المحركين والمقاسين.

لا تعد هذه المجموعة إغلاقاً لـA1/E2. نتائج CI تُسجل بعد اكتمالها، وتبقى المراجعة الخارجية لـW1 وP0 منفصلة. لا P1 ولا P2 ولا D3 ولا P3 ولا دمج أو نشر. إذا تعارضت تغييرات W1 اللاحقة مع W2، تراجع المقارنة قبل أي دمج.

## A1.1 — نتيجة التحقق
[47304930475](https://github.com/abdulrahmengazel/rihla/actions/runs/47304930475): 42/42 Node (7 جديدة)، 94 Playwright ناجحة و4 متخطاة، 3/3 مزودين، 16/16 عينة المصحف، البناء ناجح وnpm audit صفر ثغرات. لا تغيير بمفاتيح التخزين أو تنسيق النسخة.

## A1.2 — عميل الشبكة المشترك
- 91ac094: shared/json-client.ts؛ حقن fetch والساعة وسياسة TTL وفك الاستجابة، مهلة قابلة للضبط، دمج الطلبات المتزامنة، cache محدود، أخطاء HTTP/API مع الحفاظ على رسائل HTTP وAPI السابقة.
- 690bbed: core/api.ts واجهة توافق فوق العميل؛ سياسة المزود خارج shared (Al Quran Cloud: 30 دقيقة؛ AlAdhan: 5 دقائق؛ غيرهما: صفر؛ حد 24، FIFO، مهلة 15 ثانية). لا تغيير لعناوين الطلبات أو إعادة المحاولة أو التخزين الدائم أو قواعد الصلاة والقرآن. تبقى Promise<any> في واجهة التوافق فقط إلى ترحيل عقود الوحدات A2/A3؛ لا any داخل العميل المشترك.
- 98d24f3: 9 اختبارات جديدة لعقد الشبكة وسياسات المزود، التزامن، انتهاء TTL، الإخلاء، الأخطاء وإعادة الطلب، المهلة، منع التخزين عند فشل الاستجابة.
- 449dd6c: تجنب إعادة CI للتوثيق فقط.

لا إلغاء للطلبات المشتركة قيد التنفيذ عند إخلاء cache، وهو سلوك سابق محفوظ. لا تعديل على مسار المصحف الرسمي أو SW أو مخازن البيانات الدائمة. [تشغيل التحقق 47307816149](https://github.com/abdulrahmengazel/rihla/actions/runs/47307816149)؛ اكتمل بنجاح: 51/51 Node، 94 محلي ناجح و4 متخطاة، 3/3 مزودين و16/16 عرض المصحف؛ البناء ناجح وaudit صفر ثغرات.

## E2 — مرشح أدوات الجودة
أضيفت إعدادات ESLint (TypeScript recommended للنطاق src/shared وunit فقط)، Prettier، Vitest وV8 coverage مع أربعة اختبارات TypeScript مباشرة في unit/shared.test.ts. تقارير التغطية تشمل جميع src لا الملفات المفحوصة فقط؛ baseline أولي لمجموعة Vitest وحدها، ولا يشمل تنفيذ Node/Playwright. لا حد 80% مفروض قبل قياس baseline وخطة التدرج.
اختيار مرشح Vitest 5.1.1 وcoverage-v8 المطابق، ESLint 9.39.4، typescript-eslint 8.72.1، Prettier 3.9.10. مرجع توافق Vitest 5 مع Vite >=6.4 وNode >=22.12: https://vitest.dev/guide/migration/. لا ترقية Vite أو TypeScript ضمن هذه الحزمة. 
المرجع b507577: workflow معزول لتوليد lockfile حقيقي وتنسيق النطاق الجديد فقط وفحص lint وNode وVitest/coverage والبناء وnpm audit قبل اعتماد التغييرات. لم تُعدّل package.json أو package-lock.json في المستودع بعد؛ النسخ المرشحة تنتج داخل CI. لا تنسخ lockfile قبل تحقق نجاح الاختبارات وسلامة الاعتماديات ومطابقة تغييرات التنسيق.

## E2.1 — تحقق ESLint المستقل
- 4202317: فصل تثبيت ESLint عن Prettier/Vitest بعد خطأ npm edgesOut عند الحل الجماعي. [47310853519](https://github.com/abdulrahmengazel/rihla/actions/runs/47310853519): التثبيت وlint و51/51 Node والبناء نجحت؛ لكن audit كشف 7 ثغرات متوسطة مرتبطة بـ minimatch عبر typescript-eslint 8.72.1. لم يعتمد manifest أو lockfile الناتج.
- [47310853464](https://github.com/abdulrahmengazel/rihla/actions/runs/47310853464): 51/51 Node، 94 محلي ناجح و4 متخطاة، 3/3 مزودين، 16/16 انحدار المصحف، صفر ثغرات للتبعيات الأصلية.
- bb42461: اختبار typescript-eslint 8.74.0 وفق الإصلاح الذي اقترحه audit، ورفع صرامة الفحص إلى --audit-level=low. [47311985318](https://github.com/abdulrahmengazel/rihla/actions/runs/47311985318) للتحقق من المرشح، و[47311985381](https://github.com/abdulrahmengazel/rihla/actions/runs/47311985381) للانحدار. لم يعتمد lockfile بعد؛ لا إغلاق E2.1 ولا بدء E2.2 قبل تحقق المرشح واعتماد manifest/lockfile وإعادة التحقق.

- [47311985318](https://github.com/abdulrahmengazel/rihla/actions/runs/47311985318): ESLint 9.39.4 وtypescript-eslint 8.74.0، lint و51/51 Node والبناء وaudit صفر ثغرات. [47311985381](https://github.com/abdulrahmengazel/rihla/actions/runs/47311985381): الانحدار ناجح. اعتماد manifest وlockfile المستخرجين من سجل CI، وإضافة lint إلى CI الدائم وتشديد audit. إغلاق E2.1 مشروط بنجاح CI على الملفات المعتمدة. يبدأ اختبار Prettier المعزول بالتوازي دون اعتماد ملفاته قبل التحقق.

## E2.2 — Prettier
- [47320829794](https://github.com/abdulrahmengazel/rihla/actions/runs/47320829794): CI الدائم بعد اعتماد ESLint ناجح؛ E2.1 مكتملة في نطاق src/shared وunit.
- [47320829791](https://github.com/abdulrahmengazel/rihla/actions/runs/47320829791): Prettier 3.9.10؛ format:check وlint و51/51 Node والبناء وaudit صفر ثغرات. اعتماد الملفات السبعة الناتجة عن CI دون تنسيق شامل؛ إضافة format:check إلى CI الدائم. إغلاق E2.2 مشروط بنجاح CI بعد الاعتماد.
## E2.3/E2.4 — مرشح Vitest والتغطية
اختبار Vitest 5.1.1 و@vitest/coverage-v8 5.1.1 في checkout معزول بعد تثبيت ESLint وPrettier. npm ci ثم lint/format واختبارات Node وVitest والتغطية والبناء وaudit. لا ترقية Vite أو TypeScript، ولا تغيير ملفات المصحف، ولا فرض حد 80% قبل قياس baseline. لا اعتماد lockfile حتى نجاح الاختبارات.

- [47514511017](https://github.com/abdulrahmengazel/rihla/actions/runs/47514511017): CI الدائم بعد اعتماد Prettier ناجح؛ E2.2 مكتملة في النطاق المحدد.
- [47514510980](https://github.com/abdulrahmengazel/rihla/actions/runs/47514510980): فشل مرشح Vitest أثناء توليد lockfile بخطأ npm 10 Arborist (edgesOut). لم تُنفذ اختبارات Vitest أو التغطية. تجربة حل التبعيات بواسطة إصدار npm 11 محدد في سجل CI، مع تسجيل peerDependencies وengines والتحقق من lockfile بواسطة npm ci الأصلي. لا تغيير في Node أو Vite أو TypeScript أو التبعيات المعتمدة في هذه الخطوة.

## E2.3/E2.4 — نتيجة التحقق واعتماد الأدوات
- [47517466556](https://github.com/abdulrahmengazel/rihla/actions/runs/47517466556): npm 11.21.3 حل التبعيات، وnpm ci الأصلي نجح؛ Vitest 5.1.1 وأربعة اختبارات مباشرة، 51/51 Node، lint وformat والبناء وaudit صفر ثغرات. [47517466567](https://github.com/abdulrahmengazel/rihla/actions/runs/47517466567): اختبارات الانحدار ناجحة للتبعيات السابقة. اعتماد manifest وlockfile الناتجين وإضافة test:coverage إلى CI الدائم، وحفظ تقرير التغطية لمدة 14 يوماً. الإغلاق النهائي بعد نجاح CI على التبعيات المعتمدة.

| نطاق Vitest | Lines | Statements | Branches | Functions |
|---|---:|---:|---:|---:|
| جميع src | 5.06% | 1.89% | 1.25% | 0.86% |
| shared/storage-contract.ts | 90% | 84% | 75% | 100% |
| shared/json-client.ts | 79.41% | 78.04% | 70.37% | 71.42% |

هذه تغطية Vitest وحده وليست تغطية Node أو Playwright. هدف 80% طويل المدى؛ الأولوية لاختبارات فشل التخزين والمهلة والإخلاء والـ cache ثم عقود core والخدمات والمنطق الدلالي. لا استثناء ملفات غير مغطاة لتحسين النسبة.

## E2.5 — بوابات الجودة
إضافة حدود عدم التراجع عند خط الأساس المقاس لجميع src (lines 5.06, statements 1.89, branches 1.25, functions 0.86) إلى Vitest؛ ترفع بعد توسيع الاختبارات. تبقى lint وformat محدودة النطاق، ويستمر Node وTypeScript/build وPlaywright المحلي والحي وفحص audit منخفض الخطورة. هذه بوابة CI للفرع وليست إعداد حماية main أو شرط دمج على مستوى المستودع. لا حذف أو نشر أو دمج. E2.5 وE2.6 بانتظار إثبات CI بعد الاعتماد.

- [47517825256](https://github.com/abdulrahmengazel/rihla/actions/runs/47517825256): CI بعد اعتماد Vitest/coverage ناجح؛ 51/51 Node، 94 محلي ناجح و4 متخطاة، 3/3 مزودين، 16/16 عينة المصحف، lint/format/coverage/build/audit ناجحة. E2 مكتملة ضمن النطاق المحدد، مع هدف التغطية 80% مستمراً وليس محققاً.

## D1 — أسس التصميم
جرد النظام الحالي ومعاينة مرشحة معزولة تعيد استخدام المكونات القائمة؛ ألوان دلالية فاتحة/داكنة، مسافات وحواف وظلال وحركة RTL. [تفاصيل D1](w2-d1-foundations.md). اختبار مستقل دون نشر أو تعديل ملفات التطبيق والمصحف. القبول النهائي بعد CI ومراجعة الهوية.

- D1 [47545689555](https://github.com/abdulrahmengazel/rihla/actions/runs/47545689555): 5/8 ناجحة، معالجة focus-visible وقياس مساحة الضغط في المعاينة المعزولة. D1 مفتوحة إلى نجاح إعادة الاختبار ومراجعة الهوية؛ لا تغيير إنتاجي.

- D1 [47545936425](https://github.com/abdulrahmengazel/rihla/actions/runs/47545936425): نجح فحص TypeScript وPlaywright على Chromium وWebKit بعد الإصلاح (8 حالات مقررة). [47545936262](https://github.com/abdulrahmengazel/rihla/actions/runs/47545936262): CI العام ناجح. التحقق الآلي مكتمل؛ اعتماد الهوية البصري ما زال مفتوحاً. لا ترحيل أو نشر.

## D2 — بوابة البدء
يبدأ الجرد والكتالوج المعزول من مكونات design القائمة، دون مكتبة موازية أو تغيير إنتاجي. توثيق الحالات والخصائص وإعادة الاستخدام قبل اختيار Storybook؛ لا اعتماد ألوان D1 نهائياً قبل المراجعة البصرية. تشمل بوابة القبول اختبار التفاعل ولوحة المفاتيح وRTL والاستجابة والمظهرين، دون ترحيل الشاشات قبل D3.

- D2: أضيف الكتالوج المعزول في `app/design-preview/catalog.html` مع `catalog.tsx` وأربع حالات Playwright مقررة على المحركين والمقاسين، وتوسيع فحص TypeScript. [جرد المكونات ونطاق القبول](w2-d2-components.md). التنفيذ الأولي فقط؛ التحقق الآلي والمراجعة البصرية واستكمال الحالات المتبقية مفتوحة. لا دمج أو نشر.

## D2 — نتيجة القبول الهندسي
[48352095974](https://github.com/abdulrahmengazel/rihla/actions/runs/48352095974): 24/24، و[48352095982](https://github.com/abdulrahmengazel/rihla/actions/runs/48352095982): CI العام ناجح. [تقرير القبول وحدود النطاق](w2-d2-components.md). D2 مكتملة آلياً ضمن نطاق المعاينات؛ لا اعتماد بصري نهائي لـD1/D2 ولا إغلاق P0/W1. D3 غير مبدوءة؛ يمكن إعداد خطة ترحيل دون تطبيقها، مع مراجعة الهوية والفرق قبل أي تغيير للشاشات. لا دمج أو نشر.
