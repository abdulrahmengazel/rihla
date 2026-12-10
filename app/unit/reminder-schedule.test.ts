import { describe, expect, it } from 'vitest';
import {
  currentDhikrWindow,
  dhikrWindows,
  reminderSchedule,
} from '../src/reminder-schedule';

const date = '2026-12-09';
const zone = 'Europe/Istanbul';
const timings = {
  Fajr: '06:10',
  Sunrise: '07:45',
  Dhuhr: '12:25',
  Asr: '15:05',
  Maghrib: '17:15',
  Isha: '18:40',
};
const tomorrow = { ...timings, Fajr: '06:11' };
const instant = (time: string) => new Date(date + 'T' + time + ':00+03:00');
const current = (time: string) =>
  currentDhikrWindow(instant(time), date, zone, timings, tomorrow, timings);

describe('prayer-based reminders', () => {
  it('replaces the previous suggestions at each exact boundary', () => {
    expect(current('06:10')?.categories).toEqual(['prayer0']);
    expect(current('07:44')?.categories).toEqual(['prayer0']);
    expect(current('07:45')?.categories).toEqual(['morning']);
    expect(current('12:25')?.categories).toEqual(['prayer1']);
    expect(current('15:05')?.categories).toEqual(['prayer2']);
    expect(current('17:15')?.categories).toEqual(['prayer3', 'evening']);
    expect(current('18:40')?.categories).toEqual(['prayer4']);
  });

  it('preserves the previous evening date before fajr', () => {
    expect(current('00:01')?.date).toBe('2026-12-08');
    expect(current('06:09')?.categories).toEqual(['prayer4']);
    expect(current('06:10')?.date).toBe(date);
  });

  it('rejects missing or unordered prayer timings', () => {
    expect(
      dhikrWindows(date, zone, { ...timings, Sunrise: '' }, tomorrow),
    ).toEqual([]);
    expect(
      dhikrWindows(date, zone, { ...timings, Asr: '12:00' }, tomorrow),
    ).toEqual([]);
  });

  it('schedules five prayers and six grouped dhikr reminders', () => {
    const events = reminderSchedule(dhikrWindows(date, zone, timings, tomorrow), {
      prayer: true,
      dhikr: true,
      delayMinutes: 15,
    });
    expect(events.filter((event) => event.kind === 'prayer')).toHaveLength(5);
    expect(events.filter((event) => event.kind === 'dhikr')).toHaveLength(6);
    const evening = events.find(
      (event) => event.kind === 'dhikr' && event.categories.includes('evening'),
    );
    expect(evening?.categories).toEqual(['prayer3', 'evening']);
    expect(evening?.at).toBe(instant('17:30').getTime());
    expect(evening?.expires).toBe(instant('18:40').getTime());
    expect(new Set(events.map((event) => event.id)).size).toBe(events.length);
  });

  it('honors opt-outs and omits reminders at or after their expiry', () => {
    const windows = dhikrWindows(
      date,
      zone,
      { ...timings, Sunrise: '06:20' },
      tomorrow,
    );
    expect(
      reminderSchedule(windows, { prayer: false, dhikr: false, delayMinutes: 15 }),
    ).toEqual([]);
    const events = reminderSchedule(windows, {
      prayer: false,
      dhikr: true,
      delayMinutes: 15,
    });
    expect(events.some((event) => event.categories.includes('prayer0'))).toBe(false);
    expect(events.every((event) => event.at < event.expires)).toBe(true);
  });
});
