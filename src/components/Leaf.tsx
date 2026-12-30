import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { monthName, weekdayName } from '@/utils/dates';
import { Confetti } from './Confetti';
import { Txt } from './Txt';

const HOLES = 13;

// A page from a tear-off desk calendar, turned to one day.
//
// The month heads the page in calendar red and the day is printed large
// beneath it; on the day itself the figure turns red too. A row of
// perforations along the top edge is the only ornament — it is what makes it
// read as a page rather than a card. On a birthday (`festive`) a little paper
// confetti is scattered behind the print. An important birthday (`important`)
// has the head of its page printed solid red.
export function Leaf({
  date,
  highlight,
  festive,
  important,
  children,
  onPress,
  accessibilityLabel,
}: {
  date: Date;
  highlight?: boolean;
  /** Scatter confetti behind the page; pass a stable seed, such as the person's id. */
  festive?: string;
  /** Print the head of the page solid red. */
  important?: boolean;
  children?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();

  const page = (
    <>
      {festive ? <Confetti seed={festive} /> : null}
      <View style={important && [styles.band, { backgroundColor: c.accentFill }]}>
        <View style={styles.perforation}>
          {Array.from({ length: HOLES }, (_, i) => (
            <View key={i} style={[styles.hole, { backgroundColor: c.bg }]} />
          ))}
        </View>

        <View style={styles.head}>
          <Txt variant="leafMonth" color={important ? c.onAccent : c.accent}>
            {monthName(date)}
          </Txt>
          <Txt variant="callout" color={important ? c.onAccent : c.muted}>
            {weekdayName(date)}
          </Txt>
        </View>
      </View>

      <Txt variant="numeralHero" color={highlight ? c.accent : c.text} style={styles.day}>
        {date.getDate()}
      </Txt>

      {children ? (
        <View style={[styles.foot, { borderTopColor: c.line }]}>{children}</View>
      ) : null}
    </>
  );

  if (!onPress) {
    return <View style={[styles.leaf, { backgroundColor: c.surface }]}>{page}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.leaf,
        { backgroundColor: c.surface },
        pressed && { transform: [{ scale: 0.985 }] },
      ]}
    >
      {page}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  leaf: {
    borderRadius: radius.leaf,
    overflow: 'hidden',
    paddingBottom: spacing.xl,
  },
  band: { paddingBottom: spacing.md, marginBottom: spacing.sm },
  perforation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  hole: { width: 7, height: 7, borderRadius: 3.5 },
  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  day: {
    paddingHorizontal: spacing.xl - 4,
    marginTop: spacing.xs,
  },
  foot: {
    marginTop: spacing.md,
    marginHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
});
