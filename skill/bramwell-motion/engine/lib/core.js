// Bramwell Motion — core: seeded randomness, easing and time helpers.
// Pure functions only. Every frame must depend on `t` and explicit seeds,
// never on wall-clock time or on the previous frame.

/** Deterministic 32-bit PRNG (mulberry32). Returns () => [0,1). */
export function rng(seed = 1) {
  let a = (hash(seed) >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable hash for numbers or strings (FNV-1a over the string form). */
export function hash(v) {
  const s = String(v);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Uniform in [-a, a] from a generator. */
export const jit = (r, a) => (r() * 2 - 1) * a;
export const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const lerpPt = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
export const mix = lerp;

/** Progress of `t` through a segment [start, start+dur], clamped 0..1. */
export const seg = (t, start, dur) => (dur <= 0 ? (t >= start ? 1 : 0) : clamp((t - start) / dur));
/** 1 while inside [a,b), 0 outside. */
export const within = (t, a, b) => t >= a && t < b;
/** Smooth window: rises over `fin`, holds, falls over `fout`. */
export const win = (t, a, b, fin = 0.25, fout = 0.25, e = ease.outCubic) =>
  Math.min(e(seg(t, a, fin)), 1 - ease.inCubic(seg(t, b - fout, fout)));

/** Easing library. All take p in 0..1. */
export const ease = {
  linear: p => p,
  inQuad: p => p * p,
  outQuad: p => 1 - (1 - p) * (1 - p),
  inOutQuad: p => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2),
  inCubic: p => p * p * p,
  outCubic: p => 1 - Math.pow(1 - p, 3),
  inOutCubic: p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  outQuart: p => 1 - Math.pow(1 - p, 4),
  outExpo: p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  inOutSine: p => -(Math.cos(Math.PI * p) - 1) / 2,
  outBack: (p, s = 1.7) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2),
  outElastic: p => (p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
  /** Ink settle: fast in, tiny overshoot, settles like a pen lifting. */
  ink: p => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2),
};

/**
 * Boil index: hand-drawn "line boil". Lines are redrawn with a new seed
 * `fps` times a second (12 = animating on twos at 24, the classic look).
 * Use it as part of every jitter seed so still lines still feel alive.
 */
export const boil = (t, fps = 12) => Math.floor(t * fps + 1e-6);

/** Spring-ish damped oscillation for squash/stretch and settles. */
export const wobbleOut = (p, freq = 3, damp = 5) => (p <= 0 ? 0 : 1 - Math.exp(-damp * p) * Math.cos(freq * Math.PI * 2 * p));

/** Squash & stretch scale pair for a pop-in. Returns [sx, sy]. */
export function squash(p) {
  if (p <= 0) return [0, 0];
  if (p >= 1) return [1, 1];
  const s = ease.outBack(p, 2.4);
  const k = Math.sin(p * Math.PI) * 0.18; // volume-preserving bulge
  return [s * (1 + k), s * (1 - k)];
}
