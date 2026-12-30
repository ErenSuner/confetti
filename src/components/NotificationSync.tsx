import { useEffect, useState } from 'react';
import i18n from '@/lib/i18n';
import { useBirthdays } from '@/context/BirthdaysContext';
import { syncBirthdayNotifications } from '@/utils/notifications';
import { useExactAlarm } from '@/utils/exactAlarm';
import { useNotificationPermission } from '@/utils/notificationPermission';
import { useReminderTime } from '@/utils/reminderPreference';

// syncBirthdayNotifications cancels everything before rescheduling, so it needs
// the whole list in one call. Mounting this once under the provider keeps that
// the only place reminders are scheduled from data changes.
export function NotificationSync() {
  const { birthdays, loading, loadError } = useBirthdays();

  // Permission is asked for at startup, on its own timeline, and can be given
  // or taken away in system settings long after that. The list does not change
  // when it happens, so without watching the status the sync that would finally
  // book the reminders never runs. The hook re-reads on every foreground.
  const { status } = useNotificationPermission();

  // The same goes for exact alarms: once allowed, what is booked has to be
  // booked again to arrive on the minute.
  const { allowed: exact } = useExactAlarm();

  // A new reminder time moves every reminder, so it reschedules like a list
  // change does.
  const [time, , timeReady] = useReminderTime();

  // Reminder text is written when it is scheduled, so everything already booked
  // is still in the old language after a switch. Rescheduling is the only way
  // to translate it.
  const [lang, setLang] = useState(i18n.language);
  useEffect(() => {
    const onChange = (next: string) => setLang(next);
    i18n.on('languageChanged', onChange);
    return () => i18n.off('languageChanged', onChange);
  }, []);

  useEffect(() => {
    // The list is empty before it is loaded, and an empty list means "cancel
    // everything". Syncing on the way up would wipe the schedule on every cold
    // start and rebuild it a moment later — fine until the app is killed, or
    // the load fails, in the gap.
    if (loading) return;

    // A list that could not be read is not an empty list. The reminders booked
    // from the last good one stay where they are.
    if (loadError) return;

    // Before the stored time is read, the time here is only the default.
    if (!timeReady) return;

    syncBirthdayNotifications(birthdays, undefined, time);
  }, [birthdays, loading, loadError, lang, status, exact, time, timeReady]);

  return null;
}
