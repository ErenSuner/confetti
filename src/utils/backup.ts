import { isValidStoredDate, newId, type StoredBirthday } from '@/utils/birthdayStore';
import {
  DEFAULT_EARLY_LEAD,
  DEFAULT_IMPORTANCE,
  IMPORTANCE_ORDER,
  earlyLeadFromNudges,
  importanceFromNudges,
  isEarlyLead,
  nudgesForImportance,
  type EarlyLead,
  type Importance,
} from '@/utils/importance';
import { normalizeForSearch } from '@/utils/search';
import { parseOptionalTimeOfDay, serializeTimeOfDay } from '@/utils/reminderTime';

// Backups, as plain text.
//
// Everything lives on one phone, so a lost phone is a lost list unless a copy
// was kept somewhere else. A backup is a JSON document the owner shares to
// wherever they like — Notes, an email to themselves, a drive — and pastes
// back in to restore. Text rather than a file so it needs no file access and
// survives any app it is pasted through.

export const BACKUP_FORMAT = 'birthleaf-backup';

// `early` is how early the first reminder comes. It is always written for
// important birthdays, and for the others only when it is not the usual three
// days. `time` is the birthday's own reminder time, "HH:MM".
export type BackupEntry = {
  name: string;
  date: string;
  importance: Importance;
  early?: EarlyLead;
  time?: string;
};

export type BackupDocument = {
  format: typeof BACKUP_FORMAT;
  version: 1;
  exportedAt: string;
  birthdays: BackupEntry[];
};

export class BackupFormatError extends Error {
  constructor() {
    super('Not a Birthleaf backup');
    this.name = 'BackupFormatError';
  }
}

// Importance rather than raw nudges, so a backup reads as what the owner chose
// and does not depend on how reminders happen to be stored.
export function serializeBackup(rows: StoredBirthday[], now: Date = new Date()): string {
  const doc: BackupDocument = {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: now.toISOString(),
    birthdays: rows.map((row) => {
      const importance = importanceFromNudges(row.nudges);
      const early = earlyLeadFromNudges(row.nudges);
      return {
        name: row.name,
        date: row.date,
        importance,
        ...(writesEarly(importance, early) && { early }),
        ...(row.time && { time: row.time }),
      };
    }),
  };
  return JSON.stringify(doc, null, 2);
}

function writesEarly(importance: Importance, early: EarlyLead): boolean {
  return importance === 'high' || (importance === 'medium' && early !== DEFAULT_EARLY_LEAD);
}

function entryFrom(raw: unknown): BackupEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;

  const name = typeof item.name === 'string' ? item.name.trim() : '';
  // A database export may carry a timestamp after the date.
  const date = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
  if (!name || !isValidStoredDate(date)) return null;

  // Postgres arrays come out of a CSV-ish export as '{day_of,3_days}'.
  const nudges = Array.isArray(item.nudges)
    ? item.nudges
    : typeof item.nudges === 'string'
      ? item.nudges.replace(/[{}"]/g, '').split(',')
      : null;

  let importance: Importance = DEFAULT_IMPORTANCE;
  if (typeof item.importance === 'string' && IMPORTANCE_ORDER.includes(item.importance as Importance)) {
    importance = item.importance as Importance;
  } else if (nudges) {
    importance = importanceFromNudges(nudges);
  }

  const parsedTime = parseOptionalTimeOfDay(item.time);
  const withTime = parsedTime ? { time: serializeTimeOfDay(parsedTime) } : {};

  // A backup from before the choice existed meant a week ahead for an
  // important birthday and three days for the rest.
  const early = isEarlyLead(item.early)
    ? item.early
    : nudges
      ? earlyLeadFromNudges(nudges)
      : importance === 'high'
        ? '1_week'
        : DEFAULT_EARLY_LEAD;
  return { name, date, importance, ...(writesEarly(importance, early) && { early }), ...withTime };
}

// The birthdays in a pasted backup.
//
// Accepts a Birthleaf backup, and also a bare list of rows with `name` and
// `date` — which is what a JSON export of the old `simple_birthdays` table
// looks like — so the list that lived on the server can be brought across by
// hand too. Throws BackupFormatError when nothing in it can be used.
export function parseBackup(text: string): BackupEntry[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.trim());
  } catch {
    throw new BackupFormatError();
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object'
      ? ((parsed as Record<string, unknown>).birthdays ?? (parsed as Record<string, unknown>).rows)
      : null;

  if (!Array.isArray(list)) throw new BackupFormatError();

  const entries = list.map(entryFrom).filter((e): e is BackupEntry => e !== null);
  if (entries.length === 0) throw new BackupFormatError();
  return entries;
}

function identity(name: string, date: string): string {
  return `${normalizeForSearch(name)}|${date}`;
}

// The list after a restore. Nothing already on the phone is changed or
// removed; an entry is skipped when the same name with the same date is
// already there, so restoring one backup twice adds nothing the second time.
export function mergeBackup(
  existing: StoredBirthday[],
  incoming: BackupEntry[],
  makeId: () => string = newId,
): { rows: StoredBirthday[]; added: number; skipped: number } {
  const known = new Set(existing.map((row) => identity(row.name, row.date)));
  const rows = [...existing];
  let added = 0;
  let skipped = 0;

  for (const entry of incoming) {
    const key = identity(entry.name, entry.date);
    if (known.has(key)) {
      skipped++;
      continue;
    }
    known.add(key);
    rows.push({
      id: makeId(),
      name: entry.name,
      date: entry.date,
      nudges: nudgesForImportance(entry.importance, entry.early),
      ...(entry.time && { time: entry.time }),
    });
    added++;
  }

  return { rows, added, skipped };
}
