// Bramwell Motion — camera. One world, a moving lens.
//   const cam = keys(t, [[0, {x:540, y:960, z:1}], [2, {x:700, y:1100, z:2.8}]]);
//   ctx.save(); camOn(ctx, cam); /* draw the world */ ctx.restore();
// plus a perspective plane for anything flat that turns in 3D (a phone, a card, a poster):
//   plane(ctx, canvas, { cx, cy, k, ry, rz })   k = screen px per source px, ry = turn (rad), rz = roll
import { lerp, ease } from './core.js';

const mix = (a, b, k) => { const o = {}; for (const key in a) o[key] = lerp(a[key], b[key] ?? a[key], k); return o; };

/** Keyframed state: [[time, {…numbers}], …], eased between keys (default inOutCubic). */
export function keys(t, list, curve = ease.inOutCubic) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (t < list[i][0]) {
    const [t0, a] = list[i - 1], [t1, b] = list[i];
    return mix(a, b, curve((t - t0) / (t1 - t0)));
  }
  return list[list.length - 1][1];
}

/** Apply a camera {x, y, z, r} centred on the frame. World (x,y) lands mid-frame at zoom z. */
export function camOn(ctx, c, W = 1080, H = 1920) {
  ctx.translate(W / 2, H / 2); if (c.r) ctx.rotate(c.r); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);
}
/** World point → screen point under camera c (no roll). */
export const toScreen = (c, [x, y], W = 1080, H = 1920) => [W / 2 + (x - c.x) * c.z, H / 2 + (y - c.y) * c.z];

const FOCAL = 1500;
/** Screen point of source point (u, v in 0..1) on a plane pose. */
export function planePoint(src, P, u, v) {
  const x = (u - 0.5) * src.width * P.k, y = (v - 0.5) * src.height * P.k;
  const X = x * Math.cos(P.ry), Z = x * Math.sin(P.ry), s = (P.focal ?? FOCAL) / ((P.focal ?? FOCAL) + Z);
  const c = Math.cos(P.rz || 0), sn = Math.sin(P.rz || 0);
  return [P.cx + X * s * c - y * s * sn, P.cy + X * s * sn + y * s * c];
}
/** Draw a canvas/image as a flat plane turned ry around its vertical axis, in perspective. */
export function plane(ctx, src, P, slices = 140) {
  const TW = src.width, TH = src.height;
  if (P.k <= 0.001) return;
  if (Math.abs(P.ry) < 1e-4 && !P.rz) { ctx.drawImage(src, P.cx - TW * P.k / 2, P.cy - TH * P.k / 2, TW * P.k, TH * P.k); return; }
  const f = P.focal ?? FOCAL, sw = TW / slices, hh = TH / 2 * P.k;
  const edge = (u) => { const x = (u - 0.5) * TW * P.k, Z = x * Math.sin(P.ry), s = f / (f + Z); return [x * Math.cos(P.ry) * s, s]; };
  ctx.save(); ctx.translate(P.cx, P.cy); if (P.rz) ctx.rotate(P.rz); ctx.imageSmoothingQuality = 'high';
  for (let i = 0; i < slices; i++) {
    const [xl, sl] = edge(i / slices), [xr, sr] = edge((i + 1) / slices), w = Math.min(sw + 2.5, TW - i * sw);
    ctx.save(); ctx.transform((xr - xl) / sw, (hh * sl - hh * sr) / sw, 0, (hh * (sl + sr)) / TH, xl, -hh * sl);
    ctx.drawImage(src, i * sw, 0, w, TH, 0, 0, w, TH); ctx.restore();
  }
  ctx.restore();
}
