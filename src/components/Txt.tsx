import { Text as RNText, TextProps } from 'react-native';
import { type as typeScale, type TypeVariant } from '@/theme/type';
import { useTheme } from '@/theme/ThemeContext';

type Props = TextProps & {
  variant?: TypeVariant;
  color?: string;
};

// Text set from the type scale by name. Colour defaults to the theme's text
// colour.
export function Txt({ variant = 'body', color, style, children, ...rest }: Props) {
  const { c } = useTheme();

  return (
    <RNText {...rest} style={[typeScale[variant], { color: color ?? c.text }, style]}>
      {children}
    </RNText>
  );
}
