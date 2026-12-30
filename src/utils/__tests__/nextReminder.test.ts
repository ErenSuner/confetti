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
  const now = at(2026, 8, 1, 12);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('1990-08-03', 'medium', now))).toEqual([2026, 8, 3, 9]);
  expect(parts(nextReminderAt('1990-08-03', 'low', now))).toEqual([2026, 8, 3, 9]);
});

it('is the first minute of the day for an important birthday once the warnings have passed', () => {
  const now = at(2026, 8, 1, 12);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('1990-08-03', 'high', now))).toEqual([2026, 8, 3, 0]);
});

it('walks an important birthday through every warning it gets', () => {
  // Three weeks, one week, three days.
  expect(parts(nextReminderAt('1990-08-03', 'high', at(2026, 7, 1, 12)))).toEqual([2026, 7, 13, 9]);
  expect(parts(nextReminderAt('1990-08-03', 'high', at(2026, 7, 14, 12)))).toEqual([2026, 7, 27, 9]);
  expect(parts(nextReminderAt('1990-08-03', 'high', at(2026, 7, 28, 12)))).toEqual([2026, 7, 31, 9]);
  // After 00:00 on the day, the morning one is still to come.
  expect(parts(nextReminderAt('1990-08-03', 'high', at(2026, 8, 3, 1)))).toEqual([2026, 8, 3, 9]);
});

it('uses the chosen early lead', () => {
  const now = at(2026, 6, 1, 12);
  expect(parts(nextReminderAt('1990-08-03', 'high', now, '1_month'))).toEqual([2026, 7, 4, 9]);
  expect(parts(nextReminderAt('1990-08-03', 'high', now, '2_weeks'))).toEqual([2026, 7, 20, 9]);
  expect(parts(nextReminderAt('1990-08-03', 'high', now, '1_week'))).toEqual([2026, 7, 27, 9]);
});

it('moves to next year once the day itself has been announced', () => {
  const now = at(2026, 8, 3, 10);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('1990-08-03', 'low', now))).toEqual([2027, 8, 3, 9]);
  expect(parts(nextReminderAt('1990-08-03', 'high', now))).toEqual([2027, 7, 13, 9]);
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

it('arrives at the chosen time, minutes included', () => {
  const now = at(2026, 7, 15, 12);
  jest.setSystemTime(now);
  const next = nextReminderAt('1990-08-03', 'low', now, undefined, { hour: 20, minute: 30 });
  expect(parts(next)).toEqual([2026, 8, 3, 20]);
  expect(next?.getMinutes()).toBe(30);
});

it('at a 00:00 setting, the day-of reminder is the midnight the day begins with', () => {
  // 00:00 on 3 August is the moment 2 August turns into the birthday.
  const now = at(2026, 8, 2, 12);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('1990-08-03', 'low', now, undefined, { hour: 0, minute: 0 }))).toEqual([2026, 8, 3, 0]);
});

it('at a 00:00 setting, promises the early reminder for the morning', () => {
  const now = at(2026, 7, 15, 12);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('1990-08-03', 'medium', now, '3_days', { hour: 0, minute: 0 }))).toEqual([2026, 7, 31, 9]);
});

it('keeps the important 00:00 reminder even when the chosen time is later', () => {
  const now = at(2026, 8, 2, 12);
  jest.setSystemTime(now);
  expect(parts(nextReminderAt('1990-08-03', 'high', now, undefined, { hour: 18, minute: 0 }))).toEqual([2026, 8, 3, 0]);
});
