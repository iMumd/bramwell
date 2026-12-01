// Every transition, back to back: each beat is a big word; the cut sits
// under the transition's midpoint. Also the smoke test for transitions.js.
import { seg } from '/engine/lib/core.js';
import { C, paper } from '/engine/lib/ink.js';
import { makeCharacter, drawCharacter } from '/engine/lib/cast.js';
import { layout, words } from '/engine/lib/type.js';
import { TRANSITIONS, transition } from '/engine/lib/transitions.js';

const NAMES = Object.keys(TRANSITIONS).filter(n => n !== 'cut');
const STEP = 1.6;
export const meta = { W: 1080, H: 1920, fps: 30, duration: STEP * (NAMES.length + 1), title: 'Transitions' };
const cast = [31, 12, 9, 44, 5, 77, 18].map((s, i) => makeCharacter(s, { pose: ['wave', 'point', 'cheer', 'shrug', 'think', 'pen', 'crossed'][i] }));

export function draw(ctx, t, { W, H }) {
  const k = Math.min(NAMES.length, Math.floor(t / STEP + 0.5));      // swap at each cut (k·STEP)
  paper(ctx, W, H, C.paper);
  const L = layout(ctx, [k ? NAMES[k - 1] : 'transitions'], { x: 540, y: 420, size: 120, align: 'center' });
  words(ctx, L, 9, { mode: 'none' });
  drawCharacter(ctx, cast[k % cast.length], { x: 540, y: 1310, s: 2.3, t, pop: seg(t, k * STEP, 0.4) });
  NAMES.forEach((n, i) => transition(ctx, n, t, (i + 1) * STEP, { W, H, focus: [540, 1050] }));
}
export function cues() { return NAMES.map((n, i) => ({ t: (i + 1) * STEP - TRANSITIONS[n].dur / 2, sfx: TRANSITIONS[n].sfx, gain: -11 })); }
