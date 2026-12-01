// Bramwell Motion — ink: the hand-drawn line.
// A "stroke" is a list of points. We wobble it (seeded), smooth it with
// Catmull-Rom, and draw it with optional stroke-on progress and pen pressure.
import { rng, jit, clamp } from './core.js';

export const C = {
  paper: '#F6F4EC', sage: '#EDEFE1', olive: '#3D4535', ink: '#2B2F25', muted: '#5E6155',
  line: '#DCDECD', sageDeep: '#E2E5D3', moss: '#B9BDA9', blush: '#EAD8C6', white: '#FFFFFF',
};

/** Resample a polyline every `step` units and jitter each point by `amp`. */
export function wobble(pts, r, step = 7, amp = 0.7) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([x0 + (x1 - x0) * t + jit(r, amp), y0 + (y1 - y0) * t + jit(r, amp)]);
    }
  }
  const l = pts[pts.length - 1];
  out.push([l[0] + jit(r, amp), l[1] + jit(r, amp)]);
  return out;
}

/** Catmull-Rom → dense polyline (so we can measure and partially draw it). */
export function smooth(pts, closed = false, per = 6) {
  if (pts.length < 3) return pts.slice();
  const P = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  const out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(closed ? pts[0] : pts[pts.length - 1]);
  return out;
}

export function length(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}

/** Cut a polyline to the first `p` (0..1) of its length. */
export function cut(pts, p) {
  if (p >= 1) return pts;
  if (p <= 0 || pts.length < 2) return [];
  const L = length(pts) * p, out = [pts[0]];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d >= L) {
      const k = (L - acc) / (d || 1);
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]);
      return out;
    }
    acc += d; out.push(pts[i]);
  }
  return out;
}

function trace(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
}

/**
 * Draw a dense polyline.
 * opts: w (width), color, progress (0..1 stroke-on), pressure (0..1 width
 * variance, pen-like), seed (for pressure noise), alpha.
 */
export function line(ctx, pts, o = {}) {
  const { w = 2.6, color = C.ink, progress = 1, pressure = 0, seed = 1, alpha = 1 } = o;
  const P = cut(pts, progress);
  if (P.length < 2) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!pressure) { ctx.lineWidth = w; trace(ctx, P); ctx.stroke(); ctx.restore(); return; }
  // Pressure: chunked segments, slight taper at both ends of the full stroke.
  const r = rng(seed), total = pts.length, chunk = 5;
  for (let i = 0; i < P.length - 1; i += chunk) {
    const u = i / Math.max(1, total - 1);
    const taper = Math.min(1, 0.45 + 2.2 * u, 0.45 + 2.2 * (1 - u));
    ctx.lineWidth = w * taper * (1 + jit(r, pressure * 0.35));
    trace(ctx, P.slice(i, Math.min(P.length, i + chunk + 1)));
    ctx.stroke();
  }
  ctx.restore();
}

export function fill(ctx, pts, color = C.white, alpha = 1) {
  if (pts.length < 3) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color; trace(ctx, pts); ctx.closePath(); ctx.fill(); ctx.restore();
}

/** Hand-drawn ellipse points with an overlapping tail (pen overshoot). */
export function ellipse(cx, cy, rx, ry, r, amp = 0.7, over = 0.25) {
  const n = Math.max(14, Math.floor((rx + ry) / 2.2)), a0 = r() * 6.28, pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (i * (2 * Math.PI + over)) / n;
    pts.push([cx + (rx + jit(r, amp)) * Math.cos(a), cy + (ry + jit(r, amp)) * Math.sin(a)]);
  }
  return pts;
}

/** Looping coil along an arc — curly hair, scribble knots. Angles in degrees. */
export function coil(cx, cy, r0, a0, a1, loops, lr, r, phase = 0, drift = 0) {
  const pts = [], N = loops * 12;
  for (let i = 0; i <= N; i++) {
    const t = i / N, ang = ((a0 + (a1 - a0) * t) * Math.PI) / 180, rr = r0 + drift * Math.sin(t * 9);
    const k = 2 * Math.PI * loops * t + phase;
    pts.push([cx + rr * Math.cos(ang) + lr * Math.cos(k) + jit(r, 0.4), cy + rr * Math.sin(ang) + lr * Math.sin(k) * 0.9 + jit(r, 0.4)]);
  }
  return pts;
}

/**
 * Convenience: wobble + smooth + draw in one call.
 * `seed` should include the boil index so lines re-jitter on twos.
 */
export function scrawl(ctx, raw, o = {}) {
  const r = rng(o.seed ?? 1);
  const amp = o.amp ?? 0.7;
  const base = o.noWobble ? raw.map(([x, y]) => [x + jit(r, amp * 0.45), y + jit(r, amp * 0.45)]) : wobble(raw, r, o.step ?? 7, amp);
  const pts = smooth(base, o.closed);
  if (o.fill) fill(ctx, pts, o.fill, o.fillAlpha ?? 1);
  if (o.w !== 0) line(ctx, pts, o);
  return pts;
}

/** Paper background with a seeded fibre grain baked once per size. */
const grainCache = new Map();
export function paper(ctx, W, H, color = C.paper, grain = 0.035) {
  if (globalThis.__BRAMWELL_ALPHA) return; // overlay renders keep transparency
  ctx.fillStyle = color; ctx.fillRect(0, 0, W, H);
  if (!grain || typeof document === 'undefined') return;
  const key = `${W}x${H}`;
  let g = grainCache.get(key);
  if (!g) {
    g = document.createElement('canvas'); g.width = 512; g.height = 512;
    const gx = g.getContext('2d'), img = gx.createImageData(512, 512), r = rng(42);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = r() < 0.5 ? 0 : 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.floor(r() * 255 * 0.18);
    }
    gx.putImageData(img, 0, 0);
    grainCache.set(key, g);
  }
  ctx.save(); ctx.globalAlpha = grain; ctx.fillStyle = ctx.createPattern(g, 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore();
}

/** Soft ground shadow ellipse under feet (flat, sage-deep — no blur). */
export function shadow(ctx, cx, cy, rx, ry = rx * 0.12, color = C.sageDeep, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

export { clamp };
