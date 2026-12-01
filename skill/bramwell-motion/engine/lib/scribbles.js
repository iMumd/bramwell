// Bramwell Motion — the scribble language, animatable.
// Every element takes pixel coordinates and `p` (0..1 stroke-on progress)
// and `t` (for line boil). Rule of the brand: one or two per frame, never
// more than three. Olive for emphasis, ink for drawing.
import { rng, hash, jit, boil, clamp, ease } from './core.js';
import { C, scrawl, smooth, line, fill, ellipse, cut } from './ink.js';

const sd = (o, k = '') => hash(`${o.seed ?? 7}:${k}:${boil(o.t ?? 0, o.boilFps ?? 12)}`);
const W = (o, d) => o.sw ?? d; // stroke width option is `sw` (w/h are box sizes)

/** Loose double-pass underline. */
export function underline(ctx, o) {
  const { x, y, len, p = 1, color = C.olive } = o, r = rng(hash(o.seed ?? 1));
  const raw = [[x, y], [x + len * 0.35, y - 4 + jit(r, 1.5)], [x + len * 0.7, y - 1], [x + len, y - 5], [x + len * 0.55, y + 3], [x + len * 0.18, y + 4]];
  return scrawl(ctx, raw, { w: W(o, 7), color, progress: ease.outCubic(p), seed: sd(o, 'u'), step: 26, amp: 1.2, pressure: 0.6 });
}

/** Circle a word: an oval with a pen overshoot of ~12%. */
export function circle(ctx, o) {
  const { cx, cy, rx, ry, p = 1, color = C.ink } = o, r = rng(sd(o, 'c'));
  const pts = [];
  for (let i = 0; i <= 56; i++) {
    const a = -0.5 + (i / 56) * Math.PI * 2 * 1.12;
    pts.push([cx + (rx + jit(r, rx * 0.012)) * Math.cos(a), cy + (ry + jit(r, ry * 0.02)) * Math.sin(a) + i * 0.08]);
  }
  line(ctx, smooth(pts, false, 3), { w: W(o, 6), color, progress: ease.inOutCubic(p), pressure: 0.5, seed: 3 });
}

/** Curved arrow from a to b; body draws first, then the head flicks on. */
export function arrow(ctx, o) {
  const { from: a, to: b, bend = 0.3, p = 1, color = C.ink } = o;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  const ctrl = [mx - dy * bend, my + dx * bend];
  const body = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; body.push([(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * ctrl[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * ctrl[1] + t * t * b[1]]); }
  const r = rng(sd(o, 'a'));
  const B = body.map(([x, y], i) => [x + jit(r, 1.2) * (i % 3 === 0), y + jit(r, 1.2) * (i % 3 === 0)]);
  line(ctx, smooth(B, false, 3), { w: W(o, 6), color, progress: clamp(p / 0.75) });
  if (p > 0.75) {
    const e = B[B.length - 1], q = B[B.length - 4], ang = Math.atan2(e[1] - q[1], e[0] - q[0]), hl = o.head ?? 34;
    const h1 = [e[0] - hl * Math.cos(ang - 0.5), e[1] - hl * Math.sin(ang - 0.5)];
    const h2 = [e[0] - hl * Math.cos(ang + 0.5), e[1] - hl * Math.sin(ang + 0.5)];
    line(ctx, smooth([h1, e, h2], false, 4), { w: W(o, 6), color, progress: clamp((p - 0.75) / 0.25) });
  }
}

/** Radial "look here" burst; dashes pop out one by one. */
export function burst(ctx, o) {
  const { cx, cy, r: R = 60, p = 1, n = 9, color = C.olive } = o, r = rng(sd(o, 'b'));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (o.rot ?? 0), k = clamp(p * n * 1.4 - i * 1.1);
    if (k <= 0) continue;
    const r0 = R * 0.42, r1 = R * (0.42 + 0.58 * ease.outBack(k));
    line(ctx, [[cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)], [cx + r1 * Math.cos(a + 0.05) + jit(r, 1), cy + r1 * Math.sin(a + 0.05) + jit(r, 1)]], { w: W(o, 6), color });
  }
}

