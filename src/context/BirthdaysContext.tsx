import type { SimpleBirthday } from '@/data/mock';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getNextOccurrence, toISODate } from '@/utils/dates';
import { YEARLY } from '@/utils/recurrence';
import { describeLoadError } from '@/utils/loadError';
import { useUndo } from './UndoContext';
import { loadBirthdays, newId, saveBirthdays, type StoredBirthday } from '@/utils/birthdayStore';
import { mergeBackup, parseBackup, serializeBackup } from '@/utils/backup';
import { readContactBirthdays } from '@/utils/contactsImport';
import {
  earlyLeadFromNudges,
  type EarlyLead,
  type Importance,
  importanceFromNudges,
  nudgesForImportance,
} from '@/utils/importance';
import i18n from '@/lib/i18n';
import { parseOptionalTimeOfDay, serializeTimeOfDay, type TimeOfDay } from '@/utils/reminderTime';

type BirthdayInput = {
  name: string;
  date: string; // YYYY-MM-DD (year 1000 = skipped)
  importance: Importance;
  // How early the first reminder comes.
  earlyLead?: EarlyLead;
  // When this birthday's reminders come.
  time?: TimeOfDay;
};

export type RestoreResult = { added: number; skipped: number };
export type ContactsImportResult = { found: number; added: number; skipped: number };

type BirthdaysContextValue = {
  birthdays: SimpleBirthday[];
  loading: boolean;
  loadError: string | null;
  addBirthday: (data: BirthdayInput) => Promise<void>;
  updateBirthday: (id: string, data: Partial<BirthdayInput>) => Promise<void>;
  deleteBirthday: (id: string) => Promise<void>;
  // Hides the birthday immediately and offers an undo before it is removed.
  deleteBirthdayWithUndo: (birthday: SimpleBirthday) => void;
  refreshBirthdays: () => Promise<void>;
  getBirthday: (id: string) => SimpleBirthday | undefined;
  // The whole list as backup text, ready to share.
  exportBackup: () => string;
  // Adds what a pasted backup holds. Throws BackupFormatError for text that is
  // not one, and a storage error when the result could not be written.
  importBackup: (text: string) => Promise<RestoreResult>;
  // Imports birthdays from the phone's contacts list, skipping duplicates.
  importFromContacts: () => Promise<ContactsImportResult>;
};

const BirthdaysContext = createContext<BirthdaysContextValue | null>(null);

// A birthday is a yearly cycle that counts an age. The countdown is worked out
// on every read rather than stored, so a list left open overnight is correct
// again the moment the day turns.
function mapRow(row: StoredBirthday): SimpleBirthday {
  const { formattedDate, daysAway, turningAge } = getNextOccurrence(row.date, YEARLY, true);
  return {
    id: row.id,
    name: row.name,
    originalDate: row.date,
    importance: importanceFromNudges(row.nudges),
    earlyLead: earlyLeadFromNudges(row.nudges),
    reminderTime: parseOptionalTimeOfDay(row.time),
    date: formattedDate,
    daysAway,
    turningAge,
  };
}

function msUntilTomorrow(): number {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  return next.getTime() - now.getTime();
}

