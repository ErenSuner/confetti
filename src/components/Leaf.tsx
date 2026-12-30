import { Children, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { radius, redPaper, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import type { Rect } from '@/theme/confetti';
import { FIGURE_HEIGHT, dotGrid } from '@/theme/monthDots';
import { type as typeScale } from '@/theme/type';
import { monthName, weekdayName } from '@/utils/dates';
import { Confetti } from './Confetti';
import { MonthDots } from './MonthDots';
import { Txt } from './Txt';

const HOLES = 13;

// What two figures of the day take up at the normal text size.
const FIGURE_WIDTH = 124;

// The printed figure inside its line: Barlow Condensed set solid stands on a
// baseline 0.9 of the way down, so its top is at 0.2.
const FIGURE_SIZE = typeScale.numeralHero.fontSize;
const FIGURE_TOP = 0.9 - FIGURE_HEIGHT;
const DOT = 3;

// The printed parts of a page and the part each is measured inside, so that
// confetti can be kept off all of them.
type Boxes = Record<string, Rect & { inside?: string }>;

function placesOf(boxes: Boxes): Rect[] {
  return Object.entries(boxes)
    .filter(([name]) => !GROUPS.includes(name))
    .map(([, box]) => {
      const group = box.inside ? boxes[box.inside] : undefined;
      return { x: box.x + (group?.x ?? 0), y: box.y + (group?.y ?? 0), width: box.width, height: box.height };
    });
}

// Only there to place what is inside them. The figure and the dots are not
// among them: the band they share is kept clear from edge to edge.
const GROUPS = ['head', 'foot'];

// A page from a tear-off desk calendar, turned to one day.
//
// The month heads the page in calendar red and the day is printed large
// beneath it; on the day itself the figure turns red too. A row of
// perforations along the top edge is the only ornament — it is what makes it
// read as a page rather than a card. On a birthday (`festive`) a little paper
// confetti is scattered behind the print. An important birthday (`important`)
// has a page that is red all over: words in white, and in fine black the holes,
// a rule under the month and the month itself in dots, with its day marked.
// Confetti lies above and below the figure, clear of the print.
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
  const { width, fontScale } = useWindowDimensions();
  const [boxes, setBoxes] = useState<Boxes>({});
  const lines = Children.toArray(children);

  const measure = (name: string, inside?: string) =>
    important
      ? (e: LayoutChangeEvent) => {
          const { x, y, width: w, height: h } = e.nativeEvent.layout;
          setBoxes((prev) => {
            const old = prev[name];
            if (old && old.x === x && old.y === y && old.width === w && old.height === h) return prev;
            return { ...prev, [name]: { x, y, width: w, height: h, inside } };
          });
        }
      : undefined;

  // The month in dots: as tall as the figure itself, when the room beside it
  // allows, and level with it.
  const beside = Math.min(width, 560) - spacing.page * 2 - spacing.xl * 2 - FIGURE_WIDTH * fontScale - spacing.md;
  const figure = FIGURE_SIZE * fontScale;
  const grid = important ? dotGrid(figure * FIGURE_HEIGHT, beside, DOT, 8) : null;

  // Nothing is thrown until everything it has to miss has been measured.
  const printed = [
    ...['holes', 'head', 'month', 'weekday', 'rule', 'figure'],
    ...(lines.length > 0 ? ['foot', 'footRule', ...lines.map((_, i) => `line${i}`)] : []),
  ];
  const measured = printed.every((name) => boxes[name]);
  const names = printed.join();
  const avoid = useMemo(
    () => placesOf(Object.fromEntries(names.split(',').flatMap((n) => (boxes[n] ? [[n, boxes[n]]] : [])))),
    [boxes, names],
  );
  const paper = important
    ? { backgroundColor: c.accentFill, experimental_backgroundImage: redPaper(c) }
    : { backgroundColor: c.surface };

  const page = (
    <>
      {festive && !important ? <Confetti seed={festive} /> : null}
      {festive && important && measured ? <Confetti seed={festive} count={highlight ? 28 : 16} avoid={avoid} /> : null}
      <View style={styles.perforation} onLayout={measure('holes')}>
        {Array.from({ length: HOLES }, (_, i) => (
          <View key={i} style={[styles.hole, { backgroundColor: important ? c.onAccentInk : c.bg }]} />
        ))}
      </View>

      <View style={styles.head} onLayout={measure('head')}>
        <Txt variant="leafMonth" color={important ? c.onAccent : c.accent} onLayout={measure('month', 'head')}>
          {monthName(date)}
        </Txt>
        <Txt
          variant="callout"
          color={important ? c.onAccentMuted : c.muted}
          onLayout={measure('weekday', 'head')}
        >
          {weekdayName(date)}
        </Txt>
      </View>
      {important ? (
        <View style={[styles.rule, { backgroundColor: c.onAccentInk }]} onLayout={measure('rule')} />
      ) : null}

      <View style={styles.figure} onLayout={measure('figure')}>
        <Txt
          variant="numeralHero"
          color={important ? c.onAccent : highlight ? c.accent : c.text}
        >
          {date.getDate()}
        </Txt>
        {grid ? (
          <MonthDots
            date={date}
            grid={grid}
            style={{ marginTop: figure * FIGURE_TOP + (figure * FIGURE_HEIGHT - grid.height) / 2 }}
          />
        ) : null}
      </View>

      {lines.length > 0 ? (
        <View style={styles.foot} onLayout={measure('foot')}>
          <View
            style={[styles.footRule, { backgroundColor: important ? c.onAccentInk : c.line }]}
            onLayout={measure('footRule', 'foot')}
          />
          {lines.map((line, i) => (
            // As wide as its words, so the room beside them is known to be free.
            <View key={i} style={styles.line} onLayout={measure(`line${i}`, 'foot')}>
              {line}
            </View>
          ))}
        </View>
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
  rule: { height: 1, marginHorizontal: spacing.xl, marginTop: spacing.sm },
  figure: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingLeft: spacing.xl - 4,
    paddingRight: spacing.xl,
    marginTop: spacing.xs,
  },
  foot: {
    marginTop: spacing.md,
    marginHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    gap: 4,
  },
  footRule: { position: 'absolute', top: 0, left: 0, right: 0, height: StyleSheet.hairlineWidth },
  line: { alignSelf: 'flex-start', maxWidth: '100%' },
});
