// Birthleaf tokens.
//
// The look is a page-a-day desk calendar: white leaves on a quiet grey desk,
// black print, and one red — the red a calendar prints its special days in.
// Red print means "the day" and nothing else, apart from the one destructive
// action. The page of an important birthday is red all over.
// Everything else is neutral, so the day stands out when it comes.
//
// Both themes are first-class and every colour is semantic; the provider swaps
// them at runtime (src/theme/ThemeContext.tsx).
import { Platform } from 'react-native';

export type Palette = {
  /** Screen background — the desk the leaves sit on. */
  bg: string;
  /** Leaves, grouped lists, sheets. */
  surface: string;
  /** Filled controls on a surface or bg: search field, segmented track. */
  surfaceAlt: string;
  /** Hairline separators inside a surface. */
  line: string;
  /** Rules that must read: the selection band in the date wheel. */
  lineStrong: string;

  text: string;
  muted: string;
  faint: string;

  /** Calendar red — the day itself. Text and icons on bg and surface. */
  accent: string;
  /** A tint of the red, behind red text. */
  accentWash: string;
  /** Solid red behind `onAccent` print: an important birthday's page. */
  accentFill: string;
  /** What `accentFill` deepens to at the foot of a page. */
  accentFillEnd: string;
  onAccent: string;
  /** Secondary print on `accentFill`. */
  onAccentMuted: string;
  /** The fine black print on `accentFill`: holes, rules, the dots of the month. */
  onAccentInk: string;
  /** The lighter red of paper confetti on `accentFill`. */
  confettiSoft: string;

  /** The heaviest surface: primary buttons, the add button, notices. */
  inverse: string;
  onInverse: string;
  onInverseMuted: string;

  danger: string;
  dangerWash: string;

  overlay: string;
};

export const light: Palette = {
  bg: '#F1F1F2',
  surface: '#FFFFFF',
  surfaceAlt: '#E7E7EA',
  line: '#E3E3E6',
  lineStrong: '#CACACF',

  text: '#141416',
  muted: '#66666E',
  faint: '#9E9EA6',

  accent: '#D7312E',
  accentWash: '#FBEAE9',
  accentFill: '#CF2C29',
  accentFillEnd: '#B92421',
  onAccent: '#FFFFFF',
  onAccentMuted: '#FFEBEA',
  onAccentInk: '#1D1D20',
  confettiSoft: '#FF9F99',

  inverse: '#1D1D20',
  onInverse: '#FFFFFF',
  onInverseMuted: '#A8A8B0',

  danger: '#D7312E',
  dangerWash: '#FBEAE9',

  overlay: 'rgba(10, 10, 12, 0.4)',
};

export const dark: Palette = {
  bg: '#0E0F11',
  surface: '#1A1B1E',
  surfaceAlt: '#27282C',
  line: '#2C2D31',
  lineStrong: '#404147',

  text: '#F2F2F3',
  muted: '#9C9CA4',
  faint: '#66666E',

  accent: '#FF5B52',
  accentWash: '#3A1715',
  accentFill: '#C9302C',
  accentFillEnd: '#B02825',
  onAccent: '#FFFFFF',
  onAccentMuted: '#FFEBEA',
  onAccentInk: '#1D1D20',
  confettiSoft: '#FF9F99',

  inverse: '#F2F2F3',
  onInverse: '#141416',
  onInverseMuted: '#5E5E66',

  danger: '#FF5B52',
  dangerWash: '#3A1715',

  overlay: 'rgba(0, 0, 0, 0.6)',
};

/** The red page's paper: a faint deepening from head to foot. */
export const redPaper = (c: Palette) => `linear-gradient(to bottom, ${c.accentFill}, ${c.accentFillEnd})`;

export const spacing = {
  unit: 4,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  page: 20,
} as const;

// Shape follows hierarchy: the leaf is the softest thing on screen, lists are
// a step tighter, controls tighter again.
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  leaf: 20,
  full: 9999,
} as const;

/** Content sits flat: surfaces are separated by value, not by shadow. */
export function cardShadow(_mode: 'light' | 'dark') {
  return {};
}

/** Lift for the few things that float over content: the add button, notices. */
export function floatShadow(mode: 'light' | 'dark') {
  return Platform.select({
    web: {
      boxShadow:
        mode === 'dark' ? '0 8px 28px rgba(0, 0, 0, 0.55)' : '0 8px 28px rgba(20, 20, 22, 0.18)',
    },
    default: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: mode === 'dark' ? 0.5 : 0.16,
      shadowRadius: 16,
      elevation: 6,
    },
  }) as object;
}
