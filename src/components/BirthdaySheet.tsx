import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useClose } from '@/utils/useClose';

import { BirthdayForm, toStoredDate, validate, type BirthdayDraft } from '@/components/BirthdayForm';
import { FormError } from '@/components/FormError';
import { showHeld } from '@/components/HeldNotice';
import { HeaderAction, ScreenHeader } from '@/components/ScreenHeader';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { formatReminderMoment } from '@/utils/dates';
import { importanceFor, type EarlyLead, type Importance } from '@/utils/importance';
import { describeWriteError } from '@/utils/loadError';
import { nextReminderAt } from '@/utils/notifications';
import { useRemindersEnabled } from '@/utils/reminderPreference';
import type { TimeOfDay } from '@/utils/reminderTime';

export type SavedBirthday = {
  name: string;
  date: string;
  importance: Importance;
  earlyLead: EarlyLead;
  time: TimeOfDay;
};

// The sheet both "new" and "edit" open in: Cancel on the left, Save on the
// right, the form between. One screen's worth of work, so one primary action,
// always in reach above the keyboard.
export function BirthdaySheet({
  title,
  initial,
  autoFocus,
  onSave,
  footer,
}: {
  title: string;
  initial: BirthdayDraft;
  autoFocus?: boolean;
  onSave: (birthday: SavedBirthday) => Promise<void>;
  footer?: ReactNode;
}) {
  const { t } = useTranslation();
  const close = useClose();
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  const [remindersOn] = useRemindersEnabled();

  const [draft, setDraft] = useState<BirthdayDraft>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const problem = validate(draft);
    if (problem || !draft.date) {
      setError(t(problem ?? 'pick_a_day_and_a_month'));
      return;
    }

    const saved: SavedBirthday = {
      name: draft.name.trim(),
      date: toStoredDate(draft.date),
      importance: importanceFor(draft.important, draft.earlyLead),
      earlyLead: draft.earlyLead,
      time: draft.time,
    };

    setError(null);
    setSaving(true);
    try {
      await onSave(saved);
      close();
      // The reassurance is the product: say the job has been taken on, and
      // say when the reminder will come rather than leaving them to hope.
      const next = remindersOn ? nextReminderAt(saved.date, saved.importance, new Date(), saved.earlyLead, saved.time) : null;
      showHeld(
        t('saved_name', { name: saved.name }),
        next ? t('next_reminder', { when: formatReminderMoment(next) }) : undefined,
      );
    } catch (e) {
      // What they entered stays exactly where it is.
      setError(describeWriteError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <ScreenHeader
        sheet
        title={title}
        left={<HeaderAction label={t('cancel')} onPress={() => close()} />}
        right={<HeaderAction label={t('save')} strong onPress={save} disabled={saving} />}
      />

      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + spacing.xxl }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.page}>
            <FormError message={error} />
            <BirthdayForm draft={draft} onChange={setDraft} autoFocus={autoFocus} onSubmit={save} />
            {footer}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: spacing.page, paddingTop: spacing.sm },
  page: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.xxl },
});
