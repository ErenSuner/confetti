// The print and the confetti of an important birthday's red page.

import { pieceReach, scatterConfetti, type Rect } from '@/theme/confetti';
import { monthDots } from '@/theme/monthDots';

describe('monthDots', () => {
  it('lays a month out the way a Monday-first calendar does', () => {
    // January 2027 starts on a Friday; the 17th is the Sunday of its third week.
    const { weeks, days } = monthDots(new Date(2027, 0, 17));
    expect(weeks).toBe(5);
    expect(days).toHaveLength(31);
    expect(days[0]).toEqual({ week: 0, weekday: 4, marked: false });
    expect(days.filter((d) => d.marked)).toEqual([{ week: 2, weekday: 6, marked: true }]);
  });

  it('handles months of every length and shape', () => {
    // Four weeks to the day, a leap February, and a month spread over six weeks.
    expect(monthDots(new Date(2027, 1, 28))).toMatchObject({ weeks: 4 });
    expect(monthDots(new Date(2027, 1, 1)).days).toHaveLength(28);
    expect(monthDots(new Date(2028, 1, 29)).days).toHaveLength(29);
    expect(monthDots(new Date(2027, 7, 1))).toMatchObject({ weeks: 6 });
    expect(monthDots(new Date(2027, 10, 30)).days).toHaveLength(30);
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
