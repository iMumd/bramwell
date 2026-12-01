// Bramwell Motion — environments: props and sets for the cast to live in.
//
// Props are drawn in the same wobbly ink as the characters, in the same unit
// space (a standing character is ~232 units tall at s = 1), so a desk at
// s = 1.8 sits right next to a character at s = 1.8. Origin = where the prop
// touches the ground (or the wall), x centred.
//
//   prop(ctx, 'desk', { x, y, s, p, t, seed, tone, flip })
//   set(ctx, 'office', { W, H, ground, s, p, t, tone })
//   ground(ctx, { W, y, p, t })
//
// tone: 'ink' (full) | 'soft' (muted lines, the default for sets, so the cast pops)
// Register your own with defineProp(name, strokesFn) and defineSet(name, fn).
import { rng, hash, boil, clamp, seg } from './core.js';
import { C, scrawl } from './ink.js';

const S = (pts, o = {}) => ({ pts, ...o });                 // one stroke
const rect = (x, y, w, h, o = {}) => S([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { closed: true, ...o });
const blob = (cx, cy, rx, ry, lobes, r, o = {}) => {       // lumpy cloud / canopy outline
  const pts = [], n = lobes * 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, bump = 1 + 0.16 * Math.abs(Math.sin((i / n) * Math.PI * lobes)) + (r() - 0.5) * 0.04;
    pts.push([cx + Math.cos(a) * rx * bump, cy + Math.sin(a) * ry * bump]);
  }
  return S(pts, { closed: true, ...o });
};

