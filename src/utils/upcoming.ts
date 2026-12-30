import type { StoredBirthday } from '@/utils/birthdayStore';
import { getNextOccurrence } from '@/utils/dates';
import { importanceFromNudges } from '@/utils/importance';
import { YEARLY } from '@/utils/recurrence';

// The next few birthdays, soonest first, from the rows as stored.
//
// The screens get this from BirthdaysContext. The home screen widget runs
// without the app's providers, so it starts from the stored rows and needs the
// same countdown worked out the same way.
export type Upcoming = {
  id: string;
  name: string;
  date: Date;
  daysAway: number;
  turningAge?: number;
  important?: boolean;
};

export function upcomingBirthdays(rows: StoredBirthday[], count: number): Upcoming[] {
  return rows
    .map((row) => {
      const { date, daysAway, turningAge } = getNextOccurrence(row.date, YEARLY, true);
      const important = importanceFromNudges(row.nudges) === 'high';
      return { id: row.id, name: row.name, date, daysAway, turningAge, important };
    })
    // Ties broken by name, so two on the same day keep a stable order.
    .sort((a, b) => a.daysAway - b.daysAway || a.name.localeCompare(b.name))
    .slice(0, count);
}
