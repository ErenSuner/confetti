import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { SimpleBirthday } from '@/data/mock';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { daysChipLabel } from '@/utils/countdownLabel';
import { nextOccurrenceDate, weekdayShort } from '@/utils/dates';
import { Txt } from './Txt';

const DATE_COLUMN = 36;

// Where a row's text starts, for the hairline between rows.
export const ROW_TEXT_INSET = spacing.lg + DATE_COLUMN + spacing.lg;

// One birthday in the list: the day it falls on down the left, as a calendar
// would print it, then the name, then how far away it is.
export function BirthdayRow({ birthday, onPress }: { birthday: SimpleBirthday; onPress: () => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const date = nextOccurrenceDate(birthday.originalDate);
  const isToday = birthday.daysAway === 0;
  const isClose = birthday.daysAway <= 1;
  const important = birthday.importance === 'high';
  const detail = [
    birthday.turningAge ? t('turns_age', { age: birthday.turningAge }) : null,
    important ? t('important') : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[birthday.name, birthday.date, important && t('important')].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.surfaceAlt }]}
    >
      <View style={styles.date}>
        <Txt variant="numeral" color={isToday ? c.accent : c.text}>
          {date.getDate()}
        </Txt>
        <Txt variant="caption" color={isToday ? c.accent : c.muted}>
          {weekdayShort(date)}
        </Txt>
      </View>

      {/* Allowed to shrink, so a long unbroken name cannot push the countdown
          off the row. */}
      <View style={styles.text}>
        <Txt variant="headline" numberOfLines={1}>
          {birthday.name}
        </Txt>
        {detail ? (
          <Txt variant="footnote" color={c.muted} numberOfLines={1}>
            {detail}
          </Txt>
        ) : null}
      </View>

      <Txt
        variant={isClose ? 'calloutStrong' : 'callout'}
        color={isToday ? c.accent : isClose ? c.text : c.muted}
      >
        {daysChipLabel(birthday.daysAway)}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 64,
  },
  date: { width: DATE_COLUMN, alignItems: 'center' },
  text: { flex: 1, minWidth: 0, gap: 1 },
});