const PROPS = {
  desk: () => [
    rect(-118, -96, 236, 14, { fill: C.white }),
    S([[-104, -82], [-104, 0]]), S([[104, -82], [104, 0]]),
    rect(34, -82, 62, 38, { fill: C.white }), S([[56, -63], [74, -63]], { w: 3 }),
  ],
  chair: () => [
    S([[-34, -150], [-30, -70]]), rect(-40, -74, 80, 10, { fill: C.white }),
    S([[-32, -64], [-36, 0]]), S([[32, -64], [36, 0]]), rect(-44, -168, 22, 98, { fill: C.white }),
  ],
  laptop: () => [
    S([[-50, 0], [50, 0], [44, -7], [-44, -7]], { closed: true, fill: C.white }),
    S([[-38, -7], [-42, -66], [42, -66], [38, -7]], { closed: true, fill: C.white }),
    S([[-6, -40], [0, -46], [6, -40]], { w: 2 }),
  ],
  mug: () => [
    S([[-13, 0], [-15, -32], [15, -32], [13, 0]], { closed: true, fill: C.white }),
    S([[15, -26], [25, -24], [25, -11], [14, -8]]),
    S([[-4, -40], [0, -48], [-4, -56], [0, -64]], { w: 2, steam: true }), S([[6, -40], [10, -48], [6, -56]], { w: 2, steam: true }),
  ],
  plant: (r) => [
    S([[-24, 0], [-28, -44], [28, -44], [24, 0]], { closed: true, fill: C.white }),
    S([[-32, -44], [32, -44]], { w: 3.2 }),
    S([[0, -44], [-20, -78], [-8, -112], [2, -78]], { closed: true, fill: C.sage }),
    S([[0, -44], [24, -84], [14, -126], [-2, -86]], { closed: true, fill: C.sage }),
    S([[2, -44], [-40, -66], [-50, -92], [-18, -70]], { closed: true, fill: C.sage }),
    S([[2, -44], [42, -60], [56, -82], [22, -70]], { closed: true, fill: C.sage }),
  ],
  lamp: () => [
    S([[-26, 0], [26, 0], [18, -9], [-18, -9]], { closed: true, fill: C.white }),
    S([[0, -9], [-12, -96], [30, -146]]),
    S([[16, -156], [64, -122], [42, -106], [6, -140]], { closed: true, fill: C.olive }),
  ],
  window: () => [
    rect(-92, -168, 184, 168, { fill: C.white }),
    S([[0, -168], [0, 0]]), S([[-92, -84], [92, -84]]),
    S([[-104, 6], [104, 6]], { w: 3.4 }),
  ],
  door: () => [rect(-52, -230, 104, 230, { fill: C.white }), rect(-36, -212, 72, 90), S([[30, -112], [36, -112]], { w: 5 })],
  shelf: () => [
    S([[-96, 0], [96, 0]], { w: 3.6 }),
    rect(-84, -62, 18, 62, { fill: C.white }), rect(-64, -54, 16, 54, { fill: C.sage }), rect(-46, -66, 20, 66, { fill: C.olive }),
    S([[-22, -2], [-6, -58]], { w: 3 }), rect(14, -44, 38, 44, { fill: C.white }), S([[66, -2], [66, -34], [80, -34], [80, -2]]),
  ],
  tree: (r) => [S([[-9, 0], [-6, -96]]), S([[9, 0], [6, -96]]), S([[0, -70], [-22, -100]]), blob(0, -158, 72, 64, 7, r, { fill: C.sage })],
  bush: (r) => [blob(0, -30, 62, 30, 6, r, { fill: C.sage })],
  cloud: (r) => [blob(0, 0, 70, 26, 5, r, { fill: C.white, w: 2.2 })],
  sun: () => [
    S((() => { const p = []; for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI * 2.1; p.push([Math.cos(a) * 34, Math.sin(a) * 34]); } return p; })(), { fill: C.white }),
    ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return S([[Math.cos(a) * 46, Math.sin(a) * 46], [Math.cos(a) * 62, Math.sin(a) * 62]], { w: 2.4 }); }),
  ],
  skyline: (r) => {
    const out = []; let x = -320;
    while (x < 320) {
      const w = 46 + Math.floor(r() * 50), h = 90 + Math.floor(r() * 190);
      out.push(rect(x, -h, w, h, { fill: C.white }));
      for (let wy = -h + 18; wy < -22; wy += 26) out.push(S([[x + 12, wy], [x + w - 12, wy]], { w: 1.6 }));
      x += w + 6;
    }
    return out;
  },
  bench: () => [
    rect(-96, -86, 192, 12, { fill: C.white }), rect(-100, -50, 200, 12, { fill: C.white }),
    S([[-84, -38], [-88, 0]]), S([[84, -38], [88, 0]]), S([[-80, -74], [-80, -50]]), S([[80, -74], [80, -50]]),
  ],
  mic: () => [
    S([[-20, 0], [20, 0]], { w: 4 }), S([[0, 0], [0, -46], [-14, -82]]),
    S([[-24, -86], [-14, -118], [4, -114], [-4, -82]], { closed: true, fill: C.olive }),
  ],
  easel: () => [
    S([[-58, 0], [-30, -150]]), S([[58, 0], [30, -150]]), S([[0, -10], [0, -150]]),
    rect(-76, -236, 152, 118, { fill: C.white }), S([[-80, -118], [80, -118]], { w: 3.4 }),
  ],
  whiteboard: () => [
    rect(-130, -260, 260, 160, { fill: C.white }), S([[-110, -100], [110, -100]], { w: 3.4 }),
    S([[-100, -100], [-110, 0]]), S([[100, -100], [110, 0]]),
  ],
  phone: () => [rect(-24, -96, 48, 96, { fill: C.white }), S([[-8, -86], [8, -86]], { w: 2 }), S([[-4, -10], [4, -10]], { w: 3 })],
  coffeeTable: () => [rect(-90, -46, 180, 10, { fill: C.white }), S([[-78, -36], [-74, 0]]), S([[78, -36], [74, 0]])],
  sofa: () => [
    rect(-130, -64, 260, 40, { fill: C.sage }), rect(-120, -122, 240, 60, { fill: C.sage }),
    rect(-146, -96, 28, 72, { fill: C.sage }), rect(118, -96, 28, 72, { fill: C.sage }), S([[-120, -24], [-120, 0]]), S([[120, -24], [120, 0]]),
  ],
};

