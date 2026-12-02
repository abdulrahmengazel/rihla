# رحلة — خطة Clean Architecture المعتمدة

اعتماد صاحب المشروع: 2026-12-02. تشمل التطبيق كاملاً، ولا تعني إعادة كتابة التطبيق أو اعتماد ميزات P3 الملغاة. التنفيذ تدريجي على فروع معزولة مع اختبارات الانحدار.

## القرارات المعمارية
- Clean Architecture + Modular Monolith + Feature-Based Architecture. React/TypeScript/Vite/PWA وMaterial 3 Expressive كما هي؛ لا Microservices ولا انتقال إلى Next.js لمجرد إعادة التنظيم.
- Domain: كيانات وقيم وقواعد العمل مستقلة عن React وHTTP وStorage وSDK.
- Application: حالات الاستخدام وعقود المنافذ (ports)، تعتمد على Domain. Repository interfaces في Domain أو Application بحسب مسؤوليتها، مع مصدر واحد لكل عقد.
- Infrastructure: adapters لتنفيذ العقود، HTTP، التخزين، Quran Foundation، IndexedDB وCache Storage ضمن التراخيص. المصادقة السرية تبقى بالخادم.
- Presentation: React pages/components/hooks تعتمد على واجهات Application. Composition root في app/ مسؤول عن تركيب الاعتماديات وحقنها.
- لا اعتماد عكسي من الداخل إلى الخارج ولا دورات اعتماد. الوحدات تتواصل بعقود عامة أو حالات استخدام تنسيقية، لا عبر استيراد تفاصيل داخلية. Shared للخدمات العامة المثبتة فقط، وليس مستودعاً لمنطق العمل المتكرر.
- SOLID، DRY، KISS، YAGNI. Repository/Adapter/Strategy/Facade/Decorator وDependency Injection عند الحاجة الفعلية؛ لا فرض أصناف أو واجهات لا تضيف قيمة.

## الهيكل المستهدف (ليس البنية الحالية)
```
app/src/
  app/                  # composition root, navigation
  modules/
    quran/
      domain/
      application/
      infrastructure/
      presentation/
    prayer/
    adhkar/
    dua/
    worship/
    statistics/
    journey/
  shared/
    ui/
    design-system/
    storage/
    network/
    utils/
    types/
```
تقسيم كل وحدة بحسب حجمها؛ لا مجلدات فارغة ولا نقل شامل دفعة واحدة. تبقى واجهة التصميم الحالية قابلة لإعادة الاستخدام. أكواد Netlify والخدمات السرية خارج حزمة المتصفح.

## المراحل ومعايير القبول
| المرحلة | التنفيذ | القبول |
|---|---|---|
| A0 Architecture Audit | جرد الوحدات، رسم الاعتماديات، الدورات والتكرار، مسؤوليات الملفات | تقرير baseline وحدود الوحدات وخريطة ترحيل واختبارات السلوك الحالي |
| A1 Shared Infrastructure | توحيد الشبكة والتخزين والتحقق والأخطاء؛ تحديد عقود بسيطة | adapters قابلة للاختبار، توافق مفاتيح البيانات والنسخ الاحتياطية، عدم إدخال منطق عبادة إلى shared |
| A2 Quran Module | نقل تدريجي للنماذج وحالات الاستخدام ومزود القرآن والواجهات | فصل قواعد العمل عن API/React؛ المحافظة على كل خصائص المصحف وإغلاق معايير P0/P1 ذات الصلة |
| A3 Prayer Module | فصل حساب الأوقات والتسجيل والموقع والإعدادات | تطابق النتائج والسلوك السابق، اختبار الحسابات والمناطق الزمنية والتعامل مع الموقع |
| A4 Adhkar & Dua | فصل المحتوى والعدادات والإنجاز والمفضلة والتخزين | الحفاظ على مصادر الأذكار وسلوك العدادات وبيانات المستخدم، اختبارات الوحدات والتكامل |
| A5 Statistics & Worship | توحيد إحصائيات العبادات وتنسيق الوحدات مع journey | إحصائيات متسقة دون ازدواج، توافق السجل والنسخ الاحتياطي، عقود عامة للوحدات |
| A6 Architecture Enforcement | قواعد ESLint وdependency-cruiser وفحوص CI | كشف الاعتماديات المخالفة والدورات آلياً، قواعد موثقة وتغطية للمناطق المهاجرة |

تطبق A6 تدريجياً مع الترحيل وتغلق بعد إتمام نطاقه. لا يعاد تصميم قواعد العبادة أثناء refactoring دون مهمة مستقلة وموافقة؛ كل تغيير صغير يمر بالفحوص الهندسية المعتمدة. حفظ بيانات المستخدم وتوافق ترحيلها شرط قبول، لا حذف أو تغيير schema بلا اختبار ترحيل واسترجاع.

## الوضع الحالي
الجرد السابق أظهر خلطاً جزئياً للمسؤوليات في core/model.ts وcore/api.ts وadhkar-progress.ts، وفصلاً أولياً في quran-plan.ts وquran-storage.ts وdesign/. هذه نقاط انطلاق للتدقيق A0 وليست نتائج تحليل كامل للاعتماديات. لا تدّعي الوثيقة أن A0–A6 قد نفذت.

راجع [الخارطة الموحدة](development-master-roadmap.md) و[خطة CI/CD](engineering-ci-cd-roadmap.md) و[خطة القرآن](quran-development-roadmap.md).
