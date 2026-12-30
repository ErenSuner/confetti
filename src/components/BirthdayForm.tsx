import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { DateWheel, type DateValue } from '@/components/DateWheel';
import { ImportantCard } from '@/components/ImportantCard';
import { ListRow, ListSection } from '@/components/List';
import { OptionList } from '@/components/OptionList';
import { TimeWheel } from '@/components/TimeWheel';
import { Txt } from '@/components/Txt';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { SKIPPED_YEAR, formatBirthDate, formatReminderMoment } from '@/utils/dates';
import { EARLY_LEAD_ORDER, importanceFor, type EarlyLead } from '@/utils/importance';
import { nextReminderAt } from '@/utils/notifications';
import { useNotificationPermission } from '@/utils/notificationPermission';
import { useRemindersEnabled } from '@/utils/reminderPreference';
import {
  DEFAULT_REMINDER_TIME,
  MIDNIGHT,
  earlyTimeFor,
  formatTimeOfDay,
  isMidnight,
  sameTime,
  timeChoice,
  type TimeChoice,
  type TimeOfDay,
} from '@/utils/reminderTime';

export type BirthdayDraft = {
  name: string;
  // Null until a date has been chosen.
  date: DateValue | null;
  // Stands out on screen, and is reminded again on the way to the day.
  important: boolean;
  // How early the first reminder comes, important or not.
  earlyLead: EarlyLead;
  // When this birthday's reminders come. 09:00 for a new one.
  time: TimeOfDay;
};

// The whole of what a birthday is: a name, a date, whether it is important and
// when to be reminded. Shared by the add and edit screens so the two can never
// drift apart.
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
  const [leadOpen, setLeadOpen] = useState(false);
  // Whether "Custom" was picked, which the time alone cannot tell: its wheel
  // starts on the time that was chosen before.
  const [customPicked, setCustomPicked] = useState(false);
  const [timeWheelOpen, setTimeWheelOpen] = useState(false);
  const [remindersOn] = useRemindersEnabled();
  const time = draft.time;
  const permission = useNotificationPermission();

  const openWheel = () => {
    Keyboard.dismiss();
    setLeadOpen(false);
    setTimeWheelOpen(false);
    if (!draft.date) {
      // Starts on today, which is as good a guess as any and better than the
      // 1st of January.
      const now = new Date();
      onChange({ ...draft, date: { day: now.getDate(), month: now.getMonth() + 1, year: null } });
    }
    setWheelOpen(true);
  };

  const toggleWheel = () => (wheelOpen ? setWheelOpen(false) : openWheel());

  const toggleLead = () => {
    Keyboard.dismiss();
    setWheelOpen(false);
    setTimeWheelOpen(false);
    setLeadOpen((open) => !open);
  };

  const changeTime = (next: TimeOfDay) => {
    if (!sameTime(next, draft.time)) onChange({ ...draft, time: next });
  };

  const choice: TimeChoice = customPicked ? 'custom' : timeChoice(time);
  const chooseTime = (next: TimeChoice) => {
    Keyboard.dismiss();
    setWheelOpen(false);
    setLeadOpen(false);
    setCustomPicked(next === 'custom');
    // Tapping "Custom" again puts its wheel away.
    setTimeWheelOpen(next === 'custom' && !timeWheelOpen);
    if (next === 'midnight') changeTime(MIDNIGHT);
    if (next === 'morning') changeTime(DEFAULT_REMINDER_TIME);
  };

  // The promise, in words: when the phone will actually say something. Worked
  // out by the scheduler's own arithmetic, so it is what will happen.
  const stored = draft.date ? toStoredDate(draft.date) : null;
  const next = stored ? nextReminderAt(stored, importanceFor(draft.important, draft.earlyLead), new Date(), draft.earlyLead, time) : null;
  const clock = formatTimeOfDay(time);
  const description = t(descriptionKey(draft.important, draft.earlyLead, isMidnight(time)), {
    early: draft.earlyLead === 'day_of' ? '' : t(`early_long_${draft.earlyLead}`),
    time: clock,
    earlyTime: formatTimeOfDay(earlyTimeFor(time)),
  });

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

      <ImportantCard value={draft.important} onChange={(important) => onChange({ ...draft, important })} />

      <View style={styles.reminders}>
        <ListSection title={t('reminders')}>
          <ListRow
            label={t('early_title')}
            value={t(`early_${draft.earlyLead}`)}
            onPress={toggleLead}
            expanded={leadOpen}
            accessibilityLabel={`${t('early_title')}, ${t(`early_${draft.earlyLead}`)}`}
          />
          {leadOpen ? (
            <Animated.View entering={FadeIn.duration(180)}>
              <OptionList
                accessibilityLabel={t('early_title')}
                options={EARLY_LEAD_ORDER.map((lead) => ({ value: lead, label: t(`early_${lead}`) }))}
                value={draft.earlyLead}
                onChange={(earlyLead) => {
                  onChange({ ...draft, earlyLead });
                  setLeadOpen(false);
                }}
              />
            </Animated.View>
          ) : null}
        </ListSection>

        <ListSection title={t('reminder_time')}>
          <OptionList
            accessibilityLabel={t('reminder_time')}
            options={[
              { value: 'midnight', label: t('time_midnight'), detail: t('time_midnight_detail') },
              { value: 'morning', label: t('time_morning') },
              { value: 'custom', label: t('time_custom'), trailing: choice === 'custom' ? clock : undefined },
            ]}
            value={choice}
            onChange={chooseTime}
          />
          {timeWheelOpen ? (
            <Animated.View entering={FadeIn.duration(180)} style={styles.wheel}>
              <TimeWheel value={draft.time} onChange={changeTime} />
            </Animated.View>
          ) : null}
        </ListSection>
        <View style={styles.notes}>
          <Txt variant="footnote" color={c.muted}>
            {description}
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

// Which sentence describes the reminders the two choices add up to. An
// important birthday is also reminded at 00:00 on the day, unless that is the
// chosen time already.
function descriptionKey(important: boolean, early: EarlyLead, midnight: boolean): string {
  const twice = important && !midnight ? '_important' : '';
  if (early === 'day_of') return `reminder_desc_day${twice}`;
  // The reminders on the way only come when the first one is further out than
  // the last of them, three days ahead.
  if (!important || early === '1_day' || early === '3_days') return `reminder_desc_early${twice}`;
  return `reminder_desc_high${early === '1_week' ? '_week' : ''}${midnight ? '_midnight' : ''}`;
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
  reminders: { gap: spacing.xl },
  notes: { marginHorizontal: spacing.lg, marginTop: -spacing.lg, gap: 4 },
});
