import { Platform } from 'react-native';
import * as Calendar from 'expo-calendar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SimpleBirthday } from '@/data/mock';
import { SKIPPED_YEAR, nextOccurrenceDate } from '@/utils/dates';
import i18n from '@/lib/i18n';

// Copying the list into the phone's own calendar.
//
// Android's Google Calendar hides third-party ACCOUNT_TYPE_LOCAL calendars, and
// iOS CalDAV sources (Gmail, Exchange) reject creating new sub-calendars via
// EventKit. Instead of creating a hidden calendar that never appears in the
// user's calendar app, we write the recurring birthday events directly into the
// phone's primary writable calendar (falling back to a local Birthleaf calendar
// only when the device has no writable calendar at all), and record the exact
// event IDs so updating or removing touches only the app's own events.
//
// The events carry no alarms. The app already reminds; a calendar alarm on top
// would make every reminder arrive twice.

// Legacy key from when a separate local calendar was always created.
export const CALENDAR_ID_KEY = '@calendar_export_id';
export const CALENDAR_EXPORT_STATE_KEY = '@calendar_export_v2';

const CALENDAR_TITLE = 'Birthleaf';
// The app was called Kindred: calendars it made under that name are still its own.
const OWN_CALENDAR_TITLES = [CALENDAR_TITLE, 'Kindred'];
const CALENDAR_COLOR = '#D7312E';

type StoredExportState = {
  calendarId: string;
  createdCalendar: boolean;
  eventIds: string[];
};

export class CalendarPermissionError extends Error {
  constructor() {
    super('Calendar permission was not granted.');
    this.name = 'CalendarPermissionError';
  }
}

export type CalendarEvent = {
  title: string;
  notes: string;
  // All-day, written at midnight UTC, which is how both platforms read an
  // all-day event. A local midnight would drift a day either side of UTC.
  startDate: Date;
  endDate: Date;
};

// What goes into the calendar, worked out without touching it.
//
// Each birthday becomes one all-day event on its next occurrence, repeating
// yearly from there. A 29 February birthday is written on the date the app
// itself uses for it: the 29th in a leap year, the 28th otherwise.
export function calendarEventsFor(birthdays: SimpleBirthday[]): CalendarEvent[] {
  return birthdays.map((b) => {
    const next = nextOccurrenceDate(b.originalDate);
    const year = Number(b.originalDate.slice(0, 4));
    return {
      title: i18n.t('calendar_event_title', { name: b.name }),
      notes: year > SKIPPED_YEAR ? i18n.t('calendar_event_notes', { year }) : '',
      startDate: new Date(Date.UTC(next.getFullYear(), next.getMonth(), next.getDate())),
      endDate: new Date(Date.UTC(next.getFullYear(), next.getMonth(), next.getDate() + 1)),
    };
  });
}

async function ensurePermission() {
  const { granted } = await Calendar.requestCalendarPermissionsAsync();
  if (!granted) throw new CalendarPermissionError();
}

function parseExportState(raw: string | null): StoredExportState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredExportState>;
    if (!parsed || typeof parsed.calendarId !== 'string' || !Array.isArray(parsed.eventIds)) return null;
    return {
      calendarId: parsed.calendarId,
      createdCalendar: Boolean(parsed.createdCalendar),
      eventIds: parsed.eventIds.filter((id): id is string => typeof id === 'string' && id.length > 0),
    };
  } catch {
    return null;
  }
}

function isOwnLocalCalendar(cal: Calendar.Calendar): boolean {
  return OWN_CALENDAR_TITLES.includes(cal.title) && Boolean(cal.source?.isLocalAccount);
}

function calendarScore(cal: Calendar.Calendar): number {
  const visible = cal.isVisible !== false;
  // The phone's own calendar first ("My calendar" on Samsung): what is
  // written there stays on the phone, like the rest of the app. An account
  // calendar (Google) would sync the list to that account's server.
  if (cal.isPrimary && visible && cal.source?.isLocalAccount) return 110;
  if (cal.isPrimary && visible) return 100;
  if (cal.isPrimary) return 80;
  if (visible && cal.source?.type === 'com.google') return 60;
  if (visible && !cal.source?.isLocalAccount) return 40;
  if (visible) return 20;
  return 10;
}

async function safeIgnore(fn: () => unknown): Promise<void> {
  try {
    await fn();
  } catch {
    // Already removed by the user in the phone's calendar app.
  }
}

