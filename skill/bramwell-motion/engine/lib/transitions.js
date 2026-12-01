// Bramwell Motion — transitions. Each one covers the frame, the scene swaps
// at the midpoint (p = 0.5), then it uncovers. Draw them last, on top.
//   transition(ctx, 'inkIris', t, at, { W, H, focus: [x, y] })
// `at` is the cut time (the swap). The transition runs from at − dur/2 to at + dur/2.
import { rng, hash, jit, clamp, ease } from './core.js';
import { C, scrawl } from './ink.js';
import { inkWipe } from './scribbles.js';

const cover = (p) => (p < 0.5 ? ease.inOutCubic(p * 2) : 1);      // 0 → 1 over the first half
const uncover = (p) => (p < 0.5 ? 0 : ease.inOutCubic(p * 2 - 1)); // 0 → 1 over the second half

export const TRANSITIONS = {
  /** Ink bands sweep across and clear. The house transition. */
  inkWipe: { dur: 0.6, sfx: 'wipe', draw(ctx, p, o) { inkWipe(ctx, { W: o.W, H: o.H, p, color: o.color ?? C.olive, seed: o.seed ?? 5 }); } },

  /** An ink blot grows from the subject, then a hole opens on the new scene. For reveals. */
  inkIris: {
    dur: 0.7, sfx: 'splat',
    draw(ctx, p, o) {
      const [fx, fy] = o.focus ?? [o.W / 2, o.H * 0.55], R = Math.hypot(o.W, o.H) * 1.05, r = rng(o.seed ?? 9), n = 26;
      const blob = (rad, phase) => { ctx.moveTo(fx + rad, fy); for (let i = 1; i <= n; i++) { const a = (i / n) * Math.PI * 2, k = 1 + Math.sin(a * 3 + phase) * 0.05 + jit(r, 0.03); ctx.lineTo(fx + Math.cos(a) * rad * k, fy + Math.sin(a) * rad * k); } ctx.closePath(); };
      const out = cover(p) * R, hole = (p < 0.5 ? 0 : ease.inCubic(p * 2 - 1)) * R;
      if (out <= 0 || hole >= R) return;
      ctx.save(); ctx.fillStyle = o.color ?? C.olive; ctx.beginPath(); blob(out, 0.4);
      if (hole > 0) blob(hole, 2.1);
      ctx.fill('evenodd'); ctx.restore();
    },
  },

  /** Heavy zigzag scribbles black the frame out, then lift. For "no, actually" turns. */
  scribbleOut: {
    dur: 0.75, sfx: 'scratch',
    draw(ctx, p, o) {
      const r = rng(o.seed ?? 13), rows = 18, h = o.H / rows, inP = cover(p), outP = uncover(p);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = o.color ?? C.ink;
      for (let i = 0; i < rows; i++) {
        const a = clamp(inP * 1.5 - (i / rows) * 0.5), b = clamp(outP * 1.5 - ((rows - 1 - i) / rows) * 0.5);
        if (a <= b) continue;
        const y0 = i * h - h * 0.3, pts = [], zig = 22;
        for (let k = 0; k <= zig; k++) pts.push([(k / zig) * (o.W + 160) - 80, y0 + (k % 2 ? h * 1.6 : 0) + jit(r, 8)]);
        const from = Math.floor(b * zig), to = Math.ceil(a * zig);
        ctx.lineWidth = h * 0.62; ctx.beginPath();
        pts.slice(from, to + 1).forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
      ctx.restore();
    },
  },

  /** A fresh sheet of paper slides over with an inked edge, then slides off. For "later / next / meanwhile". */
  paperSlide: {
    dur: 0.65, sfx: 'paper',
    draw(ctx, p, o) {
      const W = o.W, H = o.H, x = p < 0.5 ? W * (1 - cover(p)) : -W * uncover(p);
      if (x >= W || x <= -W) return;
      ctx.save(); ctx.translate(x, 0); ctx.rotate(-0.012 * Math.sin(p * Math.PI));
      for (let i = 1; i <= 4; i++) { ctx.fillStyle = `rgba(43,47,37,${0.05 * (5 - i) / 4})`; ctx.fillRect(-i * 12, -40, 12, H + 80); }
      ctx.fillStyle = o.paper ?? C.sage; ctx.fillRect(0, -40, W + 40, H + 80);
      ctx.strokeStyle = C.line; ctx.lineWidth = 2;
      for (let y = 300; y < H; y += 92) { ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = C.moss; ctx.beginPath(); ctx.moveTo(150, 0); ctx.lineTo(150, H); ctx.stroke();
      scrawl(ctx, [[2, -20], [6, H * 0.5], [0, H + 20]], { w: 3.2, color: C.ink, seed: hash(o.seed ?? 3), t: o.t ?? 0 });
      ctx.restore();
    },
  },

  /** Diagonal hatching fills in, then thins out. Soft; for calm explainers. */
  hatchWipe: {
    dur: 0.7, sfx: 'pen',
    draw(ctx, p, o) {
      const W = o.W, H = o.H, gap = 34, n = Math.ceil((W + H) / gap), inP = cover(p), outP = uncover(p);
      ctx.save(); ctx.strokeStyle = o.color ?? C.olive; ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const a = clamp(inP * 1.6 - (i / n) * 0.6), b = clamp(outP * 1.6 - (i / n) * 0.6);
        const w = gap * 1.25 * (a - b); if (w <= 0) continue;
        ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(i * gap - H, H + 20); ctx.lineTo(i * gap, -20); ctx.stroke();
      }
      ctx.restore();
    },
  },

  /** Two ink lids close and open like a blink. Fast; for list beats and punchlines. */
  blink: {
    dur: 0.32, sfx: 'pop',
    draw(ctx, p, o) {
      const k = p < 0.5 ? ease.inCubic(p * 2) : 1 - ease.outCubic(p * 2 - 1);
      if (k <= 0) return;
      const h = (o.H / 2) * k + 2;
      ctx.save(); ctx.fillStyle = o.color ?? C.ink;
      ctx.fillRect(0, 0, o.W, h); ctx.fillRect(0, o.H - h, o.W, h); ctx.restore();
    },
  },

  /** No overlay: a hard cut on the beat. The swap happens exactly at `at`. */
  cut: { dur: 0, sfx: 'tick', draw() {} },
};
export const TRANSITION_NAMES = Object.keys(TRANSITIONS);

/** Register your own: draw(ctx, p, o) with p 0..1, fully covered at 0.5. */
export function defineTransition(name, def) { TRANSITIONS[name] = { dur: 0.6, sfx: 'whoosh', ...def }; }

/** Draw a transition for scene time t, with the cut (swap) at `at`. */
export function transition(ctx, name, t, at, o = {}) {
  const tr = TRANSITIONS[name]; if (!tr || !tr.dur) return;
  const dur = o.dur ?? tr.dur, p = (t - (at - dur / 2)) / dur;
  if (p <= 0 || p >= 1) return;
  tr.draw(ctx, p, { W: 1080, H: 1920, ...o, t });
}

/** Play every transition in a director plan (plan.beats[i].transitionIn). Call last in draw(). */
export function playPlan(ctx, t, plan, o = {}) {
  for (const b of plan.beats) if (b.transitionIn) transition(ctx, b.transitionIn.name, t, b.transitionIn.at, { dur: b.transitionIn.dur, seed: b.i * 7 + 3, ...o });
}
