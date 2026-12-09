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
