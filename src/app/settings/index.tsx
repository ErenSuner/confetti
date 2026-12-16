import { Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { useClose } from '@/utils/useClose';

import { radius, spacing } from '@/theme/tokens';
import { useTheme, type ThemePref } from '@/theme/ThemeContext';
import { Txt } from '@/components/Txt';
import { Icon } from '@/components/Icon';
import { ListRow, ListSection } from '@/components/List';
import { BackButton, ScreenHeader } from '@/components/ScreenHeader';
import { Segmented } from '@/components/Segmented';
import { useBirthdays } from '@/context/BirthdaysContext';
import { REMINDER_HOUR, syncBirthdayNotifications } from '@/utils/notifications';
import { useNotificationPermission } from '@/utils/notificationPermission';
import { useRemindersEnabled } from '@/utils/reminderPreference';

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
  const { birthdays } = useBirthdays();
  const [remindersOn, setRemindersOn] = useRemindersEnabled();

  const toggleReminders = async (value: boolean) => {
    await setRemindersOn(value);
    // Passed directly rather than read back, which could race the write.
    syncBirthdayNotifications(birthdays, value);
  };

  const language = i18n.language.startsWith('tr') ? 'tr' : 'en';
  const setLanguage = async (next: 'tr' | 'en') => {
    await i18n.changeLanguage(next);
    await AsyncStorage.setItem('app_language', next);
  };

  const time = `${String(REMINDER_HOUR).padStart(2, '0')}:00`;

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

          <ListSection title={t('reminders')} footer={t('reminders_footer', { time })}>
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
            <StackedRow label={t('language')}>
              <Segmented<'tr' | 'en'>
                accessibilityLabel={t('language')}
                value={language}
                onChange={setLanguage}
                options={[
                  { value: 'tr', label: 'Türkçe' },
                  { value: 'en', label: 'English' },
                ]}
              />
            </StackedRow>
          </ListSection>

          <ListSection title={t('section_data')} footer={t('data_footer', { count: birthdays.length })}>
            <ListRow label={t('backup')} onPress={() => router.push('/settings/backup')} />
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
