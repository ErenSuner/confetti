import { Pressable, StyleSheet, View } from 'react-native';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Icon } from './Icon';
import { Txt } from './Txt';

export type ListOption<T extends string> = { value: T; label: string; detail?: string; trailing?: string };

// Mutually exclusive choices as full rows with a tick on the chosen one. Goes
// inside a ListSection, on its own or under the row that opens it.
export function OptionList<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: ListOption<T>[];
  value: T;
  /** Also called when the chosen row is tapped again. */
  onChange: (next: T) => void;
  accessibilityLabel: string;
}) {
  const { c } = useTheme();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((option, i) => {
        const selected = option.value === value;
        return (
          <View key={option.value}>
            {i > 0 ? <View style={[styles.separator, { backgroundColor: c.line }]} /> : null}
            <Pressable
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected, checked: selected }}
              accessibilityLabel={[option.label, option.detail, option.trailing].filter(Boolean).join(', ')}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.surfaceAlt }]}
            >
              <View style={styles.text}>
                <Txt variant={selected ? 'bodyStrong' : 'body'}>{option.label}</Txt>
                {option.detail ? (
                  <Txt variant="footnote" color={c.muted}>
                    {option.detail}
                  </Txt>
                ) : null}
              </View>
              {option.trailing ? (
                <Txt variant="body" color={c.muted}>
                  {option.trailing}
                </Txt>
              ) : null}
              {/* Always takes its room, so nothing shifts when the tick moves. */}
              <View style={styles.tick}>{selected ? <Icon name="checkmark" size={20} color={c.text} /> : null}</View>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  text: { flex: 1, minWidth: 0, gap: 2 },
  tick: { width: 20 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: spacing.lg },
});
