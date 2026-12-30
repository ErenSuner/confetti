'use no memo';
// The line above keeps the React Compiler (on in app.json) out of this file.
// The widget library calls these components as plain functions, outside
// React; compiled, they call a memo-cache hook, the call throws, nothing is
// drawn, and the widget sits on the home screen as an empty, see-through box.

import { FlexWidget, OverlapWidget, SvgWidget, TextWidget, type ColorProp } from 'react-native-android-widget';
import { RED_PAGE_AREA, confettiPieces, confettiSvg } from '@/theme/confetti';
import { dark, light, type Palette } from '@/theme/tokens';
import { monthName, monthShort, weekdayName } from '@/utils/dates';
import { daysLongLabel } from '@/utils/countdownLabel';
import type { Upcoming } from '@/utils/upcoming';
import i18n from '@/lib/i18n';

// The home screen widget: the next birthday as a small calendar leaf, the way
// the top of the list shows it. On its own the leaf is the whole widget. Given
// room, it becomes a square card with the next few birthdays beside it.
//
// Android draws widgets from a fixed set of views, not React Native's, so this
// is built from the widget library's primitives. The look follows the app:
// white leaf (dark in dark mode), the month in calendar red, the day in Barlow
// Condensed, and red on the figure only when the day is today. An important
// birthday's leaf is red all over, printed in white, with confetti beside the
// figure.

export const WIDGET_NAME = 'NextBirthday';

// The font file copied into the Android build by the config plugin, named
// without its extension.
const NUMERALS = 'BarlowCondensed_600SemiBold';

const hex = (value: string) => value as ColorProp;

// The widget's corner radius and the leaf's inner margin, in dp.
const CORNER = 22;
const PAD = 16;

// The square card on a wide widget: the gap around it, its corners, which
// follow the widget's own at that distance, and its inner margin.
const CARD_GAP = 10;
const CARD_CORNER = 14;
const CARD_PAD = 12;

type Size = { width: number; height: number };

// The leaf, either as the whole widget or, with `card`, as a square card on it.
function Leaf({ b, c, size, card }: { b: Upcoming; c: Palette; size: Size; card?: boolean }) {
  const today = b.daysAway === 0;
  const red = b.important ?? false;
  // The figure follows the smaller side, so a tall or wide widget does not
  // blow it up; the print stays one compact block, centred in the leaf.
  const side = Math.min(size.height, size.width);
  const figure = Math.max(36, Math.min(64, Math.round(side * (card ? 0.32 : 0.34))));
  const muted = red ? c.onAccentMuted : c.muted;

  const paper = {
    ...(card ? size : { width: 'match_parent' as const, height: 'match_parent' as const }),
    backgroundColor: hex(red ? c.accentFill : card ? c.bg : c.surface),
    borderRadius: card ? CARD_CORNER : CORNER,
  };
  const column = {
    flexDirection: 'column' as const,
    justifyContent: 'center' as const,
    padding: card ? CARD_PAD : PAD,
  };

  // A list rather than a fragment: the widget library cannot draw fragments.
  const print = [
    <FlexWidget
      key="head"
      style={{
        width: 'match_parent',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <TextWidget
        text={monthName(b.date)}
        maxLines={1}
        style={{ fontSize: 16, fontFamily: NUMERALS, color: hex(red ? c.onAccent : c.accent) }}
      />
      <TextWidget text={weekdayName(b.date)} maxLines={1} style={{ fontSize: 12, color: hex(muted) }} />
    </FlexWidget>,
    <TextWidget
      key="day"
      text={String(b.date.getDate())}
      style={{ fontSize: figure, fontFamily: NUMERALS, color: hex(red ? c.onAccent : today ? c.accent : c.text) }}
    />,
    <TextWidget
      key="name"
      text={b.name}
      maxLines={1}
      truncate="END"
      style={{ fontSize: 14, fontWeight: '600', color: hex(red ? c.onAccent : c.text) }}
    />,
    <TextWidget
      key="countdown"
      text={daysLongLabel(b.daysAway)}
      maxLines={1}
      truncate="END"
      style={{ fontSize: 12, color: hex(red ? c.onAccentMuted : today ? c.accent : c.muted) }}
    />,
    // The first line to go when the card is too short for all of them.
    ...(b.turningAge && (!card || size.height >= 140)
      ? [
          <TextWidget
            key="age"
            text={i18n.t('turns_age', { age: b.turningAge })}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 12, color: hex(muted) }}
          />,
        ]
      : []),
  ];

  const width = Math.round(size.width);
  const height = Math.round(size.height);
  // The same paper confetti as the app's leaf: on the day, and always on a red
  // page.
  if (!(today || red) || width <= 0 || height <= 0) {
    return <FlexWidget style={{ ...paper, ...column }}>{print}</FlexWidget>;
  }
  const pieces = red ? confettiPieces(b.id, today ? 22 : 14, RED_PAGE_AREA) : confettiPieces(b.id, 18);

  return (
    <OverlapWidget style={{ ...paper, overflow: 'hidden' }}>
      <SvgWidget svg={confettiSvg(pieces, c, width, height, red)} style={{ width, height }} />
      <FlexWidget style={{ width: 'match_parent', height: 'match_parent', ...column }}>{print}</FlexWidget>
    </OverlapWidget>
  );
}

