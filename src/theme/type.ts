import { Platform, TextStyle } from 'react-native';

// Two voices. Words are set in the phone's own typeface — San Francisco on
// iOS, Roboto on Android — so the app reads as part of the phone rather than a
// website inside it. Numbers are set in Barlow Condensed, the tall narrow
// figures a desk calendar prints its days in. The two never mix in one line.
//
// Font keys map to the assets loaded in src/app/_layout.tsx.
export const fonts = {
  numeralMedium: 'BarlowCondensed_500Medium',
  numeralSemiBold: 'BarlowCondensed_600SemiBold',
  numeralBold: 'BarlowCondensed_700Bold',
} as const;

// Android pads text with room for accents above and below the line box,
// which pushes condensed figures off their baseline. Off for numerals only.
const tightNumerals: TextStyle = Platform.select({
  android: { includeFontPadding: false },
  default: {},
}) as TextStyle;

export const type = {
  /** The one title on a main screen. */
  largeTitle: { fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6 },
  /** Names on the leaf; titles of pushed screens. */
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3 },
  /** A row's primary line. */
  headline: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  calloutStrong: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  /** Secondary lines, section footers. */
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  footnoteStrong: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  /** Section titles above grouped lists. Sentence case, never capitals. */
  section: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 15, fontWeight: '500' },

  /** The day on the calendar leaf. */
  numeralHero: {
    fontFamily: fonts.numeralSemiBold,
    fontSize: 136,
    lineHeight: 136,
    letterSpacing: -2,
    ...tightNumerals,
  },
  /** The month at the head of the leaf. */
  leafMonth: {
    fontFamily: fonts.numeralSemiBold,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: 0.2,
    ...tightNumerals,
  },
  /** The day in a list row's date column. */
  numeral: {
    fontFamily: fonts.numeralSemiBold,
    fontSize: 28,
    lineHeight: 30,
    ...tightNumerals,
  },
  /** Countdowns beside a row. */
  numeralSmall: {
    fontFamily: fonts.numeralMedium,
    fontSize: 20,
    lineHeight: 24,
    ...tightNumerals,
  },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;
