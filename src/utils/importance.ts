import { DAY_OF, DAY_START, PRESET_OFFSET_DAYS } from '@/utils/nudges';

// How much warning a birthday gets.
//
// The app used to let you pick any combination of up to four lead times, which
// meant every birthday needed a small editing session and most of them got the
// default anyway. It is three levels now: how much this one matters. Only the
// top level, important, takes one more choice: how early the first reminder
// comes.
//
// There is no importance field. The level is stored in `nudges`, as the
// presets the level means, so rows written by older versions read back as
// whichever level is nearest.

export type Importance = 'low' | 'medium' | 'high';

// Low first: the control reads left-to-right as "how much warning".
export const IMPORTANCE_ORDER: Importance[] = ['low', 'medium', 'high'];

export const DEFAULT_IMPORTANCE: Importance = 'medium';

// How early the first reminder for an important birthday comes.
export type EarlyLead = '1_week' | '2_weeks' | '3_weeks' | '1_month';

export const EARLY_LEAD_ORDER: EarlyLead[] = ['1_week', '2_weeks', '3_weeks', '1_month'];

// What a new important birthday starts on.
export const DEFAULT_EARLY_LEAD: EarlyLead = '3_weeks';

const WEEK = PRESET_OFFSET_DAYS['1_week'];
const THREE_DAYS = PRESET_OFFSET_DAYS['3_days'];

// One reminder: how many days before the day, and at what hour. `hour` is null
// for the usual reminder hour, which belongs to the scheduler.
export type ReminderTime = { leadDays: number; hour: number | null };

// Every reminder a birthday gets, earliest first.
//
//   low        the morning of the day
//   medium     three days before, and the morning of the day
//   high       the chosen early lead, a week before (when the early lead is
//              longer than a week), three days before, 00:00 on the day, and
//              the morning of the day
export function remindersFor(
  importance: Importance,
  early: EarlyLead = DEFAULT_EARLY_LEAD,
): ReminderTime[] {
  if (importance === 'low') return [{ leadDays: 0, hour: null }];
  if (importance === 'medium') {
    return [
      { leadDays: THREE_DAYS, hour: null },
      { leadDays: 0, hour: null },
    ];
  }

  const earlyDays = PRESET_OFFSET_DAYS[early];
  const times: ReminderTime[] = [{ leadDays: earlyDays, hour: null }];
  if (earlyDays > WEEK) times.push({ leadDays: WEEK, hour: null });
  times.push({ leadDays: THREE_DAYS, hour: null });
  times.push({ leadDays: 0, hour: 0 });
  times.push({ leadDays: 0, hour: null });
  return times;
}

export function nudgesForImportance(
  importance: Importance,
  early: EarlyLead = DEFAULT_EARLY_LEAD,
): string[] {
  if (importance === 'low') return [DAY_OF];
  if (importance === 'medium') return ['3_days', DAY_OF];
  const nudges: string[] = [early];
  if (PRESET_OFFSET_DAYS[early] > WEEK) nudges.push('1_week');
  nudges.push('3_days', DAY_START, DAY_OF);
  return nudges;
}

// How many days before the birthday the earliest warning lands. Zero for
// `low`, which only gets the morning of.
export function leadDaysFor(importance: Importance, early: EarlyLead = DEFAULT_EARLY_LEAD): number {
  return Math.max(...remindersFor(importance, early).map((r) => r.leadDays));
}

// The furthest-ahead lead time a stored row asks for, in days.
function furthestLead(raw: unknown): number {
  if (!Array.isArray(raw)) return 0;

  let furthest = 0;
  for (const value of raw) {
    if (typeof value !== 'string') continue;
    const offset = PRESET_OFFSET_DAYS[value];
    if (typeof offset === 'number' && offset > furthest) furthest = offset;
    // A custom lead time, from the version that allowed them.
    const lead = /^lead:(\d{1,3}):(day|week|month)$/.exec(value);
    if (lead) {
      const days = Number(lead[1]) * { day: 1, week: 7, month: 30 }[lead[2] as 'day' | 'week' | 'month'];
      if (days > furthest) furthest = days;
    }
  }
  return furthest;
}

// Reads a stored row back. Anything unrecognised (an old custom lead time, a
// legacy absolute date, a null column) resolves by how far ahead its earliest
// reminder was, so nobody's saved birthday silently loses its warning.
export function importanceFromNudges(raw: unknown): Importance {
  const furthest = furthestLead(raw);
  if (furthest >= WEEK) return 'high';
  if (furthest > 0) return 'medium';
  return 'low';
}

// The early lead a stored row asks for: the longest option that is not further
// out than its earliest reminder. Rows from before the choice existed (a week
// ahead) read back as a week.
export function earlyLeadFromNudges(raw: unknown): EarlyLead {
  const furthest = furthestLead(raw);
  let chosen: EarlyLead = EARLY_LEAD_ORDER[0];
  for (const option of EARLY_LEAD_ORDER) {
    if (PRESET_OFFSET_DAYS[option] <= furthest) chosen = option;
  }
  return chosen;
}

export function isEarlyLead(value: unknown): value is EarlyLead {
  return typeof value === 'string' && (EARLY_LEAD_ORDER as string[]).includes(value);
}
