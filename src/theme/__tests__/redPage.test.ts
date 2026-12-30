// The print and the confetti of an important birthday's red page.

import { pieceReach, scatterConfetti, type Rect } from '@/theme/confetti';
import { WEEKDAYS, WEEKS, dotGrid, monthDots } from '@/theme/monthDots';
import { dark, light } from '@/theme/tokens';

describe('monthDots', () => {
  it('lays a month out the way a Monday-first calendar does', () => {
    // January 2027 starts on a Friday; the 17th is the Sunday of its third week.
    const days = monthDots(new Date(2027, 0, 17));
    expect(days.findIndex((d) => !d.outside)).toBe(4);
    expect(days.filter((d) => d.marked)).toEqual([{ week: 2, weekday: 6, marked: true, outside: false }]);
  });

  it('is a full rectangle for every month, with all of its days in it', () => {
    for (let month = 0; month < 48; month++) {
      const count = new Date(2027, month + 1, 0).getDate();
      for (const day of [1, count]) {
        const days = monthDots(new Date(2027, month, day));
        expect(new Set(days.map((d) => `${d.week},${d.weekday}`)).size).toBe(WEEKDAYS * WEEKS);
        expect(days.filter((d) => !d.outside)).toHaveLength(count);
        expect(days.filter((d) => d.marked && !d.outside)).toHaveLength(1);
      }
    }
  });
});

describe('dotGrid', () => {
  it('is as tall as asked, evenly spaced, and shrinks or gives way when narrow', () => {
    const grid = dotGrid(95, 200, 3, 8)!;
    expect(grid.height).toBeCloseTo(95);
    expect(grid.width).toBeCloseTo(grid.pitch * 6 + 3);
    expect(dotGrid(95, 80, 3, 8)!.width).toBeCloseTo(80);
    expect(dotGrid(95, 40, 3, 8)).toBeNull();
  });
});

describe('the red paper', () => {
  const luminance = (color: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(color.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  it('keeps white print readable from head to foot', () => {
    for (const c of [light, dark]) {
      for (const paper of [c.accentFill, c.accentFillEnd]) {
        for (const ink of [c.onAccent, c.onAccentMuted]) {
          expect((luminance(ink) + 0.05) / (luminance(paper) + 0.05)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
});

describe('scatterConfetti', () => {
  const size = { width: 340, height: 330 };
  const print: Rect[] = [
    { x: 0, y: 0, width: 340, height: 20 },
    { x: 24, y: 35, width: 60, height: 28 },
    { x: 250, y: 38, width: 66, height: 20 },
    { x: 20, y: 75, width: 120, height: 136 },
    { x: 190, y: 90, width: 126, height: 108 },
    { x: 24, y: 235, width: 180, height: 70 },
  ];

  it('never touches the print or leaves the page', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const p of scatterConfetti(`id-${seed}`, 40, size, print)) {
        const reach = pieceReach(p);
        const x = p.x * size.width;
        const y = p.y * size.height;
        expect(Math.min(x, y, size.width - x, size.height - y)).toBeGreaterThanOrEqual(reach - 0.001);
        const hit = print.some(
          (a) => x + reach > a.x && x - reach < a.x + a.width && y + reach > a.y && y - reach < a.y + a.height,
        );
        expect(hit).toBe(false);
        // A black dot would read as a day of the month.
        expect(p.shape === 'dot' && p.ink === 'text').toBe(false);
      }
    }
  });

  it('uses the whole page', () => {
    const quarters = new Set<string>();
    for (let seed = 0; seed < 20; seed++) {
      for (const p of scatterConfetti(`id-${seed}`, 26, size, print)) quarters.add(`${p.x < 0.5}${p.y < 0.5}`);
    }
    expect(quarters.size).toBe(4);
  });

  it('lies the same way every time', () => {
    expect(scatterConfetti('ada', 26, size, print)).toEqual(scatterConfetti('ada', 26, size, print));
  });

  it('gives up rather than cover a page that is all print', () => {
    expect(scatterConfetti('ada', 26, size, [{ x: 0, y: 0, ...size }])).toEqual([]);
  });
});
