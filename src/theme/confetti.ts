import type { Palette } from './tokens';

// Paper confetti for the day itself, shared by the home leaf and the widget so
// both scatter the same way.
//
// It keeps to the calendar's own inks: mostly the red the day is printed in,
// some black print, some pencil grey. Few pieces, small and flat — a handful
// thrown across a desk page, not a party banner. They gather towards the top
// and the right, away from the figure and the name, so nothing has to be read
// through them.

export type ConfettiShape = 'strip' | 'square' | 'dot';

export type ConfettiPiece = {
  /** Rest position as a fraction of the area, 0–1. */
  x: number;
  y: number;
  shape: ConfettiShape;
  /** Size in dp: the long side of a strip, the side of a square, a dot's diameter. */
  size: number;
  /** Degrees. */
  rotate: number;
  ink: 'accent' | 'text' | 'faint';
  /** 0–1, for staggering an entrance. */
  delay: number;
};

// Small, seeded and deterministic, so a piece rests in the same place on every
// render and the widget matches the app.
function random(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Part of a page, as fractions of its width and height. */
export type ConfettiArea = { left: number; right: number; top: number; bottom: number };

// Where confetti lands on an important birthday's red page: beside the figure,
// between the head and the name. White pieces behind white print would eat the
// words, so there it keeps clear of all of them.
export const RED_PAGE_AREA: ConfettiArea = { left: 0.46, right: 0.96, top: 0.23, bottom: 0.62 };

export function confettiPieces(seedText: string, count = 22, area?: ConfettiArea): ConfettiPiece[] {
  const r = random(hash(seedText));
  const pieces: ConfettiPiece[] = [];
  for (let i = 0; i < count; i++) {
    // The figure and the name sit in the left part below the month, so that
    // stays clear: most pieces fall down the right side, the rest along the
    // top edge.
    const band = r() < 0.28;
    let x = band ? 0.3 + r() * 0.3 : 0.55 + r() * 0.42;
    let y = band ? 0.03 + r() * 0.15 : 0.03 + r() * 0.92;
    if (area) {
      x = area.left + r() * (area.right - area.left);
      y = area.top + r() * (area.bottom - area.top);
    }
    const pick = r();
    const shape: ConfettiShape = pick < 0.55 ? 'strip' : pick < 0.85 ? 'square' : 'dot';
    const inkPick = r();
    const ink = inkPick < 0.6 ? 'accent' : inkPick < 0.8 ? 'text' : 'faint';
    const size = shape === 'strip' ? 9 + r() * 5 : shape === 'square' ? 5 + r() * 2 : 4 + r() * 2;
    pieces.push({ x, y, shape, size, rotate: Math.round(r() * 180 - 90), ink, delay: r() });
  }
  return pieces;
}

// On the red page the red pieces turn white and the others a lighter and a
// deeper red.
export function inkColor(c: Palette, ink: ConfettiPiece['ink'], onAccent = false) {
  if (onAccent) return ink === 'accent' ? c.onAccent : ink === 'text' ? c.confettiDeep : c.confettiSoft;
  return ink === 'accent' ? c.accent : ink === 'text' ? c.text : c.faint;
}

/** Width and height in dp of a piece before rotation. */
export function pieceBox(p: ConfettiPiece) {
  if (p.shape === 'strip') return { w: p.size, h: 3 };
  return { w: p.size, h: p.size };
}

/** The same scatter as an SVG, for places that cannot lay out views (the widget). */
export function confettiSvg(pieces: ConfettiPiece[], c: Palette, width: number, height: number, onAccent = false) {
  const body = pieces
    .map((p) => {
      const cx = (p.x * width).toFixed(1);
      const cy = (p.y * height).toFixed(1);
      const fill = inkColor(c, p.ink, onAccent);
      if (p.shape === 'dot') return `<circle cx="${cx}" cy="${cy}" r="${(p.size / 2).toFixed(1)}" fill="${fill}"/>`;
      const { w, h } = pieceBox(p);
      return (
        `<rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" ` +
        `rx="${p.shape === 'strip' ? 1 : 1.2}" fill="${fill}" transform="translate(${cx} ${cy}) rotate(${p.rotate})"/>`
      );
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
}
