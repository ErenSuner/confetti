import { ActivityIndicator, Pressable, StyleSheet, ViewStyle } from 'react-native';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Txt } from './Txt';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'destructive';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: IconName;
  style?: ViewStyle;
  disabled?: boolean;
  busy?: boolean;
};

// One primary per screen, in the heaviest colour there is. Secondary sits on a
// grey fill and never outweighs it.
export function Button({ label, onPress, variant = 'primary', icon, style, disabled, busy }: Props) {
  const { c } = useTheme();
  const looks: Record<Variant, { bg: string; fg: string }> = {
    primary: { bg: c.inverse, fg: c.onInverse },
    secondary: { bg: c.surfaceAlt, fg: c.text },
    destructive: { bg: c.dangerWash, fg: c.danger },
  };
  const look = looks[variant];
  const inactive = disabled || busy;

  return (
    <Pressable
      onPress={inactive ? undefined : onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: look.bg },
        pressed && !inactive && { opacity: 0.8 },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={look.fg} />
      ) : (
        <>
          {icon && <Icon name={icon} size={19} color={look.fg} />}
          <Txt variant="bodyStrong" color={look.fg}>
            {label}
          </Txt>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    paddingHorizontal: 20,
    borderRadius: radius.md,
  },
});
