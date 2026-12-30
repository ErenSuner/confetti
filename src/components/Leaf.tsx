import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { RED_PAGE_AREA } from '@/theme/confetti';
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
// has a page that is red all over, printed in white, with confetti beside the
// figure.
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
  /** A solid red page, printed in white. What is put inside has to follow. */
  important?: boolean;
  children?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  const paper = { backgroundColor: important ? c.accentFill : c.surface };

  const page = (
    <>
      {festive ? (
        <Confetti
          // Marking a birthday important changes where its pieces lie.
          key={important ? 'red' : 'white'}
          seed={festive}
          {...(important && { onAccent: true, count: highlight ? 34 : 20, area: RED_PAGE_AREA })}
        />
      ) : null}
      <View>
        <View style={styles.perforation}>
          {Array.from({ length: HOLES }, (_, i) => (
            <View key={i} style={[styles.hole, { backgroundColor: c.bg }]} />
          ))}
        </View>

        <View style={styles.head}>
          <Txt variant="leafMonth" color={important ? c.onAccent : c.accent}>
            {monthName(date)}
          </Txt>
          <Txt variant="callout" color={important ? c.onAccentMuted : c.muted}>
            {weekdayName(date)}
          </Txt>
        </View>
      </View>

      <Txt variant="numeralHero" color={important ? c.onAccent : highlight ? c.accent : c.text} style={styles.day}>
        {date.getDate()}
      </Txt>

      {children ? (
        <View style={[styles.foot, { borderTopColor: important ? c.onAccentMuted : c.line }]}>{children}</View>
      ) : null}
    </>
  );

  if (!onPress) {
    return <View style={[styles.leaf, paper]}>{page}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.leaf,
        paper,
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
