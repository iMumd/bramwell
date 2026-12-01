// Smoke test for camera.js: a push-in on the cast while a card turns in 3D.
import { C, paper } from '/engine/lib/ink.js';
import { makeCast, drawCharacter } from '/engine/lib/cast.js';
import { ground } from '/engine/lib/env.js';
import { keys, camOn, plane } from '/engine/lib/camera.js';
import { logo } from '/engine/lib/brand.js';
export const meta = { W: 1080, H: 1920, fps: 30, duration: 4, title: 'Camera' };
const cast = makeCast(42, 3);
let card;
export function draw(ctx, t, env) {
  paper(ctx, env.W, env.H, C.paper);
  const cam = keys(t, [[0, { x: 540, y: 1100, z: 1 }], [2, { x: 540, y: 1150, z: 1.8 }], [4, { x: 640, y: 1120, z: 1.3 }]]);
  ctx.save(); camOn(ctx, cam);
  ground(ctx, { W: 1080, y: 1400, t });
  cast.forEach((c, i) => drawCharacter(ctx, c, { x: 300 + i * 240, y: 1400, s: 1.8, t }));
  ctx.restore();
  card ??= Object.assign(document.createElement('canvas'), { width: 600, height: 340 });
  const c = card.getContext('2d'); c.fillStyle = C.olive; c.fillRect(0, 0, 600, 340); logo(c, { x: 60, y: 130, h: 80, dark: true });
  plane(ctx, card, { cx: 540, cy: 520, k: 1.2, ry: Math.sin(t * 1.6) * 0.9, rz: -0.05 });
}
