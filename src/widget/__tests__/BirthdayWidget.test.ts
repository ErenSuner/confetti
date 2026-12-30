import type * as React from 'react';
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

  it('prints the head of an important leaf solid red, at every size and on the day itself', () => {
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
