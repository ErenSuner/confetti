// What a calendar export writes, and how it exports into the phone's calendar.

import { Platform } from 'react-native';
import * as Calendar from 'expo-calendar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CALENDAR_ID_KEY,
  calendarEventsFor,
  exportToCalendar,
  hasExportedCalendar,
  removeFromCalendar,
} from '@/utils/calendarExport';
import type { SimpleBirthday } from '@/data/mock';
import { getNextOccurrence } from '@/utils/dates';
import { YEARLY } from '@/utils/recurrence';
import i18n from '@/lib/i18n';

jest.mock('expo-calendar', () => ({
  EntityTypes: { EVENT: 'event' },
  Frequency: { YEARLY: 'yearly' },
  CalendarAccessLevel: { OWNER: 'owner' },
  SourceType: { LOCAL: 'local' },
  requestCalendarPermissionsAsync: jest.fn(),
  getCalendarPermissionsAsync: jest.fn(),
  getCalendarsAsync: jest.fn(),
  getDefaultCalendarAsync: jest.fn(),
  createCalendarAsync: jest.fn(),
  deleteCalendarAsync: jest.fn(),
  createEventAsync: jest.fn(),
  deleteEventAsync: jest.fn(),
}));

const TODAY = new Date(2026, 6, 15); // 15 July 2026

function birthday(id: string, name: string, originalDate: string): SimpleBirthday {
  const { formattedDate, daysAway, turningAge } = getNextOccurrence(originalDate, YEARLY, true);
  return { id, name, originalDate, importance: 'low', date: formattedDate, daysAway, turningAge };
}

beforeAll(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(TODAY);
  await i18n.changeLanguage('en');
});

afterAll(() => {
  jest.useRealTimers();
});

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  (Calendar.requestCalendarPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
  (Calendar.getCalendarPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
});

const utcDay = (d: Date) => [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours()];

it('writes one all-day event on the next occurrence, at midnight UTC', () => {
  const [event] = calendarEventsFor([birthday('b1', 'Ada', '1990-08-03')]);
  expect(utcDay(event.startDate)).toEqual([2026, 8, 3, 0]);
  expect(utcDay(event.endDate)).toEqual([2026, 8, 4, 0]);
  expect(event.title).toContain('Ada');
});

it('starts a birthday that has passed this year on next year’s date', () => {
  const [event] = calendarEventsFor([birthday('b1', 'Ada', '1990-03-01')]);
  expect(utcDay(event.startDate)).toEqual([2027, 3, 1, 0]);
});

it('notes the birth year only when it is known', () => {
  const [known, skipped] = calendarEventsFor([birthday('b1', 'Ada', '1990-08-03'), birthday('b2', 'Sam', '1000-08-03')]);
  expect(known.notes).toContain('1990');
  expect(skipped.notes).toBe('');
});

it('puts a 29 February birthday on the 28th in a common year', () => {
  const [event] = calendarEventsFor([birthday('b1', 'Wren', '2000-02-29')]);
  expect(utcDay(event.startDate)).toEqual([2027, 2, 28, 0]);
});

describe('exportToCalendar & removeFromCalendar on Android', () => {
  const origOS = Platform.OS;
  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  });
  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: origOS, configurable: true });
  });

  it.each(['Birthleaf', 'Kindred'])('does not take its own left-over calendar "%s" for the phone\'s', async (title) => {
    (Calendar.getCalendarsAsync as jest.Mock).mockResolvedValue([
      {
        id: 'own-1',
        title,
        allowsModifications: true,
        isVisible: true,
        source: { isLocalAccount: true, name: title, type: 'LOCAL' },
      },
    ]);
    (Calendar.createCalendarAsync as jest.Mock).mockResolvedValueOnce('new-1');
    (Calendar.createEventAsync as jest.Mock).mockResolvedValue('ev-1');

    await exportToCalendar([birthday('b1', 'Ada', '1990-08-03')]);

    expect(Calendar.createCalendarAsync).toHaveBeenCalledWith(expect.objectContaining({ title: 'Birthleaf' }));
    expect((Calendar.createEventAsync as jest.Mock).mock.calls.at(-1)[0]).toBe('new-1');

    await removeFromCalendar();
    (Calendar.createCalendarAsync as jest.Mock).mockClear();
    (Calendar.createEventAsync as jest.Mock).mockClear();
    (Calendar.deleteCalendarAsync as jest.Mock).mockClear();
  });

  it('writes into the primary visible Google calendar instead of creating a hidden local one', async () => {
    (Calendar.getCalendarsAsync as jest.Mock).mockResolvedValue([
      {
        id: 'local-1',
        title: 'Kindred',
        allowsModifications: true,
        isVisible: true,
        source: { isLocalAccount: true, name: 'Kindred', type: 'LOCAL' },
      },
      {
        id: 'google-primary',
        title: 'user@gmail.com',
        isPrimary: true,
        isVisible: true,
        allowsModifications: true,
        source: { isLocalAccount: false, name: 'user@gmail.com', type: 'com.google' },
      },
    ]);
    await AsyncStorage.setItem(CALENDAR_ID_KEY, 'local-1');
    let nextId = 1;
    (Calendar.createEventAsync as jest.Mock).mockImplementation(async () => `ev-${nextId++}`);

    const count = await exportToCalendar([
      birthday('b1', 'Ada', '1990-08-03'),
      birthday('b2', 'Grace', '1906-12-09'),
    ]);

    expect(count).toBe(2);
    expect(Calendar.deleteCalendarAsync).toHaveBeenCalledWith('local-1');
    expect(Calendar.createCalendarAsync).not.toHaveBeenCalled();
    expect(Calendar.createEventAsync).toHaveBeenCalledTimes(2);
    expect((Calendar.createEventAsync as jest.Mock).mock.calls[0][0]).toBe('google-primary');
    // `alarms` must be omitted on Android to avoid Expo's HAS_ALARM Boolean cast bug.
    expect((Calendar.createEventAsync as jest.Mock).mock.calls[0][1]).not.toHaveProperty('alarms');
    expect(await hasExportedCalendar()).toBe(true);

    await removeFromCalendar();
    expect(Calendar.deleteEventAsync).toHaveBeenCalledWith('ev-1');
    expect(Calendar.deleteEventAsync).toHaveBeenCalledWith('ev-2');
    expect(await hasExportedCalendar()).toBe(false);
  });
});
