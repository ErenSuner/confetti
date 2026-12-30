// The stored reminder time: written as "HH:MM", read back leniently.

import {
  DEFAULT_REMINDER_TIME,
  formatTimeOfDay,
  isMidnight,
  parseTimeOfDay,
  serializeTimeOfDay,
} from '@/utils/reminderTime';

it('round-trips a time through its stored form', () => {
  for (const time of [
    { hour: 0, minute: 0 },
    { hour: 9, minute: 5 },
    { hour: 23, minute: 55 },
  ]) {
    expect(parseTimeOfDay(serializeTimeOfDay(time))).toEqual(time);
  }
});

it('pads both parts', () => {
  expect(formatTimeOfDay({ hour: 7, minute: 5 })).toBe('07:05');
});

it('falls back to 09:00 for anything that is not a time', () => {
  for (const raw of [null, undefined, '', 'nine', '24:00', '12:60', '9', '-1:00']) {
    expect(parseTimeOfDay(raw)).toEqual(DEFAULT_REMINDER_TIME);
  }
  expect(DEFAULT_REMINDER_TIME).toEqual({ hour: 9, minute: 0 });
});

it('knows midnight', () => {
  expect(isMidnight({ hour: 0, minute: 0 })).toBe(true);
  expect(isMidnight({ hour: 0, minute: 5 })).toBe(false);
});
