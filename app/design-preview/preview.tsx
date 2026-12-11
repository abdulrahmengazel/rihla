import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Card, Progress, Stack, TextField, ThemeProvider, type Theme } from '../src/design/primitives';
import { IconButton, Typography } from '../src/design/typography';
import './foundations.css';

const themes: { value: Theme; label: string }[] = [
  { value: 'light', label: 'فاتح' },
  { value: 'dark', label: 'داكن' },
  { value: 'system', label: 'النظام' },
];

const swatches = [
  ['الأساسي', 'primary', 'on-primary'],
  ['الحاوية', 'container', 'on-container'],
  ['الثانوي', 'secondary', 'on-secondary'],
  ['السطح', 'surface', 'ink'],
  ['السطح الثانوي', 'panel', 'ink'],
  ['التمييز', 'accent', 'on-accent'],
  ['الذهبي', 'gold', 'on-gold'],
] as const;

function Preview() {
  const [theme, setTheme] = useState<Theme>('light');
  const [count, setCount] = useState(12);
  return (
    <div className="d1-preview">
      <ThemeProvider theme={theme}>
        <main className="d1-content">
          <Stack>
            <header className="d1-toolbar">
              <Typography as="h1" variant="headline">رحلة — أسس التصميم</Typography>
              <div className="d1-actions" role="group" aria-label="المظهر">
                {themes.map(({ value, label }) => (
                  <Button key={value} variant={theme === value ? 'filled' : 'outlined'} aria-pressed={theme === value} onClick={() => setTheme(value)}>{label}</Button>
                ))}
              </div>
            </header>
            <Typography>معاينة D1 مستقلة · بيانات توضيحية فقط · لا تغيير للتطبيق الحالي</Typography>
            <Card variant="hero">
              <Stack>
                <Typography as="h2" variant="title">التسلسل البصري</Typography>
                <Typography variant="display"><bdi className="d1-number">05:42</bdi></Typography>
                <Typography>نموذج لعرض الأوقات والأرقام في واجهة عربية.</Typography>
              </Stack>
            </Card>
            <div className="d1-grid">
              <Card>
                <Stack>
                  <Typography as="h2" variant="title">الأزرار والتفاعل</Typography>
                  <Progress value={count} max={33} label="التقدم التجريبي" />
                  <Typography><bdi className="d1-number">{count} / 33</bdi></Typography>
                  <div className="d1-actions">
                    <Button onClick={() => setCount(n => Math.min(33, n + 1))}>زيادة</Button>
                    <Button variant="tonal" onClick={() => setCount(0)}>تصفير</Button>
                    <Button variant="outlined" disabled>معطل</Button>
                    <IconButton icon="back" label="رجوع تجريبي" onClick={() => setCount(12)} />
                  </div>
                </Stack>
              </Card>
              <Card variant="outlined">
                <Stack>
                  <Typography as="h2" variant="title">الحقول وحالة الخطأ</Typography>
                  <TextField label="عنوان تجريبي" defaultValue="ملاحظة اليوم" />
                  <TextField label="حقل مطلوب" error="يرجى إدخال قيمة" />
                </Stack>
              </Card>
            </div>
            <section aria-labelledby="palette-title">
              <Stack>
                <h2 id="palette-title" className="rds-type" data-variant="title">الألوان الدلالية</h2>
                <div className="d1-palette">
                  {swatches.map(([label, background, foreground]) => (
                    <div key={background} className="d1-swatch" style={{ backgroundColor: `var(--${background})`, color: `var(--${foreground})` }}>
                      <strong>{label}</strong><bdi className="d1-number">{background}</bdi>
                    </div>
                  ))}
                </div>
              </Stack>
            </section>
            <Typography variant="label">Material 3 Expressive · IBM Plex Sans Arabic · RTL · 48px touch target</Typography>
          </Stack>
        </main>
      </ThemeProvider>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<Preview />);
