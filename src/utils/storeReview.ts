import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';

export const STORE_REVIEW_LAST_AT_KEY = '@store_review_last_at';
export const MIN_BIRTHDAYS_FOR_REVIEW = 3;
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

// Asks the OS to show its native rating sheet at most once a year, and only
// after the user actually relies on the app (at least three saved birthdays).
// Never throws and never blocks the UI.
export async function maybeRequestStoreReview(
  birthdayCount: number,
  now: number = Date.now(),
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (birthdayCount < MIN_BIRTHDAYS_FOR_REVIEW) return false;

  try {
    const raw = await AsyncStorage.getItem(STORE_REVIEW_LAST_AT_KEY);
    const lastAt = raw ? Number(raw) : 0;
    if (Number.isFinite(lastAt) && lastAt > 0 && now - lastAt < ONE_YEAR_MS) {
      return false;
    }

    const available = await StoreReview.hasAction();
    if (!available) return false;

    await AsyncStorage.setItem(STORE_REVIEW_LAST_AT_KEY, String(now));
    await StoreReview.requestReview();
    return true;
  } catch {
    return false;
  }
}
