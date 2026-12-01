// Gallery: the cast and the scribble language on one board. Also the engine smoke test.
import { C, paper } from '/engine/lib/ink.js';
import { makeCast, drawCharacter } from '/engine/lib/cast.js';
import * as S from '/engine/lib/scribbles.js';
import { layout, words, find } from '/engine/lib/type.js';
import { logo } from '/engine/lib/brand.js';
import { seg } from '/engine/lib/core.js';

export const meta = { W: 1080, H: 1920, fps: 30, duration: 6, title: 'Gallery' };
const cast = makeCast(2026, 6, [{ pose: 'wave' }, { pose: 'pen' }, { pose: 'think' }, { pose: 'point' }, { pose: 'shrug' }, { pose: 'crossed' }]);

export function draw(ctx, t, env) {
  paper(ctx, env.W, env.H);
  logo(ctx, { x: 72, y: 236, h: 54, draw: seg(t, 0, 1.2), tile: seg(t, 0, 0.5), word: seg(t, 0.6, 0.6) });
  const L = layout(ctx, ['Reels, but', 'civilised.'], { x: 72, y: 360, size: 132 });
  words(ctx, L, t, { start: 0.2, mode: 'rise' });
  const w = find(L, 'civilised.');
  S.circle(ctx, { cx: w.x + w.w / 2, cy: w.y + w.h * 0.55, rx: w.w * 0.62, ry: w.h * 0.62, p: seg(t, 1.0, 0.7), t });
  cast.forEach((c, i) => {
    const x = 200 + (i % 3) * 340, y = 1080 + Math.floor(i / 3) * 520;
    drawCharacter(ctx, c, { x, y, s: 1.75, t, reveal: seg(t, 0.4 + i * 0.15, 1.4) });
  });
  const y0 = 1600;
  S.underline(ctx, { x: 72, y: y0, len: 200, p: seg(t, 2, 0.5), t });
  S.arrow(ctx, { from: [320, y0 + 20], to: [460, y0 - 30], p: seg(t, 2.1, 0.6), t });
  S.burst(ctx, { cx: 560, cy: y0 - 10, r: 50, p: seg(t, 2.2, 0.5), t });
  S.spiral(ctx, { cx: 680, cy: y0 - 10, r: 40, p: seg(t, 2.3, 0.6), t });
  S.squiggle(ctx, { x: 760, y: y0 - 10, len: 220, amp: 8, p: seg(t, 2.4, 0.6), t });
  S.bubble(ctx, { x: 640, y: 760, w: 330, h: 120, p: seg(t, 2.5, 0.5), t, tail: 'bl' });
  S.check(ctx, { x: 80, y: 1720, p: seg(t, 2.6, 0.4), t });
  S.heart(ctx, { cx: 230, cy: 1720, s: 34, p: seg(t, 2.7, 0.5), t });
  S.sparkle(ctx, { cx: 330, cy: 1720, s: 30, p: seg(t, 2.8, 0.4) });
  S.hatch(ctx, { x: 400, y: 1680, w: 200, h: 90, p: seg(t, 2.9, 0.6) });
  S.frame(ctx, { x: 640, y: 1680, w: 330, h: 90, p: seg(t, 3.0, 0.6), t });
  S.scratch(ctx, { x: 680, y: 1725, len: 250, h: 30, p: seg(t, 3.2, 0.5), t });
}
