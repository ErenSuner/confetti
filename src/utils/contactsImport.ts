import { Platform } from 'react-native';
import * as Contacts from 'expo-contacts';
import type { BackupEntry } from '@/utils/backup';
import { isValidStoredDate } from '@/utils/birthdayStore';
import { SKIPPED_YEAR } from '@/utils/dates';
import { DEFAULT_IMPORTANCE } from '@/utils/importance';
import { DEFAULT_REMINDER_TIME, serializeTimeOfDay } from '@/utils/reminderTime';

export class ContactsPermissionError extends Error {
  constructor() {
    super('Contacts permission was not granted.');
    this.name = 'ContactsPermissionError';
  }
}

export type ContactLike = {
  name?: string;
  firstName?: string;
  lastName?: string;
  // In expo-contacts, `month` is 0-indexed (0 = January .. 11 = December).
  birthday?: { day?: number; month?: number; year?: number };
};

// Extracts valid birthday entries from raw device contacts without touching
// storage. Contacts with no name or no valid Gregorian day/month are skipped.
export function entriesFromContacts(contacts: ContactLike[]): BackupEntry[] {
  const entries: BackupEntry[] = [];
  const defaultTime = serializeTimeOfDay(DEFAULT_REMINDER_TIME);

  for (const contact of contacts) {
    const bday = contact.birthday;
    if (!bday || typeof bday.day !== 'number' || typeof bday.month !== 'number') continue;

    const rawName =
      contact.name?.trim() ||
      [contact.firstName?.trim(), contact.lastName?.trim()].filter(Boolean).join(' ').trim();
    if (!rawName) continue;

    const month = bday.month + 1;
    const day = bday.day;
    const currentYear = new Date().getFullYear();
    const year =
      typeof bday.year === 'number' && bday.year > SKIPPED_YEAR && bday.year <= currentYear + 1
        ? bday.year
        : SKIPPED_YEAR;

    const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (!isValidStoredDate(date)) continue;

    entries.push({
      name: rawName,
      date,
      importance: DEFAULT_IMPORTANCE,
      time: defaultTime,
    });
  }

  return entries;
}

// Reads contacts on the device (on demand only) and returns the birthday
// entries found. Never sends anything off the phone.
export async function readContactBirthdays(): Promise<BackupEntry[]> {
  if (Platform.OS === 'web') return [];

  const { status } = await Contacts.requestPermissionsAsync();
  if (status !== 'granted') throw new ContactsPermissionError();

  const { data } = await Contacts.getContactsAsync({
    fields: [
      Contacts.Fields.Name,
      Contacts.Fields.FirstName,
      Contacts.Fields.LastName,
      Contacts.Fields.Birthday,
    ],
  });

  return entriesFromContacts(data);
}