export const PROP_NAMES = Object.keys(PROPS);
export function defineProp(name, strokes) { PROPS[name] = strokes; if (!PROP_NAMES.includes(name)) PROP_NAMES.push(name); }

/** Draw one prop. p reveals stroke by stroke (0..1); t boils the lines. */
export function prop(ctx, name, o = {}) {
  const make = PROPS[name]; if (!make) throw Error(`unknown prop "${name}"`);
  const { x = 0, y = 0, s = 1, p = 1, t = 0, seed = hash(name), tone = 'ink', flip = false, alpha = 1, boilFps = 12 } = o;
  if (p <= 0) return;
  const strokes = make(rng(seed)), n = strokes.length, b = boil(t, boilFps);
  const color = o.color ?? (tone === 'soft' ? C.muted : C.ink);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
  strokes.forEach((st, i) => {
    const q = p >= 1 ? 1 : clamp(p * n * 1.15 - i);
    if (q <= 0) return;
    let pts = st.pts;
    if (st.steam) pts = pts.map(([px, py], k) => [px + Math.sin(t * 3 + k + i) * 2.5, py - ((t * 14) % 8)]);
    scrawl(ctx, pts, { closed: st.closed, w: (st.w ?? 2.6), color, progress: q, seed: hash(`${seed}:${i}:${b}`), amp: 0.9, step: 9,
      fill: q >= 1 && st.fill ? (tone === 'soft' && st.fill === C.olive ? C.moss : st.fill) : undefined });
  });
  ctx.restore();
}

/** A hand-drawn floor line across the frame. */
export function ground(ctx, { W = 1080, y = 1500, p = 1, t = 0, tone = 'soft', seed = 3 } = {}) {
  const pts = []; for (let x = 40; x <= W - 40; x += 60) pts.push([x, y + Math.sin(x * 0.013) * 2]);
  scrawl(ctx, pts, { w: 2.4, color: tone === 'soft' ? C.moss : C.ink, progress: p, seed: hash(`${seed}:${boil(t)}`), amp: 1.1 });
}

