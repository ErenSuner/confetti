import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NUDGES_KEY } from '@/utils/notifications';
import {
  DEFAULT_REMINDER_TIME,
  REMINDER_TIME_KEY,
  parseTimeOfDay,
  serializeTimeOfDay,
  type TimeOfDay,
} from '@/utils/reminderTime';

// The master switch for reminders, readable from any screen.
//
// The value lives in AsyncStorage under NUDGES_KEY, which is also where the
// scheduler reads it. Screens that show a reminder promise check it here, so
// they never promise one while the switch is off. Absent means on.

let current: boolean | null = null;
const listeners = new Set<(value: boolean) => void>();

async function read(): Promise<boolean> {
  if (current !== null) return current;
  try {
    const stored = await AsyncStorage.getItem(NUDGES_KEY);
    current = stored === null ? true : stored === 'true';
  } catch {
    current = true;
  }
  return current;
}

// Writes the switch. The caller reschedules — it has the list to do it with.
export async function setRemindersEnabled(value: boolean): Promise<void> {
  current = value;
  listeners.forEach((listener) => listener(value));
  await AsyncStorage.setItem(NUDGES_KEY, String(value));
}

export function useRemindersEnabled(): [boolean, (value: boolean) => Promise<void>] {
  const [enabled, setEnabled] = useState(current ?? true);

  useEffect(() => {
    let alive = true;
    read().then((value) => alive && setEnabled(value));
    listeners.add(setEnabled);
    return () => {
      alive = false;
      listeners.delete(setEnabled);
    };
  }, []);

  const set = useCallback((value: boolean) => setRemindersEnabled(value), []);
  return [enabled, set];
}

// The time of day reminders arrive, readable from any screen and kept in step
// the same way as the switch above. The scheduler reads the same key.

let currentTime: TimeOfDay | null = null;
const timeListeners = new Set<(value: TimeOfDay) => void>();

export async function readReminderTime(): Promise<TimeOfDay> {
  if (currentTime !== null) return currentTime;
  try {
    currentTime = parseTimeOfDay(await AsyncStorage.getItem(REMINDER_TIME_KEY));
  } catch {
    currentTime = DEFAULT_REMINDER_TIME;
  }
  return currentTime;
}

// Writes the time. The caller reschedules, as with the switch.
export async function setReminderTime(value: TimeOfDay): Promise<void> {
  currentTime = value;
  timeListeners.forEach((listener) => listener(value));
  await AsyncStorage.setItem(REMINDER_TIME_KEY, serializeTimeOfDay(value));
}

// The third value says whether the stored time has been read yet. Until it
// has, the first value is only the default, and the scheduler must not act on
// it.
export function useReminderTime(): [TimeOfDay, (value: TimeOfDay) => Promise<void>, boolean] {
  const [time, setTime] = useState(currentTime ?? DEFAULT_REMINDER_TIME);
  const [ready, setReady] = useState(currentTime !== null);

  useEffect(() => {
    let alive = true;
    readReminderTime().then((value) => {
      if (!alive) return;
      setTime(value);
      setReady(true);
    });
    timeListeners.add(setTime);
    return () => {
      alive = false;
      timeListeners.delete(setTime);
    };
  }, []);

  const set = useCallback((value: TimeOfDay) => setReminderTime(value), []);
  return [time, set, ready];
}
