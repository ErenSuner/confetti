import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Txt } from './Txt';
import { Icon, type IconName } from './Icon';

// Grouped lists: one white surface per group on the grey desk, hairlines
// between rows, a short title above and an optional note below. Settings,
// forms and the birthday list are all built from these, so every screen keeps
// the same rhythm.

export function ListSection({
  title,
  footer,
  children,
  style,
  inset = spacing.lg,
}: {
  title?: string;
  footer?: ReactNode;
  children: ReactNode;
  style?: ViewStyle;
  // Where the hairline between rows starts: under the text, not under the
  // leading column.
  inset?: number;
}) {
  const { c } = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);

  return (
    <View style={style}>
      {title ? (
        <Txt variant="section" color={c.muted} style={styles.title}>
          {title}
        </Txt>
      ) : null}
      <View style={[styles.group, { backgroundColor: c.surface }]}>
        {rows.map((row, i) => (
          <Fragment key={row.key ?? i}>
            {i > 0 && <View style={[styles.separator, { backgroundColor: c.line, marginLeft: inset }]} />}
            {row}
          </Fragment>
        ))}
      </View>
      {footer ? (
        typeof footer === 'string' ? (
          <Txt variant="footnote" color={c.muted} style={styles.footer}>
            {footer}
          </Txt>
        ) : (
          <View style={styles.footer}>{footer}</View>
        )
      ) : null}
    </View>
  );
}

type RowProps = {
  label: string;
  detail?: string;
  value?: string;
  icon?: IconName;
  right?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  /** For a row that opens something beneath itself: whether it is open. */
  expanded?: boolean;
  destructive?: boolean;
  accessibilityLabel?: string;
};

export function ListRow({
  label,
  detail,
  value,
  icon,
  right,
  onPress,
  expanded,
  chevron = !!onPress && !right && expanded === undefined,
  destructive,
  accessibilityLabel,
}: RowProps) {
  const { c } = useTheme();
  const tint = destructive ? c.danger : c.text;

  const body = (
    <>
      {icon ? <Icon name={icon} size={20} color={destructive ? c.danger : c.muted} /> : null}
      <View style={styles.text}>
        <Txt variant="body" color={tint} numberOfLines={1}>
          {label}
        </Txt>
        {detail ? (
          <Txt variant="footnote" color={c.muted}>
            {detail}
          </Txt>
        ) : null}
      </View>
      {value ? (
        <Txt variant="body" color={c.muted} numberOfLines={1} style={styles.value}>
          {value}
        </Txt>
      ) : null}
      {right}
      {expanded !== undefined ? <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={c.faint} /> : null}
      {chevron ? <Icon name="chevron-forward" size={18} color={c.faint} /> : null}
    </>
  );

  if (!onPress) return <View style={styles.row}>{body}</View>;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.surfaceAlt }]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { marginLeft: spacing.lg, marginBottom: spacing.sm },
  group: { borderRadius: radius.lg, overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth },
  footer: { marginHorizontal: spacing.lg, marginTop: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  // Allowed to shrink, so a long label cannot push its value off the row.
  text: { flex: 1, minWidth: 0, gap: 2 },
  value: { flexShrink: 1, maxWidth: '55%' },
});