const at = (W, f) => W * f;
const SETS = {
  blank: (ctx, o) => ground(ctx, o),
  office: (ctx, o) => {
    const { W, ground: g, s, t, tone } = o, q = (k) => seg(o.p * 10, k, 1.6);
    prop(ctx, 'window', { x: at(W, 0.3), y: g - 290 * s, s, t, tone, p: q(0) });
    prop(ctx, 'shelf', { x: at(W, 0.75), y: g - 330 * s, s, t, tone, p: q(1) });
    prop(ctx, 'plant', { x: at(W, 0.09), y: g, s, t, tone, p: q(2) });
    prop(ctx, 'desk', { x: at(W, 0.66), y: g, s, t, tone, p: q(3) });
    prop(ctx, 'laptop', { x: at(W, 0.62), y: g - 96 * s, s, t, tone, p: q(4.5) });
    prop(ctx, 'mug', { x: at(W, 0.78), y: g - 96 * s, s, t, tone, p: q(5.5) });
    ground(ctx, { ...o, y: g, p: q(0) });
  },
  studio: (ctx, o) => {
    const { W, ground: g, s, t, tone } = o, q = (k) => seg(o.p * 10, k, 1.6);
    prop(ctx, 'whiteboard', { x: at(W, 0.3), y: g, s, t, tone, p: q(0) });
    prop(ctx, 'lamp', { x: at(W, 0.88), y: g, s: s * 1.4, t, tone, p: q(2), flip: true });
    prop(ctx, 'plant', { x: at(W, 0.72), y: g, s, t, tone, p: q(3) });
    ground(ctx, { ...o, y: g, p: q(0) });
  },
  podcast: (ctx, o) => {
    const { W, ground: g, s, t, tone } = o, q = (k) => seg(o.p * 10, k, 1.6);
    prop(ctx, 'shelf', { x: at(W, 0.3), y: g - 340 * s, s, t, tone, p: q(0) });
    prop(ctx, 'window', { x: at(W, 0.74), y: g - 300 * s, s: s * 0.9, t, tone, p: q(1) });
    prop(ctx, 'desk', { x: at(W, 0.5), y: g, s: s * 1.3, t, tone, p: q(2) });
    prop(ctx, 'mic', { x: at(W, 0.38), y: g - 125 * s, s, t, tone, p: q(4) });
    prop(ctx, 'mic', { x: at(W, 0.62), y: g - 125 * s, s, t, tone, p: q(4.5), flip: true });
    ground(ctx, { ...o, y: g, p: q(0) });
  },
  park: (ctx, o) => {
    const { W, ground: g, s, t, tone } = o, q = (k) => seg(o.p * 10, k, 1.6);
    prop(ctx, 'sun', { x: at(W, 0.8), y: g - 820 * s / 1.6, s, t, tone, p: q(0) });
    [[0.2, 0.62, 9], [0.55, 0.52, 14]].forEach(([fx, fy, sp], i) => {
      const x = ((at(W, fx) + t * sp) % (W + 300)) - 150;
      prop(ctx, 'cloud', { x, y: g - at(o.H, fy) * 0.7, s, t, tone, p: q(1 + i), seed: 90 + i });
    });
    prop(ctx, 'tree', { x: at(W, 0.12), y: g, s: s * 1.2, t, tone, p: q(2) });
    prop(ctx, 'tree', { x: at(W, 0.9), y: g, s, t, tone, p: q(3), seed: 77 });
    prop(ctx, 'bench', { x: at(W, 0.52), y: g, s, t, tone, p: q(4) });
    prop(ctx, 'bush', { x: at(W, 0.3), y: g, s: s * 0.8, t, tone, p: q(5) });
    ground(ctx, { ...o, y: g, p: q(0) });
  },
  city: (ctx, o) => {
    const { W, ground: g, s, t, tone } = o, q = (k) => seg(o.p * 10, k, 1.6);
    prop(ctx, 'sun', { x: at(W, 0.78), y: g - 640 * s / 1.6, s: s * 0.9, t, tone, p: q(0) });
    prop(ctx, 'skyline', { x: W / 2, y: g, s: W / 700, t, tone, p: q(1), seed: 12 });
    prop(ctx, 'cloud', { x: ((at(W, 0.3) + t * 10) % (W + 300)) - 150, y: g - 560 * s / 1.6, s, t, tone, p: q(2) });
    ground(ctx, { ...o, y: g, p: q(0) });
  },
  livingRoom: (ctx, o) => {
    const { W, ground: g, s, t, tone } = o, q = (k) => seg(o.p * 10, k, 1.6);
    prop(ctx, 'window', { x: at(W, 0.5), y: g - 330 * s, s, t, tone, p: q(0) });
    prop(ctx, 'sofa', { x: at(W, 0.5), y: g, s, t, tone, p: q(1) });
    prop(ctx, 'lamp', { x: at(W, 0.1), y: g, s: s * 1.5, t, tone, p: q(2) });
    prop(ctx, 'plant', { x: at(W, 0.9), y: g, s, t, tone, p: q(3) });
    ground(ctx, { ...o, y: g, p: q(0) });
  },
};

export const SET_NAMES = Object.keys(SETS);
export function defineSet(name, fn) { SETS[name] = fn; if (!SET_NAMES.includes(name)) SET_NAMES.push(name); }

/**
 * Draw a whole set behind the cast.
 * o: { W, H, ground (y of the floor), s (prop scale, default ≈ W/600), p (0..1 build-in), t, tone ('soft'), alpha }
 */
export function set(ctx, name, o = {}) {
  const fn = SETS[name]; if (!fn) throw Error(`unknown set "${name}"`);
  const W = o.W ?? 1080, H = o.H ?? 1920;
  const opts = { W, H, ground: o.ground ?? H * 0.68, s: o.s ?? W / 600, p: o.p ?? 1, t: o.t ?? 0, tone: o.tone ?? 'soft' };
  ctx.save(); ctx.globalAlpha *= o.alpha ?? 1; fn(ctx, opts); ctx.restore();
}
