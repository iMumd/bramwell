// Every built-in set with a character in it, 2.5 s each. Smoke test + reference.
import { seg } from '/engine/lib/core.js';
import { C, paper } from '/engine/lib/ink.js';
import { makeCharacter, drawCharacter } from '/engine/lib/cast.js';
import { set, SET_NAMES } from '/engine/lib/env.js';
import { label } from '/engine/lib/type.js';

const EACH = 2.5;
export const meta = { W: 1080, H: 1920, fps: 30, duration: EACH * SET_NAMES.length, title: 'Sets' };
const who = [
  makeCharacter(31, { hair: 'messy', glasses: true, pose: 'wave', accessories: ['headphones'] }),
  makeCharacter(12, { hair: 'bun', pose: 'point', accessories: ['scarf'] }),
  makeCharacter(9, { hair: 'cap', pose: 'shrug', accessories: ['bowtie'] }),
];
export function draw(ctx, t, { W, H }) {
  paper(ctx, W, H, C.paper);
  const i = Math.min(SET_NAMES.length - 1, Math.floor(t / EACH)), u = t - i * EACH, g = 1420;
  set(ctx, SET_NAMES[i], { W, H, ground: g, p: seg(u, 0, 1.2), t });
  drawCharacter(ctx, who[i % 3], { x: W * 0.42, y: g, s: 2.1, t, pop: seg(u, 0.6, 0.45) });
  label(ctx, `set: ${SET_NAMES[i]}`, 72, 300, { size: 44 });
}