/** Sine squiggle — divider, "wavy" emphasis. */
export function squiggle(ctx, o) {
  const { x, y, len, amp = 9, per = 34, p = 1, color = C.ink } = o, pts = [], r = rng(sd(o, 's'));
  for (let u = 0; u <= len; u += 4) pts.push([x + u, y + amp * Math.sin((u / per) * Math.PI * 2) + jit(r, 0.6)]);
  line(ctx, pts, { w: W(o, 5), color, progress: p });
}

/** Scratch-out zigzag across a word ("we don't say that"). */
export function scratch(ctx, o) {
  const { x, y, len, h = 40, p = 1, color = C.ink, n = 13 } = o, r = rng(sd(o, 'x')), pts = [];
  for (let i = 0; i <= n; i++) pts.push([x + (i * len) / n + jit(r, 3), y + (i % 2 ? h / 2 : -h / 2) + jit(r, 4)]);
  line(ctx, smooth(pts, false, 3), { w: W(o, 6), color, progress: ease.outQuad(p) });
}

/** Diagonal hatch fill inside a rect (shading, "redacted"). */
export function hatch(ctx, o) {
  const { x, y, w, h, gap = 22, p = 1, color = C.ink } = o, r = rng(hash(o.seed ?? 4));
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, o.radius ?? 18); ctx.clip();
  const lines = Math.ceil((w + h) / gap);
  for (let i = 0; i < lines; i++) {
    const k = clamp(p * lines * 1.2 - i * 0.9);
    if (k <= 0) continue;
    const x0 = x - h + i * gap;
    line(ctx, [[x0 + jit(r, 2), y + h + 4], [x0 + h * 0.95 + jit(r, 2), y - 4]], { w: W(o, 4), color, progress: k });
  }
  ctx.restore();
}

/** Hand-drawn speech bubble. Tail points down-left by default. */
export function bubble(ctx, o) {
  const { x, y, w, h, p = 1, color = C.ink, bg = C.white, tail = 'bl' } = o;
  const tl = tail === 'br' ? [[x + w * 0.62, y + h], [x + w * 0.78, y + h + 46], [x + w * 0.8, y + h]] : [[x + w * 0.38, y + h], [x + w * 0.2, y + h + 46], [x + w * 0.24, y + h]];
  const ordered = [[x + 8, y + 4], [x + w - 10, y], [x + w + 4, y + h * 0.5], [x + w - 6, y + h], tl[2], tl[1], tl[0], [x + 4, y + h - 2], [x - 6, y + h * 0.45], [x + 8, y + 4]];
  const pts = scrawl(ctx, ordered, { w: 0, seed: sd(o, 'bb'), step: 30, amp: 2 });
  fill(ctx, pts, bg, ease.outCubic(clamp(p * 1.6)));
  line(ctx, pts, { w: W(o, 6), color, progress: ease.inOutCubic(p) });
}

/** Sketch frame: a wobbly box, slightly overlapping at the start corner. */
export function frame(ctx, o) {
  const { x, y, w, h, p = 1, color = C.ink, bg } = o, r = rng(hash(o.seed ?? 6)), q = () => jit(r, 3);
  const raw = [[x + q(), y + q()], [x + w + q(), y + q()], [x + w + q(), y + h + q()], [x + q(), y + h + q()], [x + 2, y + 14]];
  const pts = scrawl(ctx, raw, { w: 0, seed: sd(o, 'f'), step: 40, amp: 1.6 });
  if (bg) fill(ctx, pts, bg, clamp(p * 2));
  line(ctx, pts, { w: W(o, 5), color, progress: ease.inOutCubic(p), pressure: 0.4, seed: 9 });
}