async function createFallbackCalendar(calendars: Calendar.Calendar[]): Promise<string> {
  if (Platform.OS === 'ios') {
    let fallback: Calendar.Calendar | null = null;
    try {
      fallback = await Calendar.getDefaultCalendarAsync();
    } catch {
      fallback = null;
    }
    const source =
      fallback?.source ??
      calendars.find((c) => c.source?.type === Calendar.SourceType.LOCAL)?.source ??
      calendars[0]?.source;
    return Calendar.createCalendarAsync({
      title: CALENDAR_TITLE,
      color: CALENDAR_COLOR,
      entityType: Calendar.EntityTypes.EVENT,
      ...(source?.id ? { sourceId: source.id } : {}),
      ...(source ? { source } : {}),
      name: CALENDAR_TITLE,
      ownerAccount: 'personal',
      accessLevel: Calendar.CalendarAccessLevel.OWNER,
    });
  }
  return Calendar.createCalendarAsync({
    title: CALENDAR_TITLE,
    color: CALENDAR_COLOR,
    entityType: Calendar.EntityTypes.EVENT,
    source: { isLocalAccount: true, name: CALENDAR_TITLE, type: 'LOCAL' } as Calendar.Source,
    name: CALENDAR_TITLE,
    ownerAccount: 'personal',
    accessLevel: Calendar.CalendarAccessLevel.OWNER,
    isVisible: true,
    isSynced: true,
  });
}

async function pickTargetCalendar(): Promise<{ id: string; created: boolean }> {
  if (Platform.OS === 'ios') {
    try {
      const def = await Calendar.getDefaultCalendarAsync();
      if (def?.id && def.allowsModifications !== false) {
        return { id: def.id, created: false };
      }
    } catch {
      // Fall through to scanning calendars.
    }
  }

  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const writable = calendars
    .filter((cal) => cal.allowsModifications !== false && !isOwnLocalCalendar(cal))
    .sort((a, b) => calendarScore(b) - calendarScore(a));

  if (writable.length > 0) {
    return { id: writable[0].id, created: false };
  }

  const createdId = await createFallbackCalendar(calendars);
  return { id: createdId, created: true };
}

async function cleanupPreviousExport(): Promise<void> {
  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const existingCalIds = new Set(calendars.map((c) => c.id));

  const legacyId = await AsyncStorage.getItem(CALENDAR_ID_KEY);
  if (legacyId) {
    if (existingCalIds.has(legacyId)) {
      await safeIgnore(() => Calendar.deleteCalendarAsync(legacyId));
    }
    await AsyncStorage.removeItem(CALENDAR_ID_KEY);
  }

  const state = parseExportState(await AsyncStorage.getItem(CALENDAR_EXPORT_STATE_KEY));
  if (state) {
    if (state.createdCalendar) {
      if (existingCalIds.has(state.calendarId)) {
        await safeIgnore(() => Calendar.deleteCalendarAsync(state.calendarId));
      }
    } else {
      for (const eventId of state.eventIds) {
        await safeIgnore(() => Calendar.deleteEventAsync(eventId));
      }
    }
    await AsyncStorage.removeItem(CALENDAR_EXPORT_STATE_KEY);
  }
}

// Whether an earlier export is still present on the phone. Asks for nothing:
// without permission the answer is simply no.
export async function hasExportedCalendar(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const { granted } = await Calendar.getCalendarPermissionsAsync();
    if (!granted) return false;
    const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
    const existingCalIds = new Set(calendars.map((c) => c.id));

    const state = parseExportState(await AsyncStorage.getItem(CALENDAR_EXPORT_STATE_KEY));
    if (state && existingCalIds.has(state.calendarId) && (state.createdCalendar || state.eventIds.length > 0)) {
      return true;
    }

    const legacyId = await AsyncStorage.getItem(CALENDAR_ID_KEY);
    if (legacyId && existingCalIds.has(legacyId)) return true;

    return false;
  } catch {
    return false;
  }
}

// Writes the whole list into the phone's calendar, replacing what an earlier
// export put there. Returns how many birthdays were written.
export async function exportToCalendar(birthdays: SimpleBirthday[]): Promise<number> {
  await ensurePermission();
  await cleanupPreviousExport();

  if (birthdays.length === 0) return 0;

  const target = await pickTargetCalendar();
  const eventIds: string[] = [];

  try {
    for (const event of calendarEventsFor(birthdays)) {
      const eventId = await Calendar.createEventAsync(target.id, {
        title: event.title,
        notes: event.notes,
        startDate: event.startDate,
        endDate: event.endDate,
        allDay: true,
        timeZone: 'UTC',
        // Omitted on Android: passing `alarms: []` triggers a bug in
        // expo-calendar's Android CalendarModule that writes a Boolean `true`
        // into the integer HAS_ALARM column even when the array is empty.
        ...(Platform.OS === 'ios' ? { alarms: [] } : {}),
        recurrenceRule: { frequency: Calendar.Frequency.YEARLY },
      });
      eventIds.push(eventId);
    }
  } finally {
    if (target.created || eventIds.length > 0) {
      const state: StoredExportState = {
        calendarId: target.id,
        createdCalendar: target.created,
        eventIds,
      };
      await AsyncStorage.setItem(CALENDAR_EXPORT_STATE_KEY, JSON.stringify(state));
    }
  }

  return eventIds.length;
}

// Removes every event (or fallback calendar) the app previously exported, and
// nothing else.
export async function removeFromCalendar(): Promise<void> {
  await ensurePermission();
  await cleanupPreviousExport();
}
