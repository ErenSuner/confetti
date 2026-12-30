import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useBirthdays } from '@/context/BirthdaysContext';
import { maybeRequestStoreReview } from '@/utils/storeReview';

// Opens the tapped birthday when the user enters the app from a reminder
// notification, and gently checks whether an annual store review prompt is due.
function NativeNotificationResponseSync() {
  const router = useRouter();
  const { birthdays, loading, getBirthday } = useBirthdays();
  const response = Notifications.useLastNotificationResponse();
  const handledId = useRef<string | null>(null);

  useEffect(() => {
    if (loading || !response) return;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

    const identifier = response.notification.request.identifier;
    if (handledId.current === identifier) return;
    handledId.current = identifier;

    const data = response.notification.request.content.data as { birthdayId?: unknown } | undefined;
    const birthdayId = typeof data?.birthdayId === 'string' ? data.birthdayId : null;

    Notifications.clearLastNotificationResponseAsync().catch(() => {});

    if (birthdayId && getBirthday(birthdayId)) {
      router.push(`/birthday/${birthdayId}`);
    }

    const timer = setTimeout(() => {
      maybeRequestStoreReview(birthdays.length);
    }, 1500);

    return () => clearTimeout(timer);
  }, [response, loading, birthdays.length, getBirthday, router]);

  return null;
}

export function NotificationResponseSync() {
  if (Platform.OS === 'web') return null;
  return <NativeNotificationResponseSync />;
}
