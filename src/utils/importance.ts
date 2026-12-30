import { DAY_OF, DAY_START, NOT_IMPORTANT, PRESET_OFFSET_DAYS } from '@/utils/nudges';

// How much a birthday matters, and how much warning it gets.
//
// The user makes two separate choices: whether the birthday is important, and
// how early its first reminder comes. Every lead is open to every birthday.
// Important ones stand out on screen and are also reminded again on the way to
// the day.
//
// `Importance` keeps its three levels: `high` is important, `medium` is an
// ordinary birthday with an early reminder, `low` one with none.
// `importanceFor` turns the two choices into a level.
//
// There is no importance field. Both choices are stored in `nudges`, as the
// presets they mean, so rows written by older versions read back as whichever
// level is nearest.

export type Importance = 'low' | 'medium' | 'high';

// Low first: the control reads left-to-right as "how much warning".
export const IMPORTANCE_ORDER: Importance[] = ['low', 'medium', 'high'];

export const DEFAULT_IMPORTANCE: Importance = 'medium';

// How early the first reminder comes. `day_of` is no early reminder at all.
export type EarlyLead = 'day_of' | '1_day' | '3_days' | '1_week' | '2_weeks' | '3_weeks' | '1_month';

export const EARLY_LEAD_ORDER: EarlyLead[] = [
  'day_of',
  '1_day',
  '3_days',
  '1_week',
  '2_weeks',
  '3_weeks',
  '1_month',
];

// What a new birthday starts on.
export const DEFAULT_EARLY_LEAD: EarlyLead = '3_days';

// The lead a level means when none is named.
export const LEVEL_EARLY_LEAD: Record<Importance, EarlyLead> = {
  low: 'day_of',
  medium: DEFAULT_EARLY_LEAD,
  high: '3_weeks',
};

// The level that the two choices in the form add up to.
export function importanceFor(important: boolean, early: EarlyLead): Importance {
  if (important) return 'high';
  return early === 'day_of' ? 'low' : 'medium';
}

const WEEK = PRESET_OFFSET_DAYS['1_week'];

// One reminder: how many days before the day, and at what hour. `hour` is null
// for the usual reminder hour, which belongs to the scheduler.
export type ReminderTime = { leadDays: number; hour: number | null };

// Every reminder a birthday gets, earliest first.
//
//   low        the morning of the day
//   medium     the chosen early lead, and the morning of the day
//   high       the chosen early lead, then a week and three days before (each
//              only when the early lead is longer), 00:00 on the day, and the
//              morning of the day
export function remindersFor(
  importance: Importance,
  early: EarlyLead = LEVEL_EARLY_LEAD[importance],
): ReminderTime[] {
  const times: ReminderTime[] = leadsFor(importance, early).map((lead) => ({
    leadDays: PRESET_OFFSET_DAYS[lead],
    hour: null,
  }));
  if (importance === 'high') times.push({ leadDays: 0, hour: 0 });
  times.push({ leadDays: 0, hour: null });
  return times;
}

export function nudgesForImportance(
  importance: Importance,
  early: EarlyLead = LEVEL_EARLY_LEAD[importance],
): string[] {
  const nudges: string[] = leadsFor(importance, early);
  if (importance === 'high') nudges.push(DAY_START);
  else if (importance === 'medium' && PRESET_OFFSET_DAYS[early] >= WEEK) nudges.push(NOT_IMPORTANT);
  nudges.push(DAY_OF);
  return nudges;
}

// The reminders that come before the day, earliest first.
function leadsFor(importance: Importance, early: EarlyLead): EarlyLead[] {
  if (importance === 'low' || early === 'day_of') return [];
  if (importance === 'medium') return [early];
  const onTheWay = (['1_week', '3_days'] as const).filter(
    (lead) => PRESET_OFFSET_DAYS[lead] < PRESET_OFFSET_DAYS[early],
  );
  return [early, ...onTheWay];
}

// How many days before the birthday the earliest warning lands. Zero for
// `low`, which only gets the morning of.
export function leadDaysFor(
  importance: Importance,
  early: EarlyLead = LEVEL_EARLY_LEAD[importance],
): number {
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
  const values: unknown[] = Array.isArray(raw) ? raw : [];
  if (values.includes(DAY_START)) return 'high';
  const furthest = furthestLead(raw);
  if (furthest >= WEEK && !values.includes(NOT_IMPORTANT)) return 'high';
  if (furthest > 0) return 'medium';
  return 'low';
}

// The early lead a stored row asks for: the longest option that is not further
// out than its earliest reminder. Important rows from before the choice
// existed (a week ahead) read back as a week.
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
