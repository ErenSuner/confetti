import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { type as typeScale } from '@/theme/type';
import { Txt } from './Txt';
import { SKIPPED_YEAR, daysInMonth, monthName } from '@/utils/dates';

export const WHEEL_ITEM = 40;
const ITEM = WHEEL_ITEM;
const VISIBLE = 5;
export const WHEEL_HEIGHT = ITEM * VISIBLE;
const HEIGHT = WHEEL_HEIGHT;
export const WHEEL_EDGE = ITEM * Math.floor(VISIBLE / 2);
const EDGE = WHEEL_EDGE;
// How far back the year column goes.
const YEARS_BACK = 110;
// How long a column has to sit still before it counts as settled. Long enough
// to outlast the gap between scroll events, short enough not to feel late.
const SETTLE_MS = 110;

export type DateValue = {
  day: number;
  month: number; // 1-12
  year: number | null; // null when the year is not known
};

export type WheelOption = { value: number; label: string };

// Day, month and year as three wheels side by side.
//
// Each column offers only values that can be real: the day column is as long
// as the chosen month, so there is no 31st of February to pick and nothing to
// validate afterwards. A shorter month pulls a day that no longer fits back to
// the month's last.
export function DateWheel({ value, onChange }: { value: DateValue; onChange: (next: DateValue) => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();

  const maxDay = daysInMonth(value.month, value.year);
  const thisYear = new Date().getFullYear();

  const days: WheelOption[] = Array.from({ length: maxDay }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
  const months: WheelOption[] = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: monthName(new Date(2024, i, 1)),
  }));
  const years: WheelOption[] = [
    { value: SKIPPED_YEAR, label: t('no_year') },
    ...Array.from({ length: YEARS_BACK + 1 }, (_, i) => ({ value: thisYear - i, label: String(thisYear - i) })),
  ];

  const set = (next: Partial<DateValue>) => {
    const merged = { ...value, ...next };
    const fits = daysInMonth(merged.month, merged.year);
    onChange({ ...merged, day: Math.min(merged.day, fits) });
  };

  return (
    <View>
      <View style={styles.labels}>
        <Txt variant="caption" color={c.faint} style={[styles.label, styles.day]}>
          {t('day')}
        </Txt>
        <Txt variant="caption" color={c.faint} style={[styles.label, styles.month]}>
          {t('month')}
        </Txt>
        <Txt variant="caption" color={c.faint} style={[styles.label, styles.year]}>
          {t('year')}
        </Txt>
      </View>
      <View style={styles.wheels}>
        <View pointerEvents="none" style={[styles.band, { backgroundColor: c.surfaceAlt }]} />
        <WheelColumn
          style={styles.day}
          options={days}
          value={value.day}
          onChange={(day) => set({ day })}
          label={t('day')}
        />
        <WheelColumn
          style={styles.month}
          options={months}
          value={value.month}
          onChange={(month) => set({ month })}
          label={t('month')}
        />
        <WheelColumn
          style={styles.year}
          options={years}
          value={value.year ?? SKIPPED_YEAR}
          onChange={(year) => set({ year: year === SKIPPED_YEAR ? null : year })}
          label={t('year')}
        />
      </View>
    </View>
  );
}

// One scrolling column of a wheel. Shared with TimeWheel.
export function WheelColumn({
  options,
  value,
  onChange,
  style,
  label,
}: {
  options: WheelOption[];
  value: number;
  onChange: (next: number) => void;
  style: object;
  label: string;
}) {
  const { c } = useTheme();
  const ref = useRef<any>(null);
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  // Where the column is, for the fade on the items either side of the band.
  const [scrollY] = useState(() => new Animated.Value(index * ITEM));
  // The same, as a plain number for the settle logic, which runs on JS.
  const offset = useRef(index * ITEM);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Read through a ref so a settle that fires after a re-render acts on the
  // current options, not the ones from when the scroll began.
  const latest = useRef({ options, value, onChange });
  useEffect(() => {
    latest.current = { options, value, onChange };
  });

  // A value changed from outside — a day pulled back by a shorter month — has
  // to be shown, so the column follows it.
  useEffect(() => {
    const y = index * ITEM;
    if (Math.abs(offset.current - y) > 1) {
      ref.current?.scrollTo({ y, animated: true });
      offset.current = y;
    }
  }, [index]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const settle = () => {
    const { options: opts, value: current, onChange: change } = latest.current;
    const y = offset.current;
    const i = Math.min(opts.length - 1, Math.max(0, Math.round(y / ITEM)));
    // Snapping does this on phones; the web has no snapping, so it is done by
    // hand everywhere.
    if (Math.abs(y - i * ITEM) > 1) ref.current?.scrollTo({ y: i * ITEM, animated: true });
    if (opts[i] && opts[i].value !== current) change(opts[i].value);
  };

  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
    useNativeDriver: Platform.OS !== 'web',
    listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = e.nativeEvent.contentOffset.y;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(settle, SETTLE_MS);
    },
  });

  const pick = (i: number) => {
    ref.current?.scrollTo({ y: i * ITEM, animated: true });
    offset.current = i * ITEM;
    if (options[i].value !== value) onChange(options[i].value);
  };

  return (
    <Animated.ScrollView
      ref={ref}
      style={[styles.column, style]}
      contentContainerStyle={{ paddingVertical: EDGE }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM}
      decelerationRate="fast"
      scrollEventThrottle={16}
      onScroll={onScroll}
      contentOffset={{ x: 0, y: index * ITEM }}
      onLayout={() => ref.current?.scrollTo({ y: index * ITEM, animated: false })}
      nestedScrollEnabled
      accessibilityLabel={label}
    >
      {options.map((option, i) => {
        // Full strength in the band, fading with every row away from it.
        const opacity = scrollY.interpolate({
          inputRange: [(i - 2) * ITEM, (i - 1) * ITEM, i * ITEM, (i + 1) * ITEM, (i + 2) * ITEM],
          outputRange: [0.18, 0.42, 1, 0.42, 0.18],
          extrapolate: 'clamp',
        });
        return (
          <Pressable
            key={option.value}
            onPress={() => pick(i)}
            style={styles.item}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: option.value === value }}
          >
            <Animated.Text
              numberOfLines={1}
              style={[
                typeScale.body,
                option.value === value && styles.selected,
                { color: c.text, opacity },
              ]}
            >
              {option.label}
            </Animated.Text>
          </Pressable>
        );
      })}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', marginBottom: 4 },
  label: { textAlign: 'center' },
  wheels: { flexDirection: 'row', height: HEIGHT },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: EDGE,
    height: ITEM,
    borderRadius: radius.sm,
  },
  column: { height: HEIGHT },
  day: { flex: 0.8 },
  month: { flex: 1.6 },
  year: { flex: 1.1 },
  item: { height: ITEM, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  selected: { fontWeight: '600' },
});
