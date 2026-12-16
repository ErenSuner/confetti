import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { DateWheel, type DateValue } from '@/components/DateWheel';
import { ListSection } from '@/components/List';
import { Segmented } from '@/components/Segmented';
import { Txt } from '@/components/Txt';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { SKIPPED_YEAR, formatBirthDate, formatReminderMoment } from '@/utils/dates';
import { EARLY_LEAD_ORDER, IMPORTANCE_ORDER, type EarlyLead, type Importance } from '@/utils/importance';
import { nextReminderAt } from '@/utils/notifications';
import { useNotificationPermission } from '@/utils/notificationPermission';
import { useRemindersEnabled } from '@/utils/reminderPreference';

export type BirthdayDraft = {
  name: string;
  // Null until a date has been chosen.
  date: DateValue | null;
  importance: Importance;
  // How early the first reminder comes. Kept while another level is chosen,
  // so switching back to important finds it where it was.
  earlyLead: EarlyLead;
};

// The whole of what a birthday is: three fields, shared by the add and edit
// screens so the two can never drift apart.
export function BirthdayForm({
  draft,
  onChange,
  autoFocus,
  onSubmit,
}: {
  draft: BirthdayDraft;
  onChange: (next: BirthdayDraft) => void;
  autoFocus?: boolean;
  onSubmit?: () => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const [wheelOpen, setWheelOpen] = useState(false);
  const [remindersOn] = useRemindersEnabled();
  const permission = useNotificationPermission();

  const openWheel = () => {
    Keyboard.dismiss();
    if (!draft.date) {
      // Starts on today, which is as good a guess as any and better than the
      // 1st of January.
      const now = new Date();
      onChange({ ...draft, date: { day: now.getDate(), month: now.getMonth() + 1, year: null } });
    }
    setWheelOpen(true);
  };

  const toggleWheel = () => (wheelOpen ? setWheelOpen(false) : openWheel());

  // The promise, in words: when the phone will actually say something. Worked
  // out by the scheduler's own arithmetic, so it is what will happen.
  const stored = draft.date ? toStoredDate(draft.date) : null;
  const next = stored ? nextReminderAt(stored, draft.importance, new Date(), draft.earlyLead) : null;
  const important = draft.importance === 'high';

  let promise: { text: string; warn?: boolean; onPress?: () => void } | null = null;
  if (permission.status === 'denied') {
    promise = { text: t('permission_off_title'), warn: true, onPress: permission.request };
  } else if (!remindersOn) {
    promise = { text: t('reminders_off_note') };
  } else if (next) {
    promise = { text: t('next_reminder', { when: formatReminderMoment(next) }) };
  }

  return (
    <View style={styles.form}>
      <ListSection>
        <TextInput
          value={draft.name}
          onChangeText={(name) => onChange({ ...draft, name })}
          placeholder={t('name_placeholder')}
          placeholderTextColor={c.faint}
          autoFocus={autoFocus}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType={draft.date ? 'done' : 'next'}
          onSubmitEditing={() => (draft.date ? onSubmit?.() : openWheel())}
          accessibilityLabel={t('name')}
          style={[styles.input, { color: c.text }]}
        />
        <Pressable
          onPress={toggleWheel}
          accessibilityRole="button"
          accessibilityLabel={t('birthday_date')}
          accessibilityState={{ expanded: wheelOpen }}
          style={({ pressed }) => [styles.dateRow, pressed && { backgroundColor: c.surfaceAlt }]}
        >
          <Txt variant="body">{t('birthday_date')}</Txt>
          <Txt variant="body" color={wheelOpen ? c.accent : stored ? c.text : c.faint}>
            {stored ? formatBirthDate(stored) : t('choose')}
          </Txt>
        </Pressable>
        {wheelOpen && draft.date ? (
          <Animated.View entering={FadeIn.duration(180)} style={styles.wheel}>
            <DateWheel value={draft.date} onChange={(date) => onChange({ ...draft, date })} />
          </Animated.View>
        ) : null}
      </ListSection>

      <View>
        <Txt variant="section" color={c.muted} style={styles.sectionTitle}>
          {t('reminder')}
        </Txt>
        <Segmented
          accessibilityLabel={t('reminder')}
          options={IMPORTANCE_ORDER.map((level) => ({ value: level, label: t(`reminder_${level}`) }))}
          value={draft.importance}
          onChange={(importance) => onChange({ ...draft, importance })}
        />
        {important ? (
          <Animated.View entering={FadeIn.duration(180)} style={styles.early}>
            <Txt variant="footnote" color={c.muted} style={styles.earlyTitle}>
              {t('early_title')}
            </Txt>
            <Segmented
              accessibilityLabel={t('early_title')}
              options={EARLY_LEAD_ORDER.map((lead) => ({ value: lead, label: t(`early_${lead}`) }))}
              value={draft.earlyLead}
              onChange={(earlyLead) => onChange({ ...draft, earlyLead })}
            />
          </Animated.View>
        ) : null}
        <View style={styles.notes}>
          <Txt variant="footnote" color={c.muted}>
            {important
              ? draft.earlyLead === '1_week'
                ? t('reminder_desc_high_week')
                : t('reminder_desc_high', { early: t(`early_long_${draft.earlyLead}`) })
              : t(`reminder_desc_${draft.importance}`)}
          </Txt>
          {promise ? (
            <Pressable onPress={promise.onPress} disabled={!promise.onPress}>
              <Txt variant="footnoteStrong" color={promise.warn ? c.danger : c.text}>
                {promise.text}
              </Txt>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

// What the form says is wrong, or null when it is ready to save. Returned as a
// translation key so the caller decides when to show it — validating on every
// keystroke would tell the user their empty form is empty.
export function validate(draft: BirthdayDraft): string | null {
  if (!draft.name.trim()) return 'give_the_birthday_a_name';
  if (!draft.date) return 'pick_a_day_and_a_month';
  return null;
}

// 'YYYY-MM-DD', with a skipped year stored as 1000. The birthday still cycles
// yearly; it just carries no age.
export function toStoredDate(date: DateValue): string {
  const year = date.year && date.year > SKIPPED_YEAR ? date.year : SKIPPED_YEAR;
  return `${year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

export function fromStoredDate(stored: string): DateValue {
  const [year, month, day] = stored.split('-').map(Number);
  return { day, month, year: year > SKIPPED_YEAR ? year : null };
}

const styles = StyleSheet.create({
  form: { gap: spacing.xxl },
  input: {
    fontSize: 17,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  wheel: { paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  sectionTitle: { marginLeft: spacing.lg, marginBottom: spacing.sm },
  early: { marginTop: spacing.lg },
  earlyTitle: { marginLeft: spacing.lg, marginBottom: spacing.sm },
  notes: { marginHorizontal: spacing.lg, marginTop: spacing.sm, gap: 4 },
});
