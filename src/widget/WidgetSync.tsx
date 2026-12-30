import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import i18n from '@/lib/i18n';
import { useBirthdays } from '@/context/BirthdaysContext';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { nextOccurrenceDate } from '@/utils/dates';
import { renderBirthdayWidget, WIDGET_NAME } from './BirthdayWidget';
import { WIDGET_COUNT } from './loadWidgetData';

// Redraws the home screen widget whenever what it shows could have changed:
// the list, the language, or the day (the context recomputes the countdown at
// midnight, which changes `birthdays`). Without this the widget only catches up
// at midnight and on Android's own half-hourly update.
//
// Mounted once near the root, like NotificationSync. Android only; elsewhere it
// renders nothing and does nothing.
export function WidgetSync() {
  const { birthdays, loading, loadError } = useBirthdays();

  const [lang, setLang] = useState(i18n.language);
  useEffect(() => {
    const onChange = (next: string) => setLang(next);
    i18n.on('languageChanged', onChange);
    return () => i18n.off('languageChanged', onChange);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    // An unread list is not an empty one; the widget keeps what it last drew.
    if (loading || loadError) return;

    // Built from the list on screen rather than read back from storage: a
    // save may not have landed yet when the list changes.
    const list = [...birthdays]
      .sort((a, b) => a.daysAway - b.daysAway || a.name.localeCompare(b.name))
      .slice(0, WIDGET_COUNT)
      .map((b) => ({
        id: b.id,
        name: b.name,
        date: nextOccurrenceDate(b.originalDate),
        daysAway: b.daysAway,
        turningAge: b.turningAge,
        important: b.importance === 'high',
      }));

    requestWidgetUpdate({
      widgetName: WIDGET_NAME,
      renderWidget: (info) => renderBirthdayWidget(list, { width: info.width, height: info.height }),
    }).catch((e) => console.warn('Could not update the widget', e));
  }, [birthdays, loading, loadError, lang]);

  return null;
}
