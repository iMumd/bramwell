// Every opener back to back. Smoke test + reference for timing and cues.
import { C, paper } from '/engine/lib/ink.js';
import { OPENERS, OPENER_NAMES } from '/engine/lib/openers.js';
import { label } from '/engine/lib/type.js';

const EACH = 2.6;
export const meta = { W: 1080, H: 1920, fps: 30, duration: EACH * OPENER_NAMES.length, title: 'Openers' };
export function draw(ctx, t, { W, H }) {
  paper(ctx, W, H, C.paper);
  const i = Math.min(OPENER_NAMES.length - 1, Math.floor(t / EACH)), name = OPENER_NAMES[i];
  OPENERS[name].draw(ctx, t - i * EACH, { W, H });
  label(ctx, `opener: ${name}`, 72, 1700, { size: 40 });
}
export function cues() { return OPENER_NAMES.flatMap((n, i) => OPENERS[n].cues(i * EACH)); }
