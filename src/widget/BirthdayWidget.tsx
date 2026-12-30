'use no memo';
// The line above keeps the React Compiler (on in app.json) out of this file.
// The widget library calls these components as plain functions, outside
// React; compiled, they call a memo-cache hook, the call throws, nothing is
// drawn, and the widget sits on the home screen as an empty, see-through box.

import { PixelRatio } from 'react-native';
import { FlexWidget, OverlapWidget, SvgWidget, TextWidget, type ColorProp } from 'react-native-android-widget';
import { confettiPieces, confettiShapes, confettiSvg, scatterConfetti, svgPage, type Rect } from '@/theme/confetti';
import { FIGURE_HEIGHT, dotGrid, monthDotsSvg } from '@/theme/monthDots';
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
// birthday's leaf is red all over: words in white, and in fine black the holes,
// a rule and the month in dots, with confetti above and below the figure.

export const WIDGET_NAME = 'NextBirthday';

// The font file copied into the Android build by the config plugin, named
// without its extension.
const NUMERALS = 'BarlowCondensed_600SemiBold';

const hex = (value: string) => value as ColorProp;

// The widget's corner radius and the leaf's inner margin, in dp. Launchers cut
// widgets to a radius of their own, at most 28 on Android and, with the size
// Samsung draws them at, 29 here. Ours is just rounder than either, so the
// corner that shows is always this one.
const CORNER = 30;
const PAD = 16;

// The square card on a wide widget: the gap around it, its corners and its
// inner margin. Two rounded corners run parallel when they share a centre: the
// inner radius is the outer one less the gap between them.
const CARD_GAP = 14;
const CARD_CORNER = CORNER - CARD_GAP;
const CARD_PAD = 12;

type Size = { width: number; height: number };

// Lines of the red page in dp at the normal text size: how tall each is.
const HEAD = 21;
const NAME = 20;
const LINE = 17;
// The holes along its top edge, and the rule under the month with its margins.
const HOLES = 9;
const HOLE = 4;
const RULE = 9;
const MIN_FIGURE = 34;
// Where the printed figure starts in its line, in type sizes: the font's ascent
// (1.075) less the height of the figure.
const FIGURE_TOP = 1.075 - FIGURE_HEIGHT;
const DOT = 2;

// Room for a text on the red page. Nothing can be measured in a widget, so
// this errs on the wide side.
const roomFor = (text: string, fontSize: number, scale: number, most: number) =>
  Math.min(most, text.length * fontSize * scale * 0.62 + 4);

