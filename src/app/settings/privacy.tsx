import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useClose } from '@/utils/useClose';

import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { BackButton, ScreenHeader } from '@/components/ScreenHeader';
import { Txt } from '@/components/Txt';

const CONTACT_EMAIL = 'erenn.suner@gmail.com';

export default function PrivacyPolicy() {
  const { t } = useTranslation();
  const close = useClose();
  const insets = useSafeAreaInsets();
  const { c } = useTheme();

  const sections: { title: string; body: string }[] = [
    { title: t('privacy_storage_title'), body: t('privacy_storage_body') },
    { title: t('privacy_permissions_title'), body: t('privacy_permissions_body') },
    { title: t('privacy_backups_title'), body: t('privacy_backups_body') },
    { title: t('privacy_delete_title'), body: t('privacy_delete_body') },
  ];

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <ScreenHeader title={t('privacy_policy')} left={<BackButton label={t('back')} onPress={() => close()} />} />

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <View style={styles.page}>
          <View style={[styles.card, { backgroundColor: c.surface }]}>
            <Txt variant="bodyStrong">{t('privacy_summary')}</Txt>
          </View>

          {sections.map((section) => (
            <View key={section.title} style={styles.section}>
              <Txt variant="section" color={c.muted} style={styles.sectionTitle}>
                {section.title}
              </Txt>
              <View style={[styles.card, { backgroundColor: c.surface }]}>
                <Txt variant="body" color={c.text}>
                  {section.body}
                </Txt>
              </View>
            </View>
          ))}

          <Pressable
            onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(() => {})}
            accessibilityRole="link"
            style={({ pressed }) => [styles.contact, pressed && { opacity: 0.7 }]}
          >
            <Txt variant="footnote" color={c.muted}>
              {t('privacy_contact', { email: CONTACT_EMAIL })}
            </Txt>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: spacing.page, paddingTop: spacing.sm },
  page: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.xl },
  section: { gap: spacing.sm },
  sectionTitle: { marginLeft: spacing.lg },
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  contact: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
});