// An important birthday's date sits on a small red tile, a leaf of its own.
function Row({ b, c }: { b: Upcoming; c: Palette }) {
  return (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
      <FlexWidget
        style={{
          width: 32,
          marginRight: 8,
          flexDirection: 'column',
          alignItems: 'center',
          ...(b.important && { backgroundColor: hex(c.accentFill), borderRadius: 8 }),
        }}
      >
        <TextWidget
          text={String(b.date.getDate())}
          style={{
            fontSize: 22,
            fontFamily: NUMERALS,
            color: hex(b.important ? c.onAccent : b.daysAway === 0 ? c.accent : c.text),
          }}
        />
        <TextWidget text={monthShort(b.date)} style={{ fontSize: 10, color: hex(b.important ? c.onAccent : c.muted) }} />
      </FlexWidget>
      <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
        <TextWidget
          text={b.name}
          maxLines={1}
          truncate="END"
          style={{ fontSize: 13, fontWeight: '600', color: hex(c.text) }}
        />
        <TextWidget text={daysLongLabel(b.daysAway)} maxLines={1} style={{ fontSize: 11, color: hex(c.muted) }} />
      </FlexWidget>
    </FlexWidget>
  );
}

function Empty({ c }: { c: Palette }) {
  return (
    <FlexWidget style={{ flex: 1, height: 'match_parent', flexDirection: 'column', justifyContent: 'center' }}>
      <TextWidget text={i18n.t('widget_empty_title')} style={{ fontSize: 15, fontWeight: '600', color: hex(c.text) }} />
      <TextWidget text={i18n.t('widget_empty_body')} style={{ fontSize: 12, color: hex(c.muted) }} />
    </FlexWidget>
  );
}

function Page({ list, c, size }: { list: Upcoming[]; c: Palette; size: Size }) {
  const [first, ...rest] = list;
  // Beside the leaf only when there is room for both.
  const wide = size.width >= 250;
  const rows = wide ? rest.slice(0, Math.max(1, Math.floor((size.height - 28) / 40))) : [];
  const page = { height: 'match_parent' as const, width: 'match_parent' as const };
  const surface = { ...page, backgroundColor: hex(c.surface), borderRadius: CORNER };

  if (!first) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ ...surface, flexDirection: 'row', padding: PAD }}>
        <Empty c={c} />
      </FlexWidget>
    );
  }

  if (rows.length === 0) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={surface}>
        <Leaf b={first} c={c} size={size} />
      </FlexWidget>
    );
  }

  const side = Math.round(Math.min(size.height - CARD_GAP * 2, size.width * 0.48));

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{ ...surface, flexDirection: 'row', alignItems: 'center', padding: CARD_GAP }}
    >
      <Leaf b={first} c={c} size={{ width: side, height: side }} card />
      <FlexWidget
        style={{
          flex: 1,
          height: 'match_parent',
          flexDirection: 'column',
          justifyContent: 'center',
          marginLeft: 12,
          paddingRight: 6,
        }}
      >
        {rows.map((b) => (
          <Row key={b.id} b={b} c={c} />
        ))}
      </FlexWidget>
    </FlexWidget>
  );
}

// Both themes; Android picks the one that matches the phone.
export function renderBirthdayWidget(list: Upcoming[], size: Size) {
  return {
    light: <Page list={list} c={light} size={size} />,
    dark: <Page list={list} c={dark} size={size} />,
  };
}