// An important birthday's leaf. Every line has a set height, so that where the
// words are is known and the black print and the confetti can go around them.
function RedLeaf({ b, c, size, card }: { b: Upcoming; c: Palette; size: Size; card?: boolean }) {
  const width = Math.max(1, Math.round(size.width));
  const height = Math.max(1, Math.round(size.height));
  const pad = card ? CARD_PAD : PAD;
  const inner = Math.max(1, width - pad * 2);
  const scale = PixelRatio.getFontScale();
  const corner = card ? CARD_CORNER : CORNER;

  // What is left for the figure once the words have their room. The age is
  // the first to go when that is too little.
  const holesEnd = pad + HOLE;
  const free = height - holesEnd - pad;
  const words = (HEAD + NAME + LINE) * scale + RULE;
  const wanted = Math.max(MIN_FIGURE, Math.min(72, Math.min(width, height) * 0.36));
  const age = b.turningAge && free - words - LINE * scale >= Math.min(wanted, 44) * 1.15 ? b.turningAge : null;
  const room = free - words - (age ? LINE * scale : 0);
  const figure = Math.max(MIN_FIGURE, Math.min(wanted, room / 1.15));
  const figureHeight = figure * 1.15;
  const total = words + (age ? LINE * scale : 0) + figureHeight;
  const top = holesEnd + Math.max(0, (free - total) / 2);

  const head = monthName(b.date);
  const weekday = weekdayName(b.date);
  const day = String(b.date.getDate());
  const countdown = daysLongLabel(b.daysAway);
  const ageText = age ? i18n.t('turns_age', { age }) : '';

  const ruleY = top + HEAD * scale + RULE / 2;
  const figureY = top + HEAD * scale + RULE;
  const figureWidth = day.length * figure * 0.5;
  const nameY = figureY + figureHeight;

  // The month in dots, level with the figure and as tall, room allowing.
  const grid = dotGrid(figure * FIGURE_HEIGHT, inner - figureWidth - 12, DOT, 5.5);
  const dotsY = grid ? figureY + figure * FIGURE_TOP + (figure * FIGURE_HEIGHT - grid.height) / 2 : 0;

  const weekdayRoom = roomFor(weekday, 12, scale, inner);
  const print: Rect[] = [
    { x: 0, y: 0, width, height: holesEnd },
    { x: pad, y: top, width: roomFor(head, 16, scale, inner), height: HEAD * scale },
    { x: width - pad - weekdayRoom, y: top, width: weekdayRoom, height: HEAD * scale },
    { x: pad, y: ruleY, width: inner, height: 1 },
    // The figure and the dots share a band that is kept clear from edge to edge.
    { x: 0, y: figureY, width, height: figureHeight },
    { x: pad, y: nameY, width: roomFor(b.name, 14, scale, inner), height: NAME * scale },
    { x: pad, y: nameY + NAME * scale, width: roomFor(countdown, 12, scale, inner), height: LINE * scale },
    ...(age
      ? [{ x: pad, y: nameY + (NAME + LINE) * scale, width: roomFor(ageText, 12, scale, inner), height: LINE * scale }]
      : []),
  ];

  // The holes start and end where the corners do.
  const first = Math.max(pad, corner * 0.75);
  const holes = Array.from({ length: HOLES }, (_, i) => {
    const x = first + ((width - first * 2) * i) / (HOLES - 1);
    return `<circle cx="${x.toFixed(1)}" cy="${(pad * 0.8).toFixed(1)}" r="${HOLE / 2}" fill="${c.onAccentInk}"/>`;
  }).join('');
  const rule = `<rect x="${pad}" y="${ruleY.toFixed(1)}" width="${inner}" height="1" fill="${c.onAccentInk}"/>`;
  const pieces = scatterConfetti(b.id, b.daysAway === 0 ? 28 : 16, { width, height }, print);
  const art =
    holes +
    rule +
    (grid ? monthDotsSvg(b.date, c, width - pad - grid.width, dotsY, grid) : '') +
    confettiShapes(pieces, c, width, height, true);

  const line = (key: string, tall: number, child: React.JSX.Element) => (
    <FlexWidget key={key} style={{ width: 'match_parent', height: tall, flexDirection: 'column', justifyContent: 'center' }}>
      {child}
    </FlexWidget>
  );
  const small = { fontSize: 12, color: hex(c.onAccentMuted) };

  return (
    <OverlapWidget
      style={{
        ...(card ? { width, height } : { width: 'match_parent', height: 'match_parent' }),
        backgroundColor: hex(c.accentFill),
        backgroundGradient: { from: hex(c.accentFill), to: hex(c.accentFillEnd), orientation: 'TOP_BOTTOM' },
        borderRadius: corner,
        overflow: 'hidden',
      }}
    >
      <SvgWidget svg={svgPage(art, width, height)} style={{ width, height }} />
      <FlexWidget
        style={{
          width: 'match_parent',
          height: 'match_parent',
          flexDirection: 'column',
          paddingHorizontal: pad,
          paddingTop: top,
        }}
      >
        <FlexWidget
          style={{
            width: 'match_parent',
            height: HEAD * scale,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <TextWidget
            text={head}
            maxLines={1}
            style={{ fontSize: 16, fontFamily: NUMERALS, color: hex(c.onAccent) }}
          />
          <TextWidget text={weekday} maxLines={1} style={small} />
        </FlexWidget>
        <FlexWidget style={{ width: 'match_parent', height: RULE }} />
        {line(
          'day',
          figureHeight,
          // Sized in dp, whatever the text size: it is already the largest thing here.
          <TextWidget
            text={day}
            maxLines={1}
            allowFontScaling={false}
            style={{ fontSize: figure, fontFamily: NUMERALS, color: hex(c.onAccent) }}
          />,
        )}
        {line(
          'name',
          NAME * scale,
          <TextWidget
            text={b.name}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 14, fontWeight: '600', color: hex(c.onAccent) }}
          />,
        )}
        {line('countdown', LINE * scale, <TextWidget text={countdown} maxLines={1} truncate="END" style={small} />)}
        {age ? line('age', LINE * scale, <TextWidget text={ageText} maxLines={1} truncate="END" style={small} />) : null}
      </FlexWidget>
    </OverlapWidget>
  );
}

// The leaf, either as the whole widget or, with `card`, as a square card on it.
function Leaf({ b, c, size, card }: { b: Upcoming; c: Palette; size: Size; card?: boolean }) {
  if (b.important) return <RedLeaf b={b} c={c} size={size} card={card} />;

  const today = b.daysAway === 0;
  // The figure follows the smaller side, so a tall or wide widget does not
  // blow it up; the print stays one compact block, centred in the leaf.
  const side = Math.min(size.height, size.width);
  const figure = Math.max(36, Math.min(64, Math.round(side * (card ? 0.32 : 0.34))));

  const paper = {
    ...(card ? size : { width: 'match_parent' as const, height: 'match_parent' as const }),
    backgroundColor: hex(card ? c.bg : c.surface),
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
        style={{ fontSize: 16, fontFamily: NUMERALS, color: hex(c.accent) }}
      />
      <TextWidget text={weekdayName(b.date)} maxLines={1} style={{ fontSize: 12, color: hex(c.muted) }} />
    </FlexWidget>,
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
    // The first line to go when the card is too short for all of them.
    ...(b.turningAge && (!card || size.height >= 140)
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

  const width = Math.round(size.width);
  const height = Math.round(size.height);
  // On the day, the same paper confetti as the app's leaf.
  if (!today || width <= 0 || height <= 0) {
    return <FlexWidget style={{ ...paper, ...column }}>{print}</FlexWidget>;
  }

  return (
    <OverlapWidget style={{ ...paper, overflow: 'hidden' }}>
      <SvgWidget svg={confettiSvg(confettiPieces(b.id, 18), c, width, height)} style={{ width, height }} />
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
          marginLeft: CARD_GAP,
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
