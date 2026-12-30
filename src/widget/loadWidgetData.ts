import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '@/lib/i18n';
import { peekBirthdays } from '@/utils/birthdayStore';
import { upcomingBirthdays, type Upcoming } from '@/utils/upcoming';

// How many birthdays the widget can show at most: the leaf and a short list.
export const WIDGET_COUNT = 4;

// What the widget shows, read straight from storage.
//
// The widget is drawn by a background task that may run with the app closed,
// so nothing the app set up is there: no providers, and i18n on the phone's
// language rather than the one picked in settings. Both are put right here.
export async function loadWidgetData(): Promise<Upcoming[]> {
  try {
    const lang = await AsyncStorage.getItem('app_language');
    if (lang && lang !== i18n.language) await i18n.changeLanguage(lang);
  } catch {
    // The phone's language is a fine fallback.
  }
  const rows = (await peekBirthdays()) ?? [];
  return upcomingBirthdays(rows, WIDGET_COUNT);
}
