import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NUDGES_KEY } from '@/utils/notifications';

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
