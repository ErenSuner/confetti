import { View, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Txt } from '@/components/Txt';
import { useUndo } from '@/context/UndoContext';

// Mounted at the root so it survives navigation — deleting from the edit sheet
// closes it, and the offer to undo has to come along to the list.
export function UndoSnackbar() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { c, floatShadow } = useTheme();
  const { pending, undo } = useUndo();

  if (!pending) return null;

  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      exiting={FadeOutDown.duration(160)}
      pointerEvents="box-none"
      style={[styles.wrap, { paddingBottom: insets.bottom + 96 }]}
    >
      <View style={[styles.bar, { backgroundColor: c.inverse }, floatShadow]} accessibilityLiveRegion="polite">
        <Txt variant="callout" color={c.onInverse} style={styles.message} numberOfLines={2}>
          {pending.message}
        </Txt>
        <Pressable
          onPress={undo}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t('undo')}
          style={({ pressed }) => pressed && { opacity: 0.6 }}
        >
          <Txt variant="calloutStrong" color={c.onInverse} style={styles.undo}>
            {t('undo')}
          </Txt>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.page,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    width: '100%',
    maxWidth: 520,
  },
  message: { flex: 1 },
  undo: { textDecorationLine: 'underline' },
});
