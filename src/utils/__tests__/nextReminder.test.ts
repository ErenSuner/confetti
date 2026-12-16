// What the form and the home screen promise: when the phone will next speak up
// about a birthday. It has to agree with the yearly slots the scheduler books.

import { nextReminderAt } from '@/utils/notifications';

const at = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h, 0, 0, 0);
const parts = (date: Date | null) =>
  date && [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours()];

beforeAll(() => {
  jest.useFakeTimers();
});

afterAll(() => {
  jest.useRealTimers();
});

it('is the early warning when that is still ahead', () => {
  const now = at(2026, 7, 15, 12);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('1990-08-03', 'high', now))).toEqual([2026, 7, 27, 9]);
  expect(parts(nextReminderAt('1990-08-03', 'medium', now))).toEqual([2026, 7, 31, 9]);
});

it('is the morning of the day when the warning has passed or there is none', () => {
  const now = at(2026, 7, 30, 12);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('1990-08-03', 'high', now))).toEqual([2026, 8, 3, 9]);
  expect(parts(nextReminderAt('1990-08-03', 'low', now))).toEqual([2026, 8, 3, 9]);
});

it('moves to next year once the day itself has been announced', () => {
  const now = at(2026, 8, 3, 10);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('1990-08-03', 'low', now))).toEqual([2027, 8, 3, 9]);
  expect(parts(nextReminderAt('1990-08-03', 'high', now))).toEqual([2027, 7, 27, 9]);
});

it('crosses the new year for an early-January birthday', () => {
  const now = at(2026, 12, 20, 12);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('1000-01-03', 'high', now))).toEqual([2026, 12, 27, 9]);
});

it('announces a 29 February birthday on the 28th, as the schedule does', () => {
  const now = at(2026, 2, 1, 12);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('2000-02-29', 'low', now))).toEqual([2026, 2, 28, 9]);
});
