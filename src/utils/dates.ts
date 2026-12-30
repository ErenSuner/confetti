// Date arithmetic for birthdays. Every date the user sees is formatted here,
// so no two screens can disagree about what day it is.

import { Recurrence, YEARLY } from '@/utils/recurrence';
import i18n from '@/lib/i18n';

// A stored year of 1000 means the user skipped the year field.
export const SKIPPED_YEAR = 1000;

export function getOrdinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function currentLang(): string {
  return (i18n.language || 'en').split('-')[0].toLowerCase();
}

// A long date, written the way the current language does it: English keeps the
// ordinal ("August 3rd, 2026"); German uses a dot ("3. August 2026"); Spanish
// and Portuguese use "de" ("3 de Agosto de 2026"); others lead with the day.
function formatLongDate(date: Date): string {
  const month = i18n.t(`month_${date.getMonth()}`);
  const day = date.getDate();
  const year = date.getFullYear();
  const lang = currentLang();
  if (lang === 'en') return `${month} ${getOrdinal(day)}, ${year}`;
  if (lang === 'de') return `${day}. ${month} ${year}`;
  if (lang === 'es' || lang === 'pt') return `${day} de ${month} de ${year}`;
  return `${day} ${month} ${year}`;
}

export type Occurrence = {
  date: Date;
  daysAway: number;
  formattedDate: string;
  turningAge?: number;
};

type Anchor = { year: number; month: number; day: number }; // month is 1-12

function parseAnchor(dateStr: string): Anchor {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y, month: m, day: d };
}

// Adding months to the 31st has to land somewhere real: Jan 31 + 1 month is
// Feb 28/29, not Mar 3.
function addMonthsClamped(anchor: Anchor, monthsToAdd: number): Date {
  const total = anchor.month - 1 + monthsToAdd;
  const year = anchor.year + Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(anchor.day, daysInMonth));
}

// The k-th occurrence, counting the anchor itself as k = 0.
function occurrenceAt(anchor: Anchor, recurrence: Recurrence, k: number): Date {
  switch (recurrence.unit) {
    case 'none':
      return new Date(anchor.year, anchor.month - 1, anchor.day);
    case 'day':
    case 'week': {
      const daysPerStep = recurrence.unit === 'week' ? 7 : 1;
      const d = new Date(anchor.year, anchor.month - 1, anchor.day);
      d.setDate(d.getDate() + daysPerStep * recurrence.interval * k);
      return d;
    }
    case 'month':
      return addMonthsClamped(anchor, recurrence.interval * k);
    case 'year':
      return addMonthsClamped(anchor, 12 * recurrence.interval * k);
  }
}

