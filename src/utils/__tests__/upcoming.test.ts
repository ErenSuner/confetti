// The widget's list: soonest first, counted the same way as the screens.

import { upcomingBirthdays } from '@/utils/upcoming';
import type { StoredBirthday } from '@/utils/birthdayStore';

const row = (id: string, name: string, date: string): StoredBirthday => ({ id, name, date, nudges: ['day_of'] });

beforeAll(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 6, 15)); // 15 July 2026
});

afterAll(() => {
  jest.useRealTimers();
});

it('orders by days away and keeps only as many as asked', () => {
  const list = upcomingBirthdays(
    [row('a', 'Ada', '1990-12-01'), row('b', 'Ben', '1990-07-20'), row('c', 'Cem', '1990-07-15')],
    2,
  );
  expect(list.map((b) => [b.name, b.daysAway])).toEqual([
    ['Cem', 0],
    ['Ben', 5],
  ]);
});

it('counts the age only when the year is known', () => {
  const [known, skipped] = upcomingBirthdays([row('a', 'Ada', '1990-07-20'), row('b', 'Ben', '1000-07-21')], 2);
  expect(known.turningAge).toBe(36);
  expect(skipped.turningAge).toBeUndefined();
});

it('breaks a tie by name', () => {
  const list = upcomingBirthdays([row('a', 'Zeki', '1990-08-01'), row('b', 'Ada', '1991-08-01')], 2);
  expect(list.map((b) => b.name)).toEqual(['Ada', 'Zeki']);
});