export function BirthdaysProvider({ children }: { children: React.ReactNode }) {
  const { stage } = useUndo();

  // The rows exactly as stored. Null until a load has succeeded: writing
  // before then could replace a list that simply has not been read yet.
  const rowsRef = useRef<StoredBirthday[] | null>(null);
  const [rows, setRows] = useState<StoredBirthday[]>([]);

  // True until the first load settles, one way or the other. It starts true
  // rather than false because "nothing yet" and "nothing at all" are different
  // answers, and NotificationSync acts on the difference: a single frame of
  // "loaded, and empty" would cancel every scheduled reminder.
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);

  // What the countdowns are measured from, and the language their dates are
  // written in. Either changing means every row is mapped again.
  const [today, setToday] = useState(() => toISODate(new Date()));
  const [language, setLanguage] = useState(i18n.language);

  // Writes run one after another, each starting from the list the last one
  // left. Two overlapping writes would otherwise both start from the same list
  // and the second would undo the first.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const refreshBirthdays = useCallback(async () => {
    try {
      const loaded = await loadBirthdays();
      rowsRef.current = loaded;
      setRows(loaded);
      setLoadError(null);
    } catch (err) {
      console.error('Could not read birthdays:', err);
      setLoadError(describeLoadError(err));
    }
  }, []);

  useEffect(() => {
    refreshBirthdays().finally(() => setLoading(false));
  }, [refreshBirthdays]);

  // The day can turn while the app sits open or in the background. Checked on
  // every return to the foreground, and at midnight while it stays open.
  useEffect(() => {
    const check = () => setToday(toISODate(new Date()));
    let timer = setTimeout(function tick() {
      check();
      timer = setTimeout(tick, msUntilTomorrow());
    }, msUntilTomorrow());
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);

  useEffect(() => {
    const onChange = (next: string) => setLanguage(next);
    i18n.on('languageChanged', onChange);
    return () => i18n.off('languageChanged', onChange);
  }, []);

  // Runs one change against the stored list. The list on screen only moves
  // once the write has landed, so a failed save leaves it as it was.
  const mutate = useCallback(<T,>(change: (current: StoredBirthday[]) => { rows: StoredBirthday[]; result: T }) => {
    const run = queue.current.catch(() => {}).then(async () => {
      if (rowsRef.current === null) {
        // The first load failed. Try once more rather than writing blind.
        const loaded = await loadBirthdays();
        rowsRef.current = loaded;
        setRows(loaded);
        setLoadError(null);
      }
      const { rows: next, result } = change(rowsRef.current);
      await saveBirthdays(next);
      rowsRef.current = next;
      setRows(next);
      return result;
    });
    queue.current = run;
    return run;
  }, []);

  const addBirthday = useCallback(
    async (data: BirthdayInput) => {
      await mutate((current) => ({
        rows: [
          ...current,
          {
            id: newId(),
            name: data.name,
            date: data.date,
            nudges: nudgesForImportance(data.importance, data.earlyLead),
            ...(data.time && { time: serializeTimeOfDay(data.time) }),
          },
        ],
        result: undefined,
      }));
    },
    [mutate],
  );

  const updateBirthday = useCallback(
    async (id: string, data: Partial<BirthdayInput>) => {
      await mutate((current) => ({
        rows: current.map((row) =>
          row.id !== id
            ? row
            : {
                ...row,
                ...(data.name !== undefined && { name: data.name }),
                ...(data.date !== undefined && { date: data.date }),
                ...(data.time !== undefined && { time: serializeTimeOfDay(data.time) }),
                // Importance and the early lead are written together: either
                // one alone keeps what the row already says about the other.
                ...((data.importance !== undefined || data.earlyLead !== undefined) && {
                  nudges: nudgesForImportance(
                    data.importance ?? importanceFromNudges(row.nudges),
                    data.earlyLead ?? earlyLeadFromNudges(row.nudges),
                  ),
                }),
              },
        ),
        result: undefined,
      }));
    },
    [mutate],
  );

  const deleteBirthday = useCallback(
    async (id: string) => {
      await mutate((current) => ({ rows: current.filter((row) => row.id !== id), result: undefined }));
    },
    [mutate],
  );

  const importBackup = useCallback(
    async (text: string) => {
      const entries = parseBackup(text);
      return mutate((current) => {
        const merged = mergeBackup(current, entries);
        return { rows: merged.rows, result: { added: merged.added, skipped: merged.skipped } };
      });
    },
    [mutate],
  );

  const importFromContacts = useCallback(async (): Promise<ContactsImportResult> => {
    const entries = await readContactBirthdays();
    if (entries.length === 0) return { found: 0, added: 0, skipped: 0 };
    return mutate((current) => {
      const merged = mergeBackup(current, entries);
      return {
        rows: merged.rows,
        result: { found: entries.length, added: merged.added, skipped: merged.skipped },
      };
    });
  }, [mutate]);

  const exportBackup = useCallback(() => serializeBackup(rowsRef.current ?? []), []);

  const birthdays = useMemo(
    () =>
      rows
        .map(mapRow)
        .sort((a, b) => a.daysAway - b.daysAway || a.name.localeCompare(b.name)),
    // `today` and `language` are not read here directly: mapRow reads the clock
    // and the language, and these are what tell it to read them again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, today, language],
  );

  // Staged deletions read as gone everywhere while the undo window is open.
  const visibleBirthdays = useMemo(
    () => birthdays.filter((b) => !hiddenIds.includes(b.id)),
    [birthdays, hiddenIds],
  );

  const deleteBirthdayWithUndo = (birthday: SimpleBirthday) => {
    setHiddenIds((prev) => [...prev, birthday.id]);
    stage({
      message: i18n.t('deleted_name', { name: birthday.name }),
      commit: async () => {
        try {
          await deleteBirthday(birthday.id);
        } finally {
          setHiddenIds((prev) => prev.filter((id) => id !== birthday.id));
        }
      },
      undo: () => setHiddenIds((prev) => prev.filter((id) => id !== birthday.id)),
    });
  };

  const getBirthday = (id: string) => visibleBirthdays.find((b) => b.id === id);

  return (
    <BirthdaysContext.Provider
      value={{
        birthdays: visibleBirthdays,
        loading,
        loadError,
        addBirthday,
        updateBirthday,
        deleteBirthday,
        deleteBirthdayWithUndo,
        refreshBirthdays,
        getBirthday,
        exportBackup,
        importBackup,
        importFromContacts,
      }}
    >
      {children}
    </BirthdaysContext.Provider>
  );
}

export function useBirthdays() {
  const ctx = useContext(BirthdaysContext);
  if (!ctx) throw new Error('useBirthdays must be used within BirthdaysProvider');
  return ctx;
}
