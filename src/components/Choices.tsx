import { Pressable, StyleSheet, View } from 'react-native';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import type { SegmentOption } from './Segmented';
import { Txt } from './Txt';

// Mutually exclusive choices that wrap onto as many lines as they need. For
// when there are too many to sit side by side in a Segmented.
export function Choices<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();

  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            accessibilityLabel={option.label}
            style={({ pressed }) => [
              styles.choice,
              { backgroundColor: selected ? c.inverse : c.surface },
              pressed && !selected && { backgroundColor: c.surfaceAlt },
            ]}
          >
            <Txt variant={selected ? 'footnoteStrong' : 'footnote'} color={selected ? c.onInverse : c.text}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
  },
});
