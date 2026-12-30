// The time of day a birthday's reminders arrive.
//
// Each birthday carries its own time, picked on its form; a new one starts at
// 09:00. Older versions had a single time for everything in settings: it is
// still read (REMINDER_TIME_KEY) as the time for birthdays saved before they
// had one of their own, so nobody's reminders move on update. The one reminder
// that keeps its own hour is the 00:00 one important birthdays get as the day
// begins (see importance.ts).
//
// Stored as "HH:MM". Absent or unreadable means the default, 09:00. This file
// is pure so the scheduler and the settings hook can both import it without
// importing each other.

export type TimeOfDay = { hour: number; minute: number };

export const REMINDER_TIME_KEY = '@settings_reminder_time';

export const DEFAULT_REMINDER_TIME: TimeOfDay = { hour: 9, minute: 0 };

// The first moment of the birthday.
export const MIDNIGHT: TimeOfDay = { hour: 0, minute: 0 };

// The three ways the form offers to pick a time: two ready-made ones, or any
// other.
export type TimeChoice = 'midnight' | 'morning' | 'custom';

// The steps the minute wheel offers. Finer than five minutes is a precision a
// birthday reminder has no use for.
export const MINUTE_STEP = 5;

export function isMidnight(time: TimeOfDay): boolean {
  return sameTime(time, MIDNIGHT);
}

export function timeChoice(time: TimeOfDay): TimeChoice {
  if (isMidnight(time)) return 'midnight';
  return sameTime(time, DEFAULT_REMINDER_TIME) ? 'morning' : 'custom';
}

// When a reminder that comes days before the birthday arrives. 00:00 is chosen
// to be there as the birthday begins; it is no reason to ring in the middle of
// a night days earlier, so those come in the morning.
export function earlyTimeFor(time: TimeOfDay): TimeOfDay {
  return isMidnight(time) ? DEFAULT_REMINDER_TIME : time;
}

export function sameTime(a: TimeOfDay, b: TimeOfDay): boolean {
  return a.hour === b.hour && a.minute === b.minute;
}

// "09:00". Written the same in both languages, so it needs no translation.
export function formatTimeOfDay(time: TimeOfDay): string {
  return `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`;
}

export function serializeTimeOfDay(time: TimeOfDay): string {
  return formatTimeOfDay(time);
}

// Anything that is not a real time of day falls back to the default rather
// than throwing: a reminder at 09:00 is better than no reminder.
export function parseTimeOfDay(raw: string | null | undefined): TimeOfDay {
  if (typeof raw !== 'string') return DEFAULT_REMINDER_TIME;
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!match) return DEFAULT_REMINDER_TIME;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return DEFAULT_REMINDER_TIME;
  return { hour, minute };
}

// A stored time, or undefined when there is none or it is not a real one.
export function parseOptionalTimeOfDay(raw: unknown): TimeOfDay | undefined {
  if (typeof raw !== 'string') return undefined;
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!match) return undefined;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return undefined;
  return { hour, minute };
}
