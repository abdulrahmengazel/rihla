# D2 — كتالوج المكونات
الكتالوج المعزول: `/design-preview/catalog.html` من خادم Vite المحلي، دون مدخل إنتاجي جديد.
| المجموعة | المكونات الموجودة | نطاق المعاينة الأولى |
|---|---|---|
| primitives | ThemeProvider, Button, Card, Stack, TextField, Progress, DhikrCounter | المظهر، الأزرار الأربعة والتعطيل، الخطأ والتقدم |
| layouts | AdaptiveNavigation, AppBar, PageLayout, ResponsiveGrid, ListDetailLayout, AppShell | ResponsiveGrid |
| feedback | Dialog, BottomSheet, Snackbar, Skeleton, EmptyState, ErrorState, OfflineState, LoadingState | جميعها عبر ContentBoundary أو مباشرة |
| domain | PrayerCard, PrayerTimeline, LastThirdCard, QuranCard, AyahCard, DhikrCategory, DhikrCard, DuaCard, HabitCard, ProgramCard, ProgramTimeline, CharityCard, JournalCard | PrayerTimeline, HabitCard, JournalCard |
| analytics | StatCard, ProgressRing, WeeklyBarChart, MonthlyTrendChart, ActivityHeatmap, ComparisonCard, AnalyticsDashboard | StatCard, ProgressRing, WeeklyBarChart |
| templates | ContentBoundary, TemplateSection, TodayDashboardTemplate, QuranLibraryTemplate, QuranReaderTemplate, PrayerDashboardTemplate, AdhkarLibraryTemplate, ProgramDetailsTemplate, JournalTemplate, AnalyticsTemplate, SettingsTemplate, FeedTemplate | ContentBoundary |
القرار: إعادة استخدام المكونات الحالية؛ تأجيل Storybook لتجنب تبعيات إضافية قبل إثبات الحاجة. لا تغيير لعقود المكونات أو الشاشات أو قارئ المصحف. الألوان مرشحة D1 وليست اعتماداً بصرياً.
اختبارات أولية: Chromium وWebKit، 390 و1280px، RTL، المظهر الداكن، الخطأ وإعادة المحاولة، الإدخال والتعطيل، العادات والصلاة، Snackbar، فتح وإغلاق الحوار واللوحة بلوحة المفاتيح. لا تعني هذه الاختبارات تغطية جميع الحالات أو اعتماد الوصول الكامل. القبول مشروط بنتائج CI، مراجعة الهوية، واستكمال الحالات غير المغطاة.

