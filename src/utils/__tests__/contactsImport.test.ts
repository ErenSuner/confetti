import * as Contacts from 'expo-contacts';
import {
  ContactsPermissionError,
  entriesFromContacts,
  readContactBirthdays,
} from '@/utils/contactsImport';

describe('entriesFromContacts', () => {
  it('converts 0-indexed contact months to YYYY-MM-DD and defaults reminder time to 09:00', () => {
    const entries = entriesFromContacts([
      {
        name: 'Ada Lovelace',
        // month 11 in expo-contacts is December
        birthday: { day: 10, month: 11, year: 1815 },
      },
      {
        firstName: 'Şükrü',
        lastName: 'Kılıç',
        // month 2 in expo-contacts is March; no year -> SKIPPED_YEAR (1000)
        birthday: { day: 5, month: 2 },
      },
    ]);

    expect(entries).toEqual([
      { name: 'Ada Lovelace', date: '1815-12-10', importance: 'medium', time: '09:00' },
      { name: 'Şükrü Kılıç', date: '1000-03-05', importance: 'medium', time: '09:00' },
    ]);
  });

  it('skips contacts without a name or without a valid birthday', () => {
    const entries = entriesFromContacts([
      { name: 'No Birthday' },
      { name: '   ', birthday: { day: 1, month: 0 } },
      { name: 'Invalid Date', birthday: { day: 31, month: 1 } }, // 31 Feb
      { name: 'Leap Day', birthday: { day: 29, month: 1 } }, // 29 Feb with skipped year is valid
    ]);

    expect(entries).toEqual([
      { name: 'Leap Day', date: '1000-02-29', importance: 'medium', time: '09:00' },
    ]);
  });
});

describe('readContactBirthdays', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('throws ContactsPermissionError when permission is denied', async () => {
    (Contacts.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({ status: 'denied' });
    await expect(readContactBirthdays()).rejects.toThrow(ContactsPermissionError);
  });

  it('requests birthday fields and returns parsed entries', async () => {
    (Contacts.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({ status: 'granted' });
    (Contacts.getContactsAsync as jest.Mock).mockResolvedValueOnce({
      data: [{ name: 'Grace Hopper', birthday: { day: 9, month: 11, year: 1906 } }],
    });

    const entries = await readContactBirthdays();
    expect(entries).toEqual([
      { name: 'Grace Hopper', date: '1906-12-09', importance: 'medium', time: '09:00' },
    ]);
  });
});
