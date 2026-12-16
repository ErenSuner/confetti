import { StyleSheet, Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Txt } from '@/components/Txt';
import { Icon } from '@/components/Icon';

type Props = {
  message?: string | null;
  onRetry?: () => void;
  retryLabel?: string;
};

// What went wrong, next to the thing that failed, with a way out when there is
// one. Stays on screen until the problem is gone instead of interrupting.
export function FormError({ message, onRetry, retryLabel }: Props) {
  const { t } = useTranslation();
  const { c } = useTheme();
  if (!message) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(160)}
      exiting={FadeOut.duration(120)}
      accessibilityRole="alert"
      style={[styles.box, { backgroundColor: c.dangerWash }]}
    >
      <Icon name="alert-circle" size={18} color={c.danger} />
      <View style={styles.text}>
        <Txt variant="callout" color={c.danger}>
          {message}
        </Txt>
      </View>
      {onRetry && (
        <Pressable
          onPress={onRetry}
          hitSlop={8}
          accessibilityRole="button"
          style={({ pressed }) => pressed && { opacity: 0.6 }}
        >
          <Txt variant="calloutStrong" color={c.danger}>
            {retryLabel ?? t('try_again')}
          </Txt>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  text: { flex: 1 },
});