## نتائج الجولة الأولى والإصلاح
[48316458682](https://github.com/abdulrahmengazel/rihla/actions/runs/48316458682): 8 حالات D1 ناجحة و4 حالات D2 فاشلة عند تحديد TextField بالاسم الدلالي الدقيق. d932d33 فصل الاسم عن وصف الخطأ عبر aria-labelledby مع الحفاظ على aria-describedby. [48317208793](https://github.com/abdulrahmengazel/rihla/actions/runs/48317208793): CI العام ناجح، لكنه لم يشغل المعاينة المعزولة. ef45b3f يضيف 320px وفحص الاسم والوصف واستعادة التركيز بعد إغلاق الحوار. إعادة التحقق المعزول مطلوبة (14 حالة مقررة). لا قبول نهائي أو نشر.

## الجولة الثانية والتوسعة
[48343682410](https://github.com/abdulrahmengazel/rihla/actions/runs/48343682410): التحقق المعزول ناجح (14 حالة مقررة)، و[48343682961](https://github.com/abdulrahmengazel/rihla/actions/runs/48343682961): CI العام ناجح على ef45b3f. 4ca746f يضيف 9 مكونات مجال و3 مكونات إحصاءات إلى المعاينة، دون تغيير مكونات الإنتاج. a5122e6 يضيف اختبار تفاعل على المحركين (16 حالة إجمالية مقررة)، مع فحص عداد الذكر، حفظ الدعاء، تقدم البرنامج، حذف عمل الخير، تحديد يوم وبيانات المقارنة المفقودة. التحقق الجديد غير مكتمل. يبقى جرد حالات layouts/templates/typography واعتماد الهوية، ولا ترحيل أو نشر.

## الجولة الثالثة — التخطيطات والقوالب والخطوط
[48347629864](https://github.com/abdulrahmengazel/rihla/actions/runs/48347629864): نجاح التحقق المعزول (16 حالة مقررة)، و[48347630060](https://github.com/abdulrahmengazel/rihla/actions/runs/48347630060): نجاح CI العام على a5122e6. 29e9799 يضيف Typography وIcon وIconButton وAdaptiveNavigation وListDetailLayout وTemplateSection وSettingsTemplate وFeedTemplate وAdhkarLibraryTemplate إلى الكتالوج. 976941d يضيف اختبار التنقل والقوالب على المقاسين 390 و1280 والمحركين (20 حالة مقررة إجمالاً). تبقى معاينة AppShell المستقلة والقوالب الأخرى غير المعروضة ومراجعة الهوية البصرية. لا تغيير لقارئ المصحف ولا دمج أو نشر. التحقق الجديد غير مكتمل.

## الجولة الرابعة — AppShell والقوالب المتكاملة
[48350484322](https://github.com/abdulrahmengazel/rihla/actions/runs/48350484322): CI العام ناجح على 976941d؛ [48350484490](https://github.com/abdulrahmengazel/rihla/actions/runs/48350484490) لم يكن قد اكتمل عند بدء هذه الجولة. أضيفت معاينة مستقلة `app/design-preview/shell.html` مع `shell.tsx` لتجربة AppShell وTodayDashboardTemplate وPrayerDashboardTemplate وProgramDetailsTemplate وJournalTemplate وAnalyticsTemplate باستخدام حالة React محلية وبيانات تجريبية. فحص TypeScript يشمل المعاينة، وf0cf628 يضيف أربع حالات على 320/1280 وChromium/WebKit (24 حالة مقررة إجمالاً)، تشمل اتجاه التنقل والمظهر وحفظ الحالة أثناء الانتقال دون تخزين دائم. القوالب القرآنية القديمة القائمة على بطاقات الآيات خارج هذه المعاينة كي لا تختلط بقرار قارئ المصحف الرسمي. لا قبول نهائي أو دمج أو نشر.

## تقرير القبول الهندسي
- [48350484490](https://github.com/abdulrahmengazel/rihla/actions/runs/48350484490): 20/20.
- [48351266855](https://github.com/abdulrahmengazel/rihla/actions/runs/48351266855): 20/24؛ أربع حالات Shell توقفت بسبب تطابق النص في textarea وبطاقة التاريخ. 6930390 قيد المحدد بمنطقة الملاحظات السابقة وأضاف فحص العودة.
- [48352095974](https://github.com/abdulrahmengazel/rihla/actions/runs/48352095974): 24/24 على المحركين؛ [48352095982](https://github.com/abdulrahmengazel/rihla/actions/runs/48352095982): CI العام ناجح. [أدلة الاختبارات](https://github.com/abdulrahmengazel/rihla/actions/runs/48352095974/artifacts/16307268529).
- مراجعة الفرق من 78c717e إلى 6930390: عشرة ملفات، سبعة في design-preview، ملف إنتاجي واحد primitives.tsx (إصلاح اسم TextField)، وثيقتان. لا تغييرات لقارئ المصحف أو تبعيات أو ملفات النشر.
- النطاق المنجز: الكتالوج وShell والقوالب غير القرآنية المعروضة، مع إعادة استخدام التصميم الحالي. القوالب القديمة QuranLibraryTemplate/QuranReaderTemplate وAyahCard ليست مرشحاً لترحيل قارئ المصحف. لم يجر اعتماد بصري أو تدقيق شامل لكل حالة وصول، ولا اختبار جهاز فعلي. Storybook مؤجل. D2 مقبولة آلياً ضمن هذا النطاق فقط؛ اعتماد D1/D2 البصري وقرار بدء D3 خارج القبول الآلي. لا دمج أو نشر.
