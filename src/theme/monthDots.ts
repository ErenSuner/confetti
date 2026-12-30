import type { Palette } from './tokens';

// The month as a full calendar grid, one dot a day, with one day marked. The
// print on an important birthday's red page, shared by the home leaf and the
// widget. Always seven columns by six rows, Monday to Sunday: the days of the
// months either side fill the ends in pale, so the block is a clean rectangle
// whatever shape the month has.

export const WEEKDAYS = 7;
export const WEEKS = 6;

/** How dark the neighbouring months' dots are, 0–1. */
export const OUTSIDE_OPACITY = 0.28;

export type MonthDot = { week: number; weekday: number; marked: boolean; outside: boolean };

export function monthDots(date: Date): MonthDot[] {
  const year = date.getFullYear();
  const month = date.getMonth();
  const count = new Date(year, month + 1, 0).getDate();
  const lead = (new Date(year, month, 1).getDay() + 6) % WEEKDAYS;
  return Array.from({ length: WEEKDAYS * WEEKS }, (_, i) => {
    const day = i - lead + 1;
    return {
      week: Math.floor(i / WEEKDAYS),
      weekday: i % WEEKDAYS,
      marked: day === date.getDate(),
      outside: day < 1 || day > count,
    };
  });
}

// Where the figures of Barlow Condensed stand: 0.7 of the type size tall.
export const FIGURE_HEIGHT = 0.7;

export type DotGrid = {
  /** Centre to centre, the same across and down. */
  pitch: number;
  dot: number;
  marked: number;
  ring: number;
  width: number;
  height: number;
};

/**
 * A grid as tall as `height`, outer edge to outer edge, or smaller when
 * `room` is too narrow for that. Null when the dots would run together.
 */
export function dotGrid(height: number, room: number, dot: number, minPitch: number): DotGrid | null {
  const pitch = Math.min((height - dot) / (WEEKS - 1), (room - dot) / (WEEKDAYS - 1));
  if (pitch < minPitch) return null;
  return {
    pitch,
    dot,
    marked: dot * 1.4,
    ring: Math.min(12, pitch * 0.86),
    width: pitch * (WEEKDAYS - 1) + dot,
    height: pitch * (WEEKS - 1) + dot,
  };
}

/** The same dots as SVG shapes, placed with the grid's corner at x, y. */
export function monthDotsSvg(date: Date, c: Palette, x: number, y: number, grid: DotGrid): string {
  const { pitch, dot, marked, ring } = grid;
  return monthDots(date)
    .map((d) => {
      const at = `cx="${(x + dot / 2 + d.weekday * pitch).toFixed(2)}" cy="${(y + dot / 2 + d.week * pitch).toFixed(2)}"`;
      if (!d.marked) {
        const pale = d.outside ? ` fill-opacity="${OUTSIDE_OPACITY}"` : '';
        return `<circle ${at} r="${(dot / 2).toFixed(2)}" fill="${c.onAccentInk}"${pale}/>`;
      }
      return (
        `<circle ${at} r="${(marked / 2).toFixed(2)}" fill="${c.onAccent}"/>` +
        `<circle ${at} r="${(ring / 2 - 0.5).toFixed(2)}" fill="none" stroke="${c.onAccent}" stroke-width="1"/>`
      );
    })
    .join('');
}