function startOfToday(): Date {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

// Jump straight to roughly the right repetition instead of stepping from an
// anchor that may be decades old, then nudge to the exact first one due.
function firstIndexOnOrAfter(anchor: Anchor, recurrence: Recurrence, from: Date): number {
  if (recurrence.unit === 'none') return 0;

  const anchorDate = new Date(anchor.year, anchor.month - 1, anchor.day);
  let k = 0;

  if (recurrence.unit === 'week' || recurrence.unit === 'day') {
    const daysPerStep = recurrence.unit === 'week' ? 7 : 1;
    const stepMs = daysPerStep * recurrence.interval * 24 * 60 * 60 * 1000;
    k = Math.floor((from.getTime() - anchorDate.getTime()) / stepMs);
  } else {
    const monthsPerStep = recurrence.unit === 'year' ? 12 * recurrence.interval : recurrence.interval;
    const monthsApart = (from.getFullYear() - anchor.year) * 12 + (from.getMonth() - (anchor.month - 1));
    k = Math.floor(monthsApart / monthsPerStep);
  }

  if (k < 0) k = 0;

  // The estimate can be off by one either way (clamped days, week alignment).
  let guard = 0;
  while (occurrenceAt(anchor, recurrence, k).getTime() < from.getTime() && guard++ < 64) k++;
  while (k > 0 && occurrenceAt(anchor, recurrence, k - 1).getTime() >= from.getTime() && guard++ < 64) k--;

  return k;
}

function resolveAnchor(dateStr: string, recurrence: Recurrence): Anchor {
  const anchor = parseAnchor(dateStr);
  // A repeating event with no year recorded is anchored to this year; a
  // one-time event keeps whatever year it was given.
  if (recurrence.unit !== 'none' && anchor.year <= SKIPPED_YEAR) {
    return { ...anchor, year: new Date().getFullYear() };
  }
  return anchor;
}

function describe(date: Date, anchorYear: number, recurrence: Recurrence, countsAge: boolean): Occurrence {
  const today = startOfToday();
  const daysAway = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const formattedDate = formatLongDate(date);

  // Only a birthday has an age to count. Every other yearly day used to get one
  // too, which is where "Anniversary (Turning 1)" came from.
  let turningAge: number | undefined = undefined;
  if (countsAge && recurrence.unit === 'year' && anchorYear > SKIPPED_YEAR && !isNaN(anchorYear)) {
    turningAge = date.getFullYear() - anchorYear;
  }

  return { date, daysAway, formattedDate, turningAge };
}

// dateStr is 'YYYY-MM-DD'. `countsAge` is for birthdays — nothing else counts
// years since the anchor.
export function getNextOccurrence(dateStr: string, recurrence: Recurrence = YEARLY, countsAge = false): Occurrence {
  const originalYear = parseAnchor(dateStr).year;
  const anchor = resolveAnchor(dateStr, recurrence);
  const today = startOfToday();
  const k = firstIndexOnOrAfter(anchor, recurrence, today);
  return describe(occurrenceAt(anchor, recurrence, k), originalYear, recurrence, countsAge);
}

// The next `count` occurrences on or after `from`. A one-time event yields at
// most one. Used to schedule several notifications ahead for fast cycles, which
// would otherwise only ever have their very next occurrence booked.
export function getUpcomingOccurrences(dateStr: string, recurrence: Recurrence, count: number, from: Date = startOfToday()): Date[] {
  const anchor = resolveAnchor(dateStr, recurrence);
  const first = firstIndexOnOrAfter(anchor, recurrence, from);

  if (recurrence.unit === 'none') {
    const only = occurrenceAt(anchor, recurrence, 0);
    return only.getTime() >= from.getTime() ? [only] : [];
  }

  const out: Date[] = [];
  for (let i = 0; i < count; i++) {
    out.push(occurrenceAt(anchor, recurrence, first + i));
  }
  return out;
}


// Formats a date the way the rest of the app writes them.
export function formatOccurrenceDate(date: Date): string {
  return formatLongDate(date);
}

// 'YYYY-MM-DD' for a Date, in local time — matching how dates are stored.
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Pieces of a date, for layouts that set the day, month and weekday apart
// rather than as one string — the calendar leaf on the home screen, the date
// column in the list.

export function monthName(date: Date): string {
  return i18n.t(`month_${date.getMonth()}`);
}

export function monthShort(date: Date): string {
  return i18n.t(`month_sh_${date.getMonth()}`);
}

export function weekdayName(date: Date): string {
  return i18n.t(`weekday_${date.getDay()}`);
}

export function weekdayShort(date: Date): string {
  return i18n.t(`weekday_sh_${date.getDay()}`);
}

// When the next occurrence of a stored birthday falls.
export function nextOccurrenceDate(stored: string): Date {
  return getNextOccurrence(stored, YEARLY, true).date;
}

// A list heading for the month a date falls in: "August", or "January 2027"
// once the list has run past the end of this year.
export function formatMonthHeading(date: Date, today: Date = startOfToday()): string {
  const month = monthName(date);
  return date.getFullYear() === today.getFullYear() ? month : `${month} ${date.getFullYear()}`;
}

// Groups dates by the month they fall in. Stable across languages, unlike the
// heading itself.
export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

// "3 August" without a year, idiomatic per language.
export function formatDayMonth(date: Date): string {
  const month = monthName(date);
  const day = date.getDate();
  const lang = currentLang();
  if (lang === 'en') return `${month} ${day}`;
  if (lang === 'de') return `${day}. ${month}`;
  if (lang === 'es' || lang === 'pt') return `${day} de ${month}`;
  return `${day} ${month}`;
}

// A stored birthday as the person was born: "3 Ağustos 1990", or "3 Ağustos"
// when the year was skipped.
export function formatBirthDate(stored: string): string {
  const [year, month, day] = stored.split('-').map(Number);
  const date = new Date(2024, month - 1, day);
  const dayMonth = formatDayMonth(date);
  if (!year || year <= SKIPPED_YEAR) return dayMonth;
  const lang = currentLang();
  if (lang === 'en') return `${dayMonth}, ${year}`;
  if (lang === 'es' || lang === 'pt') return `${dayMonth} de ${year}`;
  return `${dayMonth} ${year}`;
}

// The moment a reminder arrives, written out in full: "Monday, July 27 at
// 09:00" / "27 Temmuz Pazartesi, 09:00". A moment in a later year says which
// year, or a reminder eleven months away reads like one that already passed.
export function formatReminderMoment(date: Date, today: Date = startOfToday()): string {
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  const later = date.getFullYear() !== today.getFullYear();
  const weekday = weekdayName(date);
  const lang = currentLang();
  if (lang === 'tr') {
    const dayMonth = `${formatDayMonth(date)}${later ? ` ${date.getFullYear()}` : ''}`;
    return `${dayMonth} ${weekday}, ${time}`;
  }
  if (lang === 'en') {
    const dayMonth = `${formatDayMonth(date)}${later ? `, ${date.getFullYear()}` : ''}`;
    return `${weekday}, ${dayMonth} at ${time}`;
  }
  const yearPart = later ? (lang === 'es' || lang === 'pt' ? ` de ${date.getFullYear()}` : ` ${date.getFullYear()}`) : '';
  return `${weekday}, ${formatDayMonth(date)}${yearPart}, ${time}`;
}

// Days in a month, with February given its 29th when the year is unknown —
// a skipped year says nothing about leap years.
export function daysInMonth(month: number, year: number | null): number {
  const y = year && year > SKIPPED_YEAR ? year : 2024;
  return new Date(y, month, 0).getDate();
}
