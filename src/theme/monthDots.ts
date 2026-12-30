import type { Palette } from './tokens';

// A month as a calendar lays it out, one dot a day, with one day marked. The
// print on an important birthday's red page, shared by the home leaf and the
// widget. Weeks run Monday to Sunday.

export type MonthDots = {
  weeks: number;
  /** One per day of the month, in order: the week it is in and its weekday, Monday 0. */
  days: { week: number; weekday: number; marked: boolean }[];
};

export const WEEKDAYS = 7;

export function monthDots(date: Date): MonthDots {
  const year = date.getFullYear();
  const month = date.getMonth();
  const count = new Date(year, month + 1, 0).getDate();
  const lead = (new Date(year, month, 1).getDay() + 6) % WEEKDAYS;
  const days = Array.from({ length: count }, (_, i) => ({
    week: Math.floor((lead + i) / WEEKDAYS),
    weekday: (lead + i) % WEEKDAYS,
    marked: i + 1 === date.getDate(),
  }));
  return { weeks: days[count - 1].week + 1, days };
}

/** Diameters in dp for a grid of the given cell size. */
export function dotSizes(cell: number) {
  return { dot: Math.min(4, cell * 0.28), marked: Math.min(5, cell * 0.36), ring: Math.min(12, cell * 0.86) };
}

/** The same dots as SVG shapes, placed with the grid's corner at x, y. */
export function monthDotsSvg(date: Date, c: Palette, x: number, y: number, cell: number): string {
  const { dot, marked, ring } = dotSizes(cell);
  return monthDots(date)
    .days.map((d) => {
      const at = `cx="${(x + (d.weekday + 0.5) * cell).toFixed(1)}" cy="${(y + (d.week + 0.5) * cell).toFixed(1)}"`;
      if (!d.marked) return `<circle ${at} r="${(dot / 2).toFixed(2)}" fill="${c.onAccentInk}"/>`;
      return (
        `<circle ${at} r="${(marked / 2).toFixed(2)}" fill="${c.onAccent}"/>` +
        `<circle ${at} r="${(ring / 2 - 0.5).toFixed(2)}" fill="none" stroke="${c.onAccent}" stroke-width="1"/>`
      );
    })
    .join('');
}
