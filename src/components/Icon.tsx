import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '@/theme/ThemeContext';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  style?: React.ComponentProps<typeof Ionicons>['style'];
};

// Ionicons, in their outline cut: thin strokes that sit with the system
// typeface instead of competing with it.
export function Icon({ name, size = 22, color, style }: Props) {
  const { c } = useTheme();
  return <Ionicons name={name} size={size} color={color ?? c.text} style={style} />;
}
