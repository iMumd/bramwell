// A customised project: new palette (bramwell.config.json) + extend.js parts.
import { seg } from '/engine/lib/core.js';
import { C, paper } from '/engine/lib/ink.js';
import { makeCharacter, drawCharacter } from '/engine/lib/cast.js';
import { set } from '/engine/lib/env.js';
import { layout, words } from '/engine/lib/type.js';
import * as S from '/engine/lib/scribbles.js';

export const meta = { W: 1080, H: 1920, fps: 30, duration: 4, title: 'Custom' };
export function draw(ctx, t, { W, H }) {
  paper(ctx, W, H, C.paper);
  set(ctx, 'desert', { W, H, ground: 1420, p: seg(t, 0, 1.2), t });
  const king = makeCharacter(5, { hair: 'curly', pose: 'salute', face: 'smile', accessories: ['crown'] });
  drawCharacter(ctx, king, { x: 540, y: 1420, s: 2.4, t, reveal: seg(t, 0.3, 1.2) });
  const L = layout(ctx, ['Your brand.', 'Your cast.'], { x: 72, y: 290, size: 124 });
  words(ctx, L, t, { start: 0.2, mode: 'rise' });
  S.underline(ctx, { x: 72, y: 560, len: 520, p: seg(t, 1.2, 0.5), t, sw: 9 });
}
