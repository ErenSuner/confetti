import type * as React from 'react';
import { PixelRatio } from 'react-native';
import { renderBirthdayWidget } from '@/widget/BirthdayWidget';
import { light, dark } from '@/theme/tokens';
import i18n, { SUPPORTED_LANGUAGES } from '@/lib/i18n';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { buildWidgetTree } = require('react-native-android-widget/lib/commonjs/api/build-widget-tree') as {
  buildWidgetTree: (jsx: React.JSX.Element) => { type: string; props: unknown; children?: unknown[] };
};

describe('BirthdayWidget', () => {
  afterAll(async () => {
    await i18n.changeLanguage('en');
  });

  it('builds concrete light and dark widget trees with opaque surfaces when empty', () => {
    const rep = renderBirthdayWidget([], { width: 180, height: 180 });
    const lightTree = buildWidgetTree(rep.light);
    const darkTree = buildWidgetTree(rep.dark);

    expect(lightTree.type).toBe('LinearLayoutWidget');
    expect((lightTree.props as { backgroundColor: string }).backgroundColor.toUpperCase()).toContain(
      light.surface.slice(1).toUpperCase(),
    );
    expect((darkTree.props as { backgroundColor: string }).backgroundColor.toUpperCase()).toContain(
      dark.surface.slice(1).toUpperCase(),
    );
  });

  it('prints an important leaf solid red, at every size and on the day itself', () => {
    const red = light.accentFill.slice(1).toUpperCase();
    for (const daysAway of [0, 5]) {
      const item = { id: '1', name: 'Ada', date: new Date(2026, 7, 3), daysAway, turningAge: 36 };
      const list = [item, { ...item, id: '2', name: 'Grace', daysAway: 12 }];
      for (const width of [150, 320]) {
        const drawn = (important: boolean) =>
          JSON.stringify(
            buildWidgetTree(renderBirthdayWidget(list.map((b) => ({ ...b, important })), { width, height: 180 }).light),
          )
            .toUpperCase()
            .match(new RegExp(`"BACKGROUNDCOLOR":"#[0-9A-F]*${red}`, 'g')) ?? [];
        expect(drawn(false)).toHaveLength(0);
        expect(drawn(true)).toHaveLength(width === 320 ? 2 : 1);
      }
    }
  });

  it('makes the leaf a square card only when the list is beside it', () => {
    const item = { id: '1', name: 'Ada', date: new Date(2026, 7, 3), daysAway: 5, turningAge: 36, important: true };
    const list = [item, { ...item, id: '2', important: false }];
    type Node = { props: { width?: number; height?: number; svgString?: string }; children?: Node[] };
    const leaf = (rows: typeof list, width: number, height: number) =>
      (buildWidgetTree(renderBirthdayWidget(rows, { width, height }).light) as unknown as Node).children![0];

    for (const [width, height] of [[250, 170], [360, 170], [360, 110], [250, 300]]) {
      const { props } = leaf(list, width, height);
      expect(props.width).toBe(props.height);
      expect(props.width!).toBeGreaterThan(0);
      expect(props.width!).toBeLessThanOrEqual(Math.min(height - 20, width / 2));
    }
    expect(leaf(list, 170, 170).props.width).toBe('match_parent');
    // Nobody else to list: the leaf keeps the whole widget.
    expect(leaf([item], 360, 170).props.width).toBe('match_parent');
  });

  it('scatters confetti on the day and on every important leaf', () => {
    const item = { id: '1', name: 'Ada', date: new Date(2026, 7, 3), daysAway: 5, turningAge: 36 };
    const has = (over: object) =>
      JSON.stringify(
        buildWidgetTree(renderBirthdayWidget([{ ...item, important: false, ...over }], { width: 170, height: 170 }).dark),
      ).includes('<svg');
    expect(has({})).toBe(false);
    expect(has({ daysAway: 0 })).toBe(true);
    expect(has({ important: true })).toBe(true);
  });

  it('keeps confetti out of the band the figure and the dots share', () => {
    // Jest's phone has its text size doubled, which leaves no room for the dots.
    const scale = jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(1);
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const b = { id, name: 'Ada', date: new Date(2027, 0, 17), daysAway: 0, important: true };
      const drawn = JSON.stringify(buildWidgetTree(renderBirthdayWidget([b], { width: 190, height: 190 }).light));
      const dots = [...drawn.matchAll(/cy=\\"([\d.]+)\\" r=\\"1\.00\\"/g)].map((m) => Number(m[1]));
      expect(dots).toHaveLength(41);
      const [top, bottom] = [Math.min(...dots), Math.max(...dots)];
      const pieces = [...drawn.matchAll(/translate\([\d.]+ ([\d.]+)\)/g)].map((m) => Number(m[1]));
      expect(pieces.length).toBeGreaterThan(3);
      for (const y of pieces) expect(y < top || y > bottom).toBe(true);
    }
    scale.mockRestore();
  });

  it('rounds the card in step with the widget around it', () => {
    const item = { id: '1', name: 'Ada', date: new Date(2026, 7, 3), daysAway: 5, turningAge: 36 };
    type Node = { props: { borderRadius?: { topLeft: number }; padding?: { left: number } }; children?: Node[] };
    for (const important of [true, false]) {
      const list = [{ ...item, important }, { ...item, id: '2', important }];
      const root = buildWidgetTree(renderBirthdayWidget(list, { width: 360, height: 170 }).light) as unknown as Node;
      const outer = root.props.borderRadius!.topLeft;
      // More than launchers cut away themselves: 28 on Android, 24 / 0.83 on Samsung.
      expect(outer).toBeGreaterThan(28.8);
      expect(root.children![0].props.borderRadius!.topLeft).toBe(outer - 10);
    }
  });

  it('prints the black details on the red leaf only, down to the smallest sizes', () => {
    const ink = light.onAccentInk;
    for (const [width, height] of [[110, 110], [110, 220], [187, 208], [250, 110], [360, 170], [420, 220]]) {
      const drawn = (important: boolean) => {
        const item = { id: '1', name: 'A very long name indeed', date: new Date(2027, 7, 31), daysAway: 5, turningAge: 36, important };
        const list = [item, { ...item, id: '2', important: false }];
        return JSON.stringify(buildWidgetTree(renderBirthdayWidget(list, { width, height }).light));
      };
      expect(drawn(true)).toContain(ink);
      expect(drawn(true)).not.toMatch(/NaN|Infinity|width=\\"-|height=\\"-/);
      expect(drawn(false)).not.toContain('<svg');
    }
  });

  it('renders upcoming birthdays across all 7 supported languages', async () => {
    const items = [
      { id: '1', name: 'Ada', date: new Date(2026, 7, 3), daysAway: 0, turningAge: 36 },
      { id: '2', name: 'Grace', date: new Date(2026, 11, 9), daysAway: 12, turningAge: 40 },
    ];

    for (const lang of SUPPORTED_LANGUAGES) {
      await i18n.changeLanguage(lang.code);
      const rep = renderBirthdayWidget(items, { width: 320, height: 180 });
      const tree = buildWidgetTree(rep.light);
      expect(tree.children?.length).toBe(2);
    }
  });
});
