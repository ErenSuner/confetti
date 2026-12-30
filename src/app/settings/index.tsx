import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { useClose } from '@/utils/useClose';

import { SUPPORTED_LANGUAGES, resolveAppLanguage, type AppLanguage } from '@/lib/i18n';
import { radius, spacing } from '@/theme/tokens';
import { useTheme, type ThemePref } from '@/theme/ThemeContext';
import { Txt } from '@/components/Txt';
import { Icon } from '@/components/Icon';
import { ListRow, ListSection } from '@/components/List';
import { BackButton, ScreenHeader } from '@/components/ScreenHeader';
import { Segmented } from '@/components/Segmented';
import { useBirthdays } from '@/context/BirthdaysContext';
import { showHeld } from '@/components/HeldNotice';
import {
  CalendarPermissionError,
  exportToCalendar,
  hasExportedCalendar,
  removeFromCalendar,
} from '@/utils/calendarExport';
import { ContactsPermissionError } from '@/utils/contactsImport';
import { describeWriteError } from '@/utils/loadError';
import {
  NotificationPermissionError,
  sendTestNotification,
  syncBirthdayNotifications,
} from '@/utils/notifications';
import { useExactAlarm } from '@/utils/exactAlarm';
import { useNotificationPermission } from '@/utils/notificationPermission';
import { useRemindersEnabled } from '@/utils/reminderPreference';
import { maybeRequestStoreReview } from '@/utils/storeReview';

// A labelled control that needs the row's full width: the label above, the
// control beneath.
function StackedRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.stacked}>
      <Txt variant="body">{label}</Txt>
      {children}
    </View>
  );
}

