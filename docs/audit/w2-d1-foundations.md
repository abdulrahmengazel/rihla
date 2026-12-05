# W2 D1 — معاينة أسس التصميم المرشحة

## الجرد
- design/tokens.css: ألوان .rds للمظهرين، مساحة واحدة، نصف قطر، حركة، أزرار وبطاقات وحقول.
- design/typography.css وtypography.tsx: IBM Plex Sans Arabic وMaterial Symbols، مستويات الخط وعكس أيقونات الاتجاه.
- design/primitives.tsx: ThemeProvider يدعم light/dark/system، Button وCard وStack وTextField وProgress.
- layouts وfeedback وdomain وanalytics وtemplates: مكونات وقواعد مشتركة موجودة؛ إعادة استخدامها في D2 بدلاً من مكتبة موازية.
- reader.css وquran/mushaf.css: خارج D1. لا تغيير للخطوط الرسمية أو توزيع الأسطر.
- مرجع D0: w1-design-baseline.md؛ الأدلة الآلية موجودة، القبول البشري النهائي مفتوح.

## المرشح
نموذج مستقل في app/design-preview/ خارج src وpublic ومدخل build الإنتاجي. يستورد مكونات التصميم القائمة ويفرض متغيرات مرشحة فقط تحت .d1-preview .rds. لا تغيير لملفات التطبيق أو مدخل Vite الإنتاجي أو Service Worker أو بيانات المستخدم.

الألوان الأولية من roadmap: #204D3A الأساسي، #397B56 التمييز، #C9DDC8 الحاوية، #C4AB74 الذهبي، #E7EDE4 السطح الثانوي، #F5F6EF الخلفية. اشتقاق ألوان مقابلة داكنة وتباين نصي دلالي. اختيار الألوان المشتقة مرشح للمراجعة وليس اعتماداً نهائياً للهوية.

شبكة المسافات 4/8/12/16/24/32px، نصف قطر 12/28/36px ودائري، هدف لمس 48px، RTL منطقي وعزل الأرقام LTR، الحركة 180ms مع احترام reduced motion، مستويان للظل. لا إعادة تعريف الخط القرآني. لا ترحيل شاشات.

## التحقق
من app/: npm ci ثم npx playwright test --config=playwright.d1.config.ts.
المعاينة محلياً: npm run dev ثم /design-preview/.
CI مستقل: Chromium وWebKit، 320/390/1280px، المظهران، 12 زوجاً لونياً (4.5:1 نصي و3:1 حدود)، عدم تجاوز العرض، مساحة الضغط، اتجاه الأرقام، system theme، focus، حالة التعطيل والخطأ، reduced motion، صور وتقارير قابلة للمراجعة. فحص TypeScript مستقل للمعاينة.
هذه فحوص أزواج ألوان وسلوك محدد وليست شهادة WCAG أو اختباراً على جهاز فعلي. القبول النهائي مشروط بنجاح CI ومراجعة الصور والهوية. لا دمج أو نشر.