/** Spiral — "thinking", "dizzy", loading. Can spin with `spin` (radians). */
export function spiral(ctx, o) {
  const { cx, cy, r: R = 50, turns = 2.6, p = 1, color = C.ink, spin = 0 } = o, pts = [], N = Math.floor(turns * 24);
  for (let k = 0; k < N; k++) { const rr = R * (k / N), a = k * ((Math.PI * 2) / 24) + spin; pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
  line(ctx, pts, { w: W(o, 6), color, progress: p });
}

/** Check mark tick. */
export function check(ctx, o) {
  const { x, y, s = 60, p = 1, color = C.olive } = o;
  scrawl(ctx, [[x, y], [x + s * 0.35, y + s * 0.38], [x + s, y - s * 0.45]], { w: W(o, 8), color, progress: ease.outCubic(p), seed: sd(o, 'k'), noWobble: true, amp: 1.5 });
}

/** Doodle heart. */
export function heart(ctx, o) {
  const { cx, cy, s = 40, p = 1, color = C.ink, bg } = o, pts = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    pts.push([cx + s * 0.06 * 16 * Math.pow(Math.sin(a), 3), cy - s * 0.06 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]);
  }
  if (bg) fill(ctx, pts, bg, clamp(p * 2));
  scrawl(ctx, pts, { w: W(o, 5), color, progress: p, seed: sd(o, 'h'), noWobble: true, amp: 1.2 });
}

/** Four-point sparkle (static sparkle, pops with p). */
export function sparkle(ctx, o) {
  const { cx, cy, s = 30, p = 1, color = C.olive } = o, k = ease.outBack(clamp(p)) * s;
  if (k <= 0) return;
  const pts = [[cx, cy - k], [cx + k * 0.22, cy - k * 0.22], [cx + k, cy], [cx + k * 0.22, cy + k * 0.22], [cx, cy + k], [cx - k * 0.22, cy + k * 0.22], [cx - k, cy], [cx - k * 0.22, cy - k * 0.22], [cx, cy - k]];
  fill(ctx, pts, color);
}

/** Ink splat — a blot that grows, for impacts and transitions. */
export function splat(ctx, o) {
  const { cx, cy, r: R = 120, p = 1, color = C.ink, seed = 11 } = o, r = rng(seed), pts = [], n = 22;
  const g = ease.outExpo(clamp(p));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, spike = r() < 0.3 ? 1.35 + r() * 0.4 : 0.85 + r() * 0.25;
    pts.push([cx + Math.cos(a) * R * spike * g, cy + Math.sin(a) * R * spike * g]);
  }
  fill(ctx, smooth(pts, true, 5), color);
  const r2 = rng(seed + 1);
  for (let i = 0; i < 7; i++) {
    const a = r2() * 6.28, d = R * (1.5 + r2() * 0.9) * g, rr = R * (0.05 + r2() * 0.1) * g;
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr, 0, Math.PI * 2); ctx.fill();
  }
}

/**
 * Ink-wipe transition: a fat brush stroke sweeps across and covers the
 * frame (p 0→0.5), then uncovers from the other side (0.5→1).
 * Draw it last. `color` is the wipe ink (olive or ink).
 */
export function inkWipe(ctx, o) {
  const { W: Wd, H, p, color = C.olive, seed = 5 } = o;
  if (p <= 0 || p >= 1) return;
  const r = rng(seed), bands = 7, bh = H / bands;
  ctx.save(); ctx.fillStyle = color;
  for (let i = 0; i < bands; i++) {
    const d = r() * 0.18, a = clamp((p - d) / 0.42), b = clamp((p - 0.5 - d * 0.6) / 0.42);
    const x0 = ease.inOutCubic(b) * (Wd + 200) - 100, x1 = ease.inOutCubic(a) * (Wd + 200) - 100;
    if (x1 <= x0) continue;
    const y = i * bh - 10, wob = () => jit(r, 14);
    ctx.beginPath();
    ctx.moveTo(x0, y + wob()); ctx.lineTo(x1, y + wob());
    ctx.quadraticCurveTo(x1 + 40, y + bh / 2, x1, y + bh + 20 + wob());
    ctx.lineTo(x0, y + bh + 20 + wob()); ctx.quadraticCurveTo(x0 - 40, y + bh / 2, x0, y);
    ctx.fill();
  }
  ctx.restore();
}

export { cut };