export default function Settings() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const close = useClose();
  const insets = useSafeAreaInsets();
  const { c, mode, pref, setPref } = useTheme();
  const permission = useNotificationPermission();
  const exactAlarm = useExactAlarm();
  const { birthdays, importFromContacts } = useBirthdays();
  const [remindersOn, setRemindersOn] = useRemindersEnabled();
  const [langOpen, setLangOpen] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [contactsBusy, setContactsBusy] = useState(false);

  const toggleReminders = async (value: boolean) => {
    await setRemindersOn(value);
    // Passed directly rather than read back, which could race the write.
    syncBirthdayNotifications(birthdays, value);
  };

  const runTestNotification = async () => {
    if (testBusy) return;
    setTestBusy(true);
    try {
      await sendTestNotification();
      showHeld(t('test_notification_sent_title'));
    } catch (e) {
      if (e instanceof NotificationPermissionError) {
        showHeld(t('permission_off_title'), t('permission_off_body'));
      } else {
        console.warn('Could not send test notification:', e);
        showHeld(t('test_notification_failed_title'));
      }
    } finally {
      setTestBusy(false);
      permission.refresh();
    }
  };

  const runContactsImport = async () => {
    if (contactsBusy) return;
    setContactsBusy(true);
    try {
      const { found, added, skipped } = await importFromContacts();
      if (found === 0) {
        showHeld(t('contacts_none_title'), t('contacts_none_detail'));
      } else if (added === 0) {
        showHeld(t('restore_nothing'));
      } else {
        const detail = skipped > 0 ? t('restore_skipped', { count: skipped }) : undefined;
        showHeld(t('restore_added', { count: added }), detail);
        maybeRequestStoreReview(birthdays.length + added);
      }
    } catch (e) {
      if (e instanceof ContactsPermissionError) {
        showHeld(t('contacts_failed_title'), t('contacts_permission_denied'));
      } else {
        console.warn('Contacts import failed:', e);
        showHeld(t('contacts_failed_title'), describeWriteError(e, 'import'));
      }
    } finally {
      setContactsBusy(false);
    }
  };

  // The phone calendar copy. Not offered on the web, which has no calendar.
  const calendarAvailable = Platform.OS !== 'web';
  const [exported, setExported] = useState(false);
  const [calendarBusy, setCalendarBusy] = useState(false);
  const refreshExported = useCallback(() => {
    hasExportedCalendar().then(setExported);
  }, []);
  useEffect(refreshExported, [refreshExported]);

  const runCalendar = async (action: 'export' | 'remove') => {
    if (calendarBusy) return;
    if (action === 'export' && birthdays.length === 0) {
      showHeld(t('calendar_empty'));
      return;
    }
    setCalendarBusy(true);
    try {
      if (action === 'export') {
        const count = await exportToCalendar(birthdays);
        showHeld(t('calendar_exported_title'), t('calendar_exported_detail', { count }));
      } else {
        await removeFromCalendar();
        showHeld(t('calendar_removed_title'));
      }
    } catch (e) {
      console.warn('Calendar action failed:', e);
      showHeld(
        t('calendar_failed_title'),
        e instanceof CalendarPermissionError ? t('calendar_permission_denied') : t('calendar_failed_detail'),
      );
    } finally {
      setCalendarBusy(false);
      refreshExported();
    }
  };

  const language = resolveAppLanguage(i18n.language);
  const currentLanguageLabel =
    SUPPORTED_LANGUAGES.find((item) => item.code === language)?.label ?? 'English';

  const setLanguage = async (next: AppLanguage) => {
    setLangOpen(false);
    if (next === language) return;
    await i18n.changeLanguage(next);
    await AsyncStorage.setItem('app_language', next);
  };

  const remindersFooter = remindersOn ? t('reminders_footer') : undefined;

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <ScreenHeader title={t('settings')} left={<BackButton label={t('back')} onPress={() => close()} />} />

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <View style={styles.page}>
          {/* The one alarm this app earns: without permission, the promise
              cannot be kept. */}
          {permission.status === 'denied' && (
            <Pressable
              onPress={permission.request}
              accessibilityRole="button"
              style={({ pressed }) => [styles.alarm, { backgroundColor: c.dangerWash }, pressed && { opacity: 0.8 }]}
            >
              <Icon name="notifications-off-outline" size={20} color={c.danger} />
              <View style={styles.alarmText}>
                <Txt variant="calloutStrong" color={c.danger}>
                  {t('permission_off_title')}
                </Txt>
                <Txt variant="footnote" color={c.danger}>
                  {t('permission_off_body')}
                </Txt>
              </View>
            </Pressable>
          )}

          <ListSection title={t('reminders')} footer={remindersFooter}>
            <ListRow
              label={t('reminders_toggle')}
              right={
                <Switch
                  value={remindersOn}
                  onValueChange={toggleReminders}
                  accessibilityLabel={t('reminders_toggle')}
                  trackColor={{ false: c.surfaceAlt, true: c.inverse }}
                  thumbColor={mode === 'dark' && remindersOn ? c.onInverse : '#FFFFFF'}
                  ios_backgroundColor={c.surfaceAlt}
                  // The web build reads its own prop for the thumb when on.
                  {...(Platform.OS === 'web' ? ({ activeThumbColor: mode === 'dark' ? c.onInverse : '#FFFFFF' } as object) : {})}
                />
              }
            />
            {!exactAlarm.allowed && remindersOn ? (
              <ListRow label={t('exact_alarm')} detail={t('exact_alarm_detail')} onPress={exactAlarm.open} />
            ) : null}
            {Platform.OS === 'android' && remindersOn ? (
              <ListRow
                label={t('battery_settings')}
                detail={t('battery_settings_detail')}
                onPress={() => Linking.openSettings().catch(() => {})}
              />
            ) : null}
            {__DEV__ && Platform.OS !== 'web' ? (
              <ListRow
                label={t('test_notification')}
                onPress={runTestNotification}
                chevron={false}
              />
            ) : null}
          </ListSection>

          <ListSection title={t('section_appearance')}>
            <StackedRow label={t('theme')}>
              <Segmented<ThemePref>
                accessibilityLabel={t('theme')}
                value={pref}
                onChange={setPref}
                options={[
                  { value: 'system', label: t('theme_system') },
                  { value: 'light', label: t('theme_light') },
                  { value: 'dark', label: t('theme_dark') },
                ]}
              />
            </StackedRow>
            <ListRow
              label={t('language')}
              value={currentLanguageLabel}
              onPress={() => setLangOpen((open) => !open)}
              chevron={false}
              accessibilityLabel={`${t('language')}, ${currentLanguageLabel}`}
            />
            {langOpen ? (
              <Animated.View entering={FadeIn.duration(180)} style={styles.languageList}>
                {SUPPORTED_LANGUAGES.map((item, idx) => {
                  const selected = item.code === language;
                  return (
                    <Pressable
                      key={item.code}
                      onPress={() => setLanguage(item.code)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={({ pressed }) => [
                        styles.languageOption,
                        idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line },
                        pressed && { backgroundColor: c.surfaceAlt },
                      ]}
                    >
                      <Txt variant={selected ? 'bodyStrong' : 'body'}>{item.label}</Txt>
                      {selected ? <Icon name="checkmark" size={18} color={c.text} /> : null}
                    </Pressable>
                  );
                })}
              </Animated.View>
            ) : null}
          </ListSection>

          <ListSection title={t('section_data')} footer={t('data_footer', { count: birthdays.length })}>
            {Platform.OS !== 'web' ? (
              <ListRow
                label={t('contacts_import')}
                value={contactsBusy ? t('contacts_working') : undefined}
                onPress={runContactsImport}
              />
            ) : null}
            <ListRow label={t('backup')} onPress={() => router.push('/settings/backup')} />
          </ListSection>

          {calendarAvailable ? (
            <ListSection title={t('section_calendar')} footer={t('calendar_footer')}>
              <ListRow
                label={exported ? t('calendar_update') : t('calendar_export')}
                value={calendarBusy ? t('calendar_working') : undefined}
                onPress={() => runCalendar('export')}
                detail={birthdays.length === 0 ? t('calendar_empty') : undefined}
              />
              {exported ? (
                <ListRow label={t('calendar_remove')} destructive onPress={() => runCalendar('remove')} />
              ) : null}
            </ListSection>
          ) : null}

          <ListSection>
            <ListRow label={t('privacy_policy')} onPress={() => router.push('/settings/privacy')} />
          </ListSection>

          <Txt variant="footnote" color={c.faint} style={styles.version}>
            {t('app_version', { version: Constants.expoConfig?.version ?? '' })}
          </Txt>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: spacing.page, paddingTop: spacing.sm },
  page: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.xxl },
  stacked: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
  languageList: { paddingLeft: spacing.lg },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 46,
    paddingRight: spacing.lg,
    paddingVertical: spacing.sm,
  },
  alarm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  alarmText: { flex: 1, gap: 2 },
  version: { textAlign: 'center' },
});
