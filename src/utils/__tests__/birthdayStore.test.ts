// The phone's own storage, and the one-time move off the old server cache.

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  LEGACY_CACHE_PREFIX,
  STORE_KEY,
  StoreReadError,
  isValidStoredDate,
  loadBirthdays,
  sanitizeRow,
  saveBirthdays,
} from '@/utils/birthdayStore';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('isValidStoredDate', () => {
  it('accepts real dates, with or without a year', () => {
    expect(isValidStoredDate('1990-08-03')).toBe(true);
    expect(isValidStoredDate('1000-02-29')).toBe(true);
  });

  it('rejects dates that cannot happen', () => {
    expect(isValidStoredDate('1990-02-30')).toBe(false);
    expect(isValidStoredDate('1990-13-01')).toBe(false);
    expect(isValidStoredDate('1990-04-31')).toBe(false);
    expect(isValidStoredDate('3 August')).toBe(false);
    expect(isValidStoredDate(19900803)).toBe(false);
  });
});

describe('sanitizeRow', () => {
  it('drops rows without a name or a valid date', () => {
    expect(sanitizeRow({ id: 'a', name: '  ', date: '1990-08-03', nudges: [] })).toBeNull();
    expect(sanitizeRow({ id: 'a', name: 'Ada', date: 'soon', nudges: [] })).toBeNull();
    expect(sanitizeRow(null)).toBeNull();
  });

  it('gives a row without an id a fresh one, and trims the name', () => {
    const row = sanitizeRow({ name: ' Ada ', date: '1990-08-03' });
    expect(row?.name).toBe('Ada');
    expect(row?.id).toBeTruthy();
    expect(row?.nudges).toEqual([]);
  });
});

describe('loadBirthdays', () => {
  it('reads back what was saved', async () => {
    const rows = [{ id: 'a', name: 'Ada', date: '1990-08-03', nudges: ['day_of'] }];
    await saveBirthdays(rows);
    expect(await loadBirthdays()).toEqual(rows);
  });

  it('is empty on a fresh install', async () => {
    expect(await loadBirthdays()).toEqual([]);
  });

  it('refuses an unreadable list instead of treating it as empty, and keeps a copy', async () => {
    await AsyncStorage.setItem(STORE_KEY, '{not json');
    await expect(loadBirthdays()).rejects.toBeInstanceOf(StoreReadError);
    const keys = await AsyncStorage.getAllKeys();
    expect(keys.some((k) => k.startsWith(`${STORE_KEY}.unreadable.`))).toBe(true);
  });

  it('brings the newest offline copy of the old server table across, then removes the old keys', async () => {
    const older = { savedAt: 1, rows: [{ id: 'x', name: 'Old', date: '1980-01-01', nudges: ['day_of'] }] };
    const newer = {
      savedAt: 2,
      rows: [
        { id: 'a', name: 'Ada', date: '1990-08-03', nudges: ['1_week', 'day_of'] },
        { id: 'b', name: 'Grace', date: '1000-12-09', nudges: ['day_of'] },
      ],
    };
    await AsyncStorage.setItem(`${LEGACY_CACHE_PREFIX}user-1`, JSON.stringify(older));
    await AsyncStorage.setItem(`${LEGACY_CACHE_PREFIX}user-2`, JSON.stringify(newer));
    await AsyncStorage.setItem('sb-project-auth-token', '{"access_token":"…"}');

    const rows = await loadBirthdays();
    expect(rows.map((r) => r.name)).toEqual(['Ada', 'Grace']);

    const keys = await AsyncStorage.getAllKeys();
    expect(keys).toContain(STORE_KEY);
    expect(keys.some((k) => k.startsWith(LEGACY_CACHE_PREFIX))).toBe(false);
    expect(keys).not.toContain('sb-project-auth-token');

    // Second launch reads the new document, not the (now gone) old cache.
    expect((await loadBirthdays()).map((r) => r.name)).toEqual(['Ada', 'Grace']);
  });

  it('does not bring the old cache back once the new list exists, even when emptied', async () => {
    await saveBirthdays([]);
    await AsyncStorage.setItem(
      `${LEGACY_CACHE_PREFIX}user-1`,
      JSON.stringify({ savedAt: 1, rows: [{ id: 'a', name: 'Ada', date: '1990-08-03', nudges: [] }] }),
    );
    expect(await loadBirthdays()).toEqual([]);
  });
});
