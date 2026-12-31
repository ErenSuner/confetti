import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseOptionalTimeOfDay, serializeTimeOfDay } from '@/utils/reminderTime';

// Where the birthdays live: one key in the phone's own storage.
//
// There is no server. Every birthday is a row in a single JSON document under
// STORE_KEY, read once at startup and written whole on every change. A few
// dozen rows are a few kilobytes, so writing the whole list is both simpler and
// safer than patching it: a write either lands completely or not at all.
//
// The row shape is the one the old `simple_birthdays` table had — id, name,
// date, nudges — so rows carried over from that version need no conversion.

export const STORE_KEY = 'birthleaf.birthdays.v1';

// Where the old, server-backed version kept its offline copy of the table,
// one key per account. Read once, on the first launch after the update, so the
// birthdays already on this phone come along without a network call.
export const LEGACY_CACHE_PREFIX = '@cache:simple_birthdays:';

// The session the old version kept for its sign-in. Nothing reads it now, and
// it is removed with the rest of the old version's data once the move is done.
const LEGACY_SESSION_PREFIX = 'sb-';

export type StoredBirthday = {
  id: string;
  name: string;
  // 'YYYY-MM-DD'. A year of 1000 means the year was not given.
  date: string;
  // The reminder presets — see @/utils/importance for how they are written.
  nudges: string[];
  // "HH:MM", when this birthday's reminders come. Absent on rows saved before
  // each birthday had its own time; those use the old shared one.
  time?: string;
};

type Envelope = { version: 1; rows: StoredBirthday[] };

// Thrown when the stored document exists but cannot be read. Kept apart from
// "nothing stored yet", because treating an unreadable list as an empty one
// would let the next save write over it.
export class StoreReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StoreReadError';
  }
}

const DATE_SHAPE = /^(\d{4})-(\d{2})-(\d{2})$/;

// A stored date is 'YYYY-MM-DD' with a real month and a day that month can
// have. February is allowed its 29th whatever the year, since a skipped year
// says nothing about leap years.
export function isValidStoredDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = DATE_SHAPE.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  const maxDay = new Date(2024, month, 0).getDate();
  return day <= maxDay;
}

// A row as it should be, or null when it cannot be made into one. Used on
// everything that comes from storage, so a half-written or hand-edited row is
// dropped instead of crashing the list.
export function sanitizeRow(raw: unknown): StoredBirthday | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;

  const name = typeof row.name === 'string' ? row.name.trim() : '';
  if (!name) return null;
  if (!isValidStoredDate(row.date)) return null;

  const id = typeof row.id === 'string' && row.id ? row.id : newId();
  const nudges = Array.isArray(row.nudges)
    ? row.nudges.filter((n): n is string => typeof n === 'string')
    : [];

  const time = parseOptionalTimeOfDay(row.time);

  return { id, name, date: row.date, nudges, ...(time && { time: serializeTimeOfDay(time) }) };
}

// Unique enough for one person's list on one phone. Time first, so ids sort by
// when they were made; a random tail so two made in the same millisecond still
// differ.
export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeRows(raw: unknown): StoredBirthday[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const rows: StoredBirthday[] = [];
  for (const item of raw) {
    const row = sanitizeRow(item);
    if (!row) continue;
    // Two rows with one id would make edits land on the wrong one.
    if (seen.has(row.id)) row.id = newId();
    seen.add(row.id);
    rows.push(row);
  }
  return rows;
}

export async function saveBirthdays(rows: StoredBirthday[]): Promise<void> {
  const envelope: Envelope = { version: 1, rows };
  await AsyncStorage.setItem(STORE_KEY, JSON.stringify(envelope));
}

// The newest offline copy the old version left behind, or null when there is
// none. Several accounts may have signed in on one phone; the copy saved most
// recently is the one the owner was using last.
async function readLegacyCache(): Promise<{ rows: StoredBirthday[]; keys: string[] } | null> {
  const keys = await AsyncStorage.getAllKeys();
  const cacheKeys = keys.filter((k) => k.startsWith(LEGACY_CACHE_PREFIX));
  if (cacheKeys.length === 0) return null;

  let best: { rows: StoredBirthday[]; savedAt: number } | null = null;
  for (const key of cacheKeys) {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { savedAt?: unknown; rows?: unknown };
      const rows = sanitizeRows(parsed?.rows);
      const savedAt = typeof parsed?.savedAt === 'number' ? parsed.savedAt : 0;
      if (rows.length > 0 && (!best || savedAt > best.savedAt)) best = { rows, savedAt };
    } catch {
      // One unreadable copy is no reason to give up on the others.
    }
  }

  const sessionKeys = keys.filter((k) => k.startsWith(LEGACY_SESSION_PREFIX));
  return { rows: best?.rows ?? [], keys: [...cacheKeys, ...sessionKeys] };
}

// Every birthday on this phone.
//
// On the first launch after the move off the server there is no document yet,
// so the old version's offline copy is brought across and written as the
// first one. The old keys are removed only once that write has landed.
export async function loadBirthdays(): Promise<StoredBirthday[]> {
  const raw = await AsyncStorage.getItem(STORE_KEY);

  if (raw !== null) {
    let parsed: Envelope;
    try {
      parsed = JSON.parse(raw) as Envelope;
    } catch {
      // Kept to one side before anything can overwrite it, so a damaged list
      // can still be recovered by hand.
      await AsyncStorage.setItem(`${STORE_KEY}.unreadable.${Date.now()}`, raw).catch(() => {});
      throw new StoreReadError('The saved birthdays could not be read.');
    }
    return sanitizeRows(parsed?.rows);
  }

  const legacy = await readLegacyCache();
  if (!legacy) return [];

  if (legacy.rows.length > 0) await saveBirthdays(legacy.rows);
  try {
    await AsyncStorage.multiRemove(legacy.keys);
  } catch {
    // Left behind, the old keys are only clutter: the new document exists now,
    // so they are never read again.
  }
  return legacy.rows;
}

// The list as it is stored, read without side effects: no migration, no
// copy of an unreadable document, no write of any kind. For readers that run
// outside the app's own write queue — the home screen widget — and so must
// never write. An unreadable or missing document reads as null.
export async function peekBirthdays(): Promise<StoredBirthday[] | null> {
  try {
    const raw = await AsyncStorage.getItem(STORE_KEY);
    if (raw === null) return null;
    return sanitizeRows((JSON.parse(raw) as Envelope)?.rows);
  } catch {
    return null;
  }
}
