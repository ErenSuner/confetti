// Backups out, backups in, and what a restore does to a list that already has
// things in it.

import { BackupFormatError, mergeBackup, parseBackup, serializeBackup } from '@/utils/backup';
import type { StoredBirthday } from '@/utils/birthdayStore';

const rows: StoredBirthday[] = [
  { id: 'a', name: 'Ada Lovelace', date: '1815-12-10', nudges: ['1_week', 'day_of'] },
  { id: 'b', name: 'Şükrü', date: '1000-03-05', nudges: ['day_of'] },
];

describe('serializeBackup / parseBackup', () => {
  it('still reads a backup made when the app was called Kindred', () => {
    const old = '{"format":"kindred-backup","version":1,"birthdays":[{"name":"Ada","date":"1990-08-03","importance":"high"}]}';
    expect(parseBackup(old)).toEqual([expect.objectContaining({ name: 'Ada', date: '1990-08-03', importance: 'high' })]);
  });

  it('round-trips names, dates and importance', () => {
    const text = serializeBackup(rows, new Date('2026-12-16T10:00:00Z'));
    expect(parseBackup(text)).toEqual([
      { name: 'Ada Lovelace', date: '1815-12-10', importance: 'high', early: '1_week' },
      { name: 'Şükrü', date: '1000-03-05', importance: 'low' },
    ]);
  });

  it('keeps how early an important birthday is reminded', () => {
    const text = serializeBackup([
      { id: 'c', name: 'Grace', date: '1906-12-09', nudges: ['3_weeks', '1_week', '3_days', 'day_start', 'day_of'] },
    ]);
    const [entry] = parseBackup(text);
    expect(entry).toEqual({ name: 'Grace', date: '1906-12-09', importance: 'high', early: '3_weeks' });
    const { rows: merged } = mergeBackup([], [entry], () => 'x');
    expect(merged[0].nudges).toEqual(['3_weeks', '1_week', '3_days', 'day_start', 'day_of']);
  });

  it('round-trips every pairing of importance and first reminder', () => {
    const all = [
      ['1_day', 'day_of'],
      ['1_month', 'not_important', 'day_of'],
      ['1_day', 'day_start', 'day_of'],
      ['day_start', 'day_of'],
    ].map((nudges, i) => ({ id: `${i}`, name: `P${i}`, date: '1990-02-01', nudges }));
    const { rows: merged } = mergeBackup([], parseBackup(serializeBackup(all)));
    expect(merged.map((r) => r.nudges)).toEqual(all.map((r) => r.nudges));
  });

  it('round-trips a per-person reminder time', () => {
    const text = serializeBackup([
      { id: 'c', name: 'Grace', date: '1906-12-09', nudges: ['3_days', 'day_of'], time: '18:30' },
    ]);
    const [entry] = parseBackup(text);
    expect(entry).toEqual({ name: 'Grace', date: '1906-12-09', importance: 'medium', time: '18:30' });
    const { rows: merged } = mergeBackup([], [entry], () => 'x');
    expect(merged[0].time).toBe('18:30');
  });

  it('reads a bare JSON export of the old table', () => {
    const exported = JSON.stringify([
      { id: 'uuid-1', user_id: 'u', name: 'Grace', date: '1906-12-09', nudges: ['3_days', 'day_of'] },
      { name: 'Linus', date: '1969-12-28T00:00:00+00:00', nudges: '{day_of}' },
    ]);
    expect(parseBackup(exported)).toEqual([
      { name: 'Grace', date: '1906-12-09', importance: 'medium' },
      { name: 'Linus', date: '1969-12-28', importance: 'low' },
    ]);
  });

  it('skips entries that cannot be used, and keeps the rest', () => {
    const text = JSON.stringify({ birthdays: [{ name: '', date: '1990-01-01' }, { name: 'Ok', date: '1990-02-01' }] });
    expect(parseBackup(text)).toEqual([{ name: 'Ok', date: '1990-02-01', importance: 'medium' }]);
  });

  it('refuses text that is not a backup', () => {
    expect(() => parseBackup('hello')).toThrow(BackupFormatError);
    expect(() => parseBackup('{"birthdays": []}')).toThrow(BackupFormatError);
    expect(() => parseBackup('{"something": 1}')).toThrow(BackupFormatError);
  });
});

describe('mergeBackup', () => {
  let n = 0;
  const makeId = () => `new-${++n}`;

  it('adds what is missing and leaves what is there alone', () => {
    const { rows: merged, added, skipped } = mergeBackup(
      rows,
      [
        { name: 'ada lovelace', date: '1815-12-10', importance: 'low' },
        { name: 'Grace', date: '1906-12-09', importance: 'medium' },
      ],
      makeId,
    );
    expect(added).toBe(1);
    expect(skipped).toBe(1);
    expect(merged).toHaveLength(3);
    expect(merged[0]).toBe(rows[0]);
    expect(merged[2]).toEqual({ id: 'new-1', name: 'Grace', date: '1906-12-09', nudges: ['3_days', 'day_of'] });
  });

  it('adds nothing the second time the same backup is restored', () => {
    const entries = parseBackup(serializeBackup(rows));
    const { added, skipped } = mergeBackup(rows, entries, makeId);
    expect(added).toBe(0);
    expect(skipped).toBe(2);
  });

  it('does not add one backup entry twice', () => {
    const { added } = mergeBackup(
      [],
      [
        { name: 'Grace', date: '1906-12-09', importance: 'medium' },
        { name: 'Grace', date: '1906-12-09', importance: 'medium' },
      ],
      makeId,
    );
    expect(added).toBe(1);
  });
});
