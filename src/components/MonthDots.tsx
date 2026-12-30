import { View, type LayoutChangeEvent } from 'react-native';
import { WEEKDAYS, dotSizes, monthDots } from '@/theme/monthDots';
import { useTheme } from '@/theme/ThemeContext';

// The month of an important birthday in small black dots, its day white and
// ringed. Hidden from screen readers: the date beside it says the same.
export function MonthDots({
  date,
  cell,
  onLayout,
}: {
  date: Date;
  cell: number;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  const { c } = useTheme();
  const { weeks, days } = monthDots(date);
  const sizes = dotSizes(cell);

  const circle = (d: (typeof days)[number], size: number) => ({
    position: 'absolute' as const,
    left: (d.weekday + 0.5) * cell - size / 2,
    top: (d.week + 0.5) * cell - size / 2,
    width: size,
    height: size,
    borderRadius: size / 2,
  });

  return (
    <View
      onLayout={onLayout}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: WEEKDAYS * cell, height: weeks * cell }}
    >
      {days.map((d, i) => (
        <View
          key={i}
          style={[
            circle(d, d.marked ? sizes.marked : sizes.dot),
            { backgroundColor: d.marked ? c.onAccent : c.onAccentInk },
          ]}
        />
      ))}
      {days
        .filter((d) => d.marked)
        .map((d) => (
          <View key="ring" style={[circle(d, sizes.ring), { borderWidth: 1, borderColor: c.onAccent }]} />
        ))}
    </View>
  );
}
