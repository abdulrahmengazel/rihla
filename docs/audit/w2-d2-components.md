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
