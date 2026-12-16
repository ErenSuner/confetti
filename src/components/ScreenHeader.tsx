import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Txt } from './Txt';
import { Icon } from './Icon';

// A text action in a header bar: "Cancel", "Save".
export function HeaderAction({
  label,
  onPress,
  strong,
  disabled,
}: {
  label: string;
  onPress: () => void;
  strong?: boolean;
  disabled?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [pressed && { opacity: 0.6 }, disabled && { opacity: 0.4 }]}
    >
      <Txt variant={strong ? 'bodyStrong' : 'body'} color={strong ? c.text : c.muted}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function BackButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}
    >
      <Icon name="chevron-back" size={24} color={c.text} />
    </Pressable>
  );
}

// The bar across the top of a pushed screen or a sheet: something on the left,
// the title in the middle, something on the right. The title is centred on
// the screen, not between whatever the sides hold.
//
// `sheet` is for screens presented as a modal. On iOS those open as a card
// below the status bar, so the top inset is already taken care of.
export function ScreenHeader({
  title,
  left,
  right,
  sheet,
}: {
  title: string;
  left?: ReactNode;
  right?: ReactNode;
  sheet?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  const top = sheet && Platform.OS === 'ios' ? spacing.lg : insets.top + spacing.sm;

  return (
    <View style={[styles.bar, { paddingTop: top, backgroundColor: c.bg }]}>
      <View style={styles.inner}>
        <View style={styles.side}>{left}</View>
        <Txt variant="headline" numberOfLines={1} style={styles.title} accessibilityRole="header">
          {title}
        </Txt>
        <View style={[styles.side, styles.sideRight]}>{right}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.md,
  },
  // Kept to the width of the page below it, so on a wide screen the actions
  // stay over the content they act on.
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  side: { width: 88, flexDirection: 'row', alignItems: 'center' },
  sideRight: { justifyContent: 'flex-end' },
  title: { flex: 1, textAlign: 'center' },
  back: { marginLeft: -6 },
});
