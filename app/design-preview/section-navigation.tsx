import { Button } from '../src/design/primitives';

export type SectionItem<T extends string> = Readonly<{ id: T; label: string }>;
type Props<T extends string> = {
  items: readonly SectionItem<T>[];
  active: T;
  onSection: (id: T) => void;
  label: string;
  className?: string;
};

export function SectionNavigation<T extends string>({
  items, active, onSection, label, className = 'rds-row',
}: Props<T>) {
  return <div className={className} role="group" aria-label={label}>
    {items.map(({ id, label }) => <Button key={id}
      variant={active === id ? 'filled' : 'tonal'}
      aria-pressed={active === id}
      onClick={() => onSection(id)}>{label}</Button>)}
  </div>;
}

export const worshipSections = [
  { id: 'prayer', label: 'الصلاة' },
  { id: 'adhkar', label: 'الأذكار' },
  { id: 'dua', label: 'الأدعية' },
] as const satisfies readonly SectionItem<string>[];

export const journeySections = [
  { id: 'programs', label: 'البرامج' },
  { id: 'habits', label: 'العادات' },
  { id: 'charity', label: 'الخير' },
  { id: 'plan', label: 'الختمة' },
  { id: 'journal', label: 'اليوميات' },
  { id: 'stats', label: 'الإحصائيات' },
] as const satisfies readonly SectionItem<string>[];

export type WorshipSection = typeof worshipSections[number]['id'];
export type JourneySection = typeof journeySections[number]['id'];
