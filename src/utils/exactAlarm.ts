import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

// Android's "Alarms & reminders" access. Without it the system may hold a
// reminder back for several minutes, and since Android 14 a new install starts
// without it. These functions are added to expo-notifications by
// patches/expo-notifications+*.patch.
type ExactAlarmModule = {
  canScheduleExactAlarms?: () => boolean;
  openExactAlarmSettings?: () => void;
  openBatterySettings?: () => void;
};

const native =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<ExactAlarmModule>('ExpoNotificationPermissionsModule')
    : null;

/** True wherever there is nothing to allow: iOS, the web, Android before 12. */
export function canScheduleExactAlarms(): boolean {
  try {
    return native?.canScheduleExactAlarms?.() ?? true;
  } catch (e) {
    console.warn('Could not read exact alarm access', e);
    return true;
  }
}

// Opens Birthleaf's own battery page in system settings, where it can be allowed to
// run in the background, or the app's details on a phone without such a page.
export function openBatterySettings() {
  try {
    if (native?.openBatterySettings) {
      native.openBatterySettings();
      return;
    }
  } catch (e) {
    console.warn('Could not open battery settings', e);
  }
  Linking.openSettings().catch(() => {});
}

export function useExactAlarm() {
  const [allowed, setAllowed] = useState(canScheduleExactAlarms);

  // Only ever changed in system settings, so it is read again whenever the app
  // comes back to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') setAllowed(canScheduleExactAlarms());
    });
    return () => sub.remove();
  }, []);

  const open = useCallback(() => {
    try {
      if (native?.openExactAlarmSettings) {
        native.openExactAlarmSettings();
        return;
      }
    } catch (e) {
      console.warn('Could not open exact alarm settings', e);
    }
    Linking.openSettings().catch(() => {});
  }, []);

  return { allowed, open };
}
