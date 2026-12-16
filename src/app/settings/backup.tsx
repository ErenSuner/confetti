import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useClose } from '@/utils/useClose';

import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { ListRow, ListSection } from '@/components/List';
import { BackButton, ScreenHeader } from '@/components/ScreenHeader';
import { Txt } from '@/components/Txt';
import { useBirthdays } from '@/context/BirthdaysContext';
import { BackupFormatError } from '@/utils/backup';
import { describeWriteError } from '@/utils/loadError';

// Backing up and restoring, as text.
//
// The list lives on this phone and nowhere else, so this is the only way it
// survives the phone. Sharing hands the backup to whatever the owner keeps
// things in; restoring takes it back by paste.
export default function Backup() {
  const { t } = useTranslation();
  const close = useClose();
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  const { exportBackup, importBackup } = useBirthdays();

  const [fallback, setFallback] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const share = async () => {
    const backup = exportBackup();
    try {
      // Browsers without the Web Share API have no sheet to open.
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && !('share' in navigator)) {
        throw new Error('Share unavailable');
      }
      await Share.share({ message: backup, title: t('backup_share_title') });
    } catch {
      // Shown instead, to copy by hand.
      setFallback(backup);
    }
  };

  const restore = async () => {
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const { added, skipped } = await importBackup(text);
      const lines =
        added === 0
          ? [t('restore_nothing')]
          : [t('restore_added', { count: added }), ...(skipped > 0 ? [t('restore_skipped', { count: skipped })] : [])];
      setResult(lines.join(' '));
      setText('');
    } catch (e) {
      // The pasted text stays where it is, to fix or replace.
      setError(e instanceof BackupFormatError ? t('restore_invalid') : describeWriteError(e, 'import'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <ScreenHeader title={t('backup_title')} left={<BackButton label={t('back')} onPress={() => close()} />} />

      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + spacing.xxl }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.page}>
            <ListSection title={t('export_section')} footer={t('export_footer')}>
              <ListRow label={t('export_button')} icon="share-outline" onPress={share} chevron={false} />
            </ListSection>

            {fallback ? (
              <View style={styles.fallback}>
                <Txt variant="footnote" color={c.muted}>
                  {t('export_fallback')}
                </Txt>
                <TextInput
                  value={fallback}
                  editable={false}
                  multiline
                  selectTextOnFocus
                  style={[styles.box, styles.fallbackBox, { backgroundColor: c.surface, color: c.text }]}
                />
              </View>
            ) : null}

            <View>
              <Txt variant="section" color={c.muted} style={styles.sectionTitle}>
                {t('restore_section')}
              </Txt>
              <TextInput
                value={text}
                onChangeText={(next) => {
                  setText(next);
                  setResult(null);
                }}
                placeholder={t('restore_placeholder')}
                placeholderTextColor={c.faint}
                multiline
                autoCapitalize="none"
                autoCorrect={false}
                textAlignVertical="top"
                accessibilityLabel={t('restore_placeholder')}
                style={[styles.box, { backgroundColor: c.surface, color: c.text }]}
              />
              <Txt variant="footnote" color={c.muted} style={styles.footer}>
                {t('restore_footer')}
              </Txt>
            </View>

            <FormError message={error} />
            {result ? (
              <Txt variant="calloutStrong" accessibilityLiveRegion="polite" style={styles.result}>
                {result}
              </Txt>
            ) : null}

            <Button
              label={t('restore_button')}
              onPress={restore}
              busy={busy}
              disabled={text.trim().length === 0}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: spacing.page, paddingTop: spacing.sm },
  page: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.xl },
  sectionTitle: { marginLeft: spacing.lg, marginBottom: spacing.sm },
  box: {
    minHeight: 132,
    borderRadius: radius.lg,
    padding: spacing.lg,
    fontSize: 14,
    lineHeight: 20,
  },
  fallback: { gap: spacing.sm },
  fallbackBox: { maxHeight: 220 },
  footer: { marginHorizontal: spacing.lg, marginTop: spacing.sm },
  result: { marginHorizontal: spacing.lg },
});
