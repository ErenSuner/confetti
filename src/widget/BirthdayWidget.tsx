'use no memo';
// The line above keeps the React Compiler (on in app.json) out of this file.
// The widget library calls these components as plain functions, outside
// React; compiled, they call a memo-cache hook, the call throws, nothing is
// drawn, and the widget sits on the home screen as an empty, see-through box.

import { FlexWidget, OverlapWidget, SvgWidget, TextWidget, type ColorProp } from 'react-native-android-widget';
import { confettiPieces, confettiSvg } from '@/theme/confetti';
import { dark, light, type Palette } from '@/theme/tokens';
import { monthName, monthShort, weekdayName } from '@/utils/dates';
import { daysLongLabel } from '@/utils/countdownLabel';
import type { Upcoming } from '@/utils/upcoming';
import i18n from '@/lib/i18n';

// The home screen widget: the next birthday as a small calendar leaf, the way
// the top of the list shows it. Given room, the next few follow beside it.
//
// Android draws widgets from a fixed set of views, not React Native's, so this
// is built from the widget library's primitives. The look follows the app:
// white leaf (dark in dark mode), the month in calendar red, the day in Barlow
// Condensed, and red on the figure only when the day is today. An important
// birthday has the head of its leaf printed solid red, as in the app.

export const WIDGET_NAME = 'NextBirthday';

// The font file copied into the Android build by the config plugin, named
// without its extension.
const NUMERALS = 'BarlowCondensed_600SemiBold';

const hex = (value: string) => value as ColorProp;

// The widget's corner radius and its inner margin, in dp.
const CORNER = 22;
const PAD = 16;

type Size = { width: number; height: number };

function Leaf({ b, c, size, width }: { b: Upcoming; c: Palette; size: Size; width?: number }) {
  const today = b.daysAway === 0;
  // The figure follows the smaller side, so a tall or wide widget does not
  // blow it up; the leaf stays one compact block, centred in the widget.
  const side = Math.min(size.height, width ?? size.width);
  const figure = Math.max(40, Math.min(64, Math.round(side * 0.34)));

  const head = (
    <FlexWidget
      style={{
        width: 'match_parent',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        ...(b.important && {
          backgroundColor: hex(c.accentFill),
          // Follows the widget's own corners; square where the list begins.
          borderTopLeftRadius: CORNER,
          borderTopRightRadius: width ? 0 : CORNER,
          paddingHorizontal: PAD,
          paddingVertical: 8,
        }),
      }}
    >
      <TextWidget
        text={monthName(b.date)}
        maxLines={1}
        style={{ fontSize: 16, fontFamily: NUMERALS, color: hex(b.important ? c.onAccent : c.accent) }}
      />
      <TextWidget
        text={weekdayName(b.date)}
        maxLines={1}
        style={{ fontSize: 12, color: hex(b.important ? c.onAccent : c.muted) }}
      />
    </FlexWidget>
  );

  // A list rather than a fragment: the widget library cannot draw fragments.
  const print = [
    <TextWidget
      key="day"
      text={String(b.date.getDate())}
      style={{ fontSize: figure, fontFamily: NUMERALS, color: hex(today ? c.accent : c.text) }}
    />,
    <TextWidget
      key="name"
      text={b.name}
      maxLines={1}
      truncate="END"
      style={{ fontSize: 14, fontWeight: '600', color: hex(c.text) }}
    />,
    <TextWidget
      key="countdown"
      text={daysLongLabel(b.daysAway)}
      maxLines={1}
      truncate="END"
      style={{ fontSize: 12, color: hex(today ? c.accent : c.muted) }}
    />,
    ...(b.turningAge
      ? [
          <TextWidget
            key="age"
            text={i18n.t('turns_age', { age: b.turningAge })}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 12, color: hex(c.muted) }}
          />,
        ]
      : []),
  ];

  // The red head runs to the widget's edges, so an important leaf carries its
  // own margins; the page around it has none.
  if (b.important) {
    return (
      <FlexWidget
        style={{ ...(width ? { width: width + PAD * 2 } : { flex: 1 }), height: 'match_parent', flexDirection: 'column' }}
      >
        {head}
        <FlexWidget
          style={{
            flex: 1,
            width: 'match_parent',
            flexDirection: 'column',
            justifyContent: 'center',
            paddingHorizontal: PAD,
          }}
        >
          {print}
        </FlexWidget>
      </FlexWidget>
    );
  }

  return (
    <FlexWidget
      style={{
        ...(width ? { width } : { flex: 1 }),
        height: 'match_parent',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      {head}
      {print}
    </FlexWidget>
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
  // Side by side, the leaf takes what its text needs and the list the rest.
  const leafWidth = wide ? Math.min(150, Math.round(size.width * 0.42)) : undefined;

  const festive = first?.daysAway === 0;
  // An important leaf runs to the edges and brings its own margins.
  const bleed = first?.important ?? false;
  const surface = {
    height: 'match_parent' as const,
    width: 'match_parent' as const,
    backgroundColor: hex(c.surface),
    borderRadius: CORNER,
  };

  const content = (
    <FlexWidget
      clickAction={festive ? undefined : 'OPEN_APP'}
      style={{
        ...(festive ? { height: 'match_parent', width: 'match_parent' } : surface),
        flexDirection: 'row',
        padding: bleed ? 0 : PAD,
      }}
    >
      {first ? <Leaf b={first} c={c} size={size} width={rows.length > 0 ? leafWidth : undefined} /> : <Empty c={c} />}
      {rows.length > 0 ? (
        <FlexWidget
          style={{
            flex: 1,
            height: 'match_parent',
            flexDirection: 'column',
            justifyContent: 'center',
            marginLeft: bleed ? 0 : 14,
            paddingLeft: 14,
            ...(bleed && { paddingRight: PAD }),
            borderLeftWidth: 1,
            borderLeftColor: hex(c.line),
          }}
        >
          {rows.map((b) => (
            <Row key={b.id} b={b} c={c} />
          ))}
        </FlexWidget>
      ) : null}
    </FlexWidget>
  );

  if (!festive) return content;

  // On the day, the same paper confetti as the app's leaf, behind the leaf's
  // half only so the list beside it stays plain.
  const confettiWidth = Math.round(rows.length > 0 && leafWidth ? leafWidth + 32 : size.width);
  const confettiHeight = Math.round(size.height);

  return (
    <OverlapWidget
      clickAction="OPEN_APP"
      style={{ ...surface, overflow: 'hidden' }}
    >
      {confettiWidth > 0 && confettiHeight > 0 ? (
        <SvgWidget
          svg={confettiSvg(confettiPieces(first.id, 18), c, confettiWidth, confettiHeight)}
          style={{ width: confettiWidth, height: confettiHeight }}
        />
      ) : null}
      {content}
    </OverlapWidget>
  );
}

// Both themes; Android picks the one that matches the phone.
export function renderBirthdayWidget(list: Upcoming[], size: Size) {
  return {
    light: <Page list={list} c={light} size={size} />,
    dark: <Page list={list} c={dark} size={size} />,
  };
}
