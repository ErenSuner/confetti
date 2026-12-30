import { View, type StyleProp, type ViewStyle } from 'react-native';
import { OUTSIDE_OPACITY, monthDots, type DotGrid, type MonthDot } from '@/theme/monthDots';
import { useTheme } from '@/theme/ThemeContext';

// The month of an important birthday in small black dots, its day white and
// ringed. Hidden from screen readers: the date beside it says the same.
export function MonthDots({ date, grid, style }: { date: Date; grid: DotGrid; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const days = monthDots(date);

  const circle = (d: MonthDot, size: number) => ({
    position: 'absolute' as const,
    left: grid.dot / 2 + d.weekday * grid.pitch - size / 2,
    top: grid.dot / 2 + d.week * grid.pitch - size / 2,
    width: size,
    height: size,
    borderRadius: size / 2,
  });

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: grid.width, height: grid.height }, style]}
    >
      {days.map((d, i) => (
        <View
          key={i}
          style={[
            circle(d, d.marked ? grid.marked : grid.dot),
            { backgroundColor: d.marked ? c.onAccent : c.onAccentInk },
            d.outside && { opacity: OUTSIDE_OPACITY },
          ]}
        />
      ))}
      {days
        .filter((d) => d.marked)
        .map((d) => (
          <View key="ring" style={[circle(d, grid.ring), { borderWidth: 1, borderColor: c.onAccent }]} />
        ))}
    </View>
  );
}
