// Bramwell Motion — procedural sound kit (pure JS, 48 kHz mono Float32).
// Dry, short, paper-and-pen sounds that match the ink look. Every sound is
// seeded, so the same cue always renders the same audio.
export const SR = 48000;

function rng(seed = 1) {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const buf = (sec) => new Float32Array(Math.max(1, Math.round(sec * SR)));

/** RBJ biquad, applied in place. type: lp|hp|bp. f may be a function of i. */
function biquad(x, type, f, q = 0.707) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const fixed = typeof f === 'number';
  let c = fixed ? coef(type, f, q) : null;
  for (let i = 0; i < x.length; i++) {
    if (!fixed && (i & 31) === 0) c = coef(type, f(i), q);
    const y = c[0] * x[i] + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}
function coef(type, f, q) {
  const w = (2 * Math.PI * Math.min(f, SR * 0.45)) / SR, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2; const a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
  if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; }
  else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; }
  else { b0 = al; b1 = 0; b2 = -al; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
const env = (i, n, atk, rel) => Math.min(1, i / Math.max(1, atk * SR)) * Math.exp(-(i / SR) / rel);
const norm = (x, peak = 0.9) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m; return x; };

export const sounds = {
  /** Pen scratching paper: bandpassed noise with stroke-rate amplitude. */
  pen({ dur = 0.6, seed = 1, rate = 11 } = {}) {
    const r = rng(seed), x = buf(dur), ph = r() * 6;
    for (let i = 0; i < x.length; i++) {
      const t = i / SR, strokes = 0.55 + 0.45 * Math.sin(2 * Math.PI * rate * t + ph + Math.sin(t * 7) * 2);
      const fade = Math.min(1, t / 0.02, (dur - t) / 0.06);
      x[i] = (r() * 2 - 1) * strokes * strokes * Math.max(0, fade);
    }
    biquad(x, 'bp', 3800, 0.9); biquad(x, 'hp', 1400);
    return norm(x, 0.7);
  },
  /** Pencil tick / tap: tiny transient. */
  tick({ seed = 2, tone = 2600 } = {}) {
    const r = rng(seed), x = buf(0.05);
    for (let i = 0; i < x.length; i++) x[i] = ((r() * 2 - 1) * 0.6 + Math.sin(2 * Math.PI * tone * i / SR) * 0.5) * Math.exp(-i / (SR * 0.006));
    biquad(x, 'hp', 900);
    return norm(x, 0.8);
  },
  /** Soft pop for a character or card appearing. */
  pop({ seed = 3, f0 = 820, f1 = 260 } = {}) {
    const r = rng(seed), x = buf(0.12); let ph = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / SR, f = f1 + (f0 - f1) * Math.exp(-t / 0.018);
      ph += (2 * Math.PI * f) / SR;
      x[i] = Math.sin(ph) * env(i, x.length, 0.002, 0.035) + (i < SR * 0.004 ? (r() * 2 - 1) * 0.3 : 0);
    }
    return norm(x, 0.85);
  },
  /** Paper swish / page slide (transitions, cards sliding). */
  paper({ dur = 0.35, seed = 4, bright = 1 } = {}) {
    const r = rng(seed), x = buf(dur);
    for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = (r() * 2 - 1) * Math.sin(Math.PI * Math.min(1, t / dur)) ** 1.6 * (0.7 + 0.3 * Math.sin(t * 90 + r())); }
    biquad(x, 'bp', (i) => 900 + 2400 * bright * (i / x.length), 0.8);
    return norm(x, 0.6);
  },
  /** Whoosh: band sweep, for ink wipes. */
  whoosh({ dur = 0.5, seed = 5, up = true } = {}) {
    const r = rng(seed), x = buf(dur);
    for (let i = 0; i < x.length; i++) { const t = i / dur / SR; x[i] = (r() * 2 - 1) * Math.sin(Math.PI * t) ** 2; }
    biquad(x, 'bp', (i) => { const k = i / x.length; return up ? 350 + 2600 * k * k : 2800 - 2400 * k; }, 1.4);
    return norm(x, 0.7);
  },
  /** Soft thud: an ink drop landing, a card set down. */
  thud({ seed = 6, f = 72 } = {}) {
    const r = rng(seed), x = buf(0.32); let ph = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / SR, ff = f * (1 + 1.4 * Math.exp(-t / 0.02)); ph += (2 * Math.PI * ff) / SR;
      x[i] = (Math.sin(ph) + 0.3 * Math.sin(ph * 2.01)) * env(i, x.length, 0.001, 0.07) + (i < SR * 0.006 ? (r() * 2 - 1) * 0.25 : 0);
    }
    biquad(x, 'lp', 1800);
    return norm(x, 0.9);
  },
  /** Splat: wet ink hitting paper. */
  splat({ seed = 7 } = {}) {
    const r = rng(seed), x = buf(0.28);
    for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = (r() * 2 - 1) * Math.exp(-t / 0.045) * (1 + 0.6 * Math.sin(t * 2 * Math.PI * 38)); }
    biquad(x, 'lp', 2600); biquad(x, 'hp', 120);
    const th = sounds.thud({ seed, f: 95 });
    for (let i = 0; i < th.length && i < x.length; i++) x[i] += th[i] * 0.45;
    return norm(x, 0.85);
  },
  /** Bell chime (logo reveal, "done"). Notes in Hz. */
  chime({ notes = [1318.5, 1975.5], seed = 8, decay = 1.1 } = {}) {
    const x = buf(decay * 1.6);
    notes.forEach((f, n) => {
      for (let i = 0; i < x.length; i++) {
        const t = i / SR - n * 0.07; if (t < 0) continue;
        const e = Math.min(1, t / 0.003) * Math.exp(-t / decay);
        x[i] += (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / 0.15)) * e;
      }
    });
    void seed;
    return norm(x, 0.6);
  },
  /** Plucked note (Karplus-Strong) — light, wooden. */
  pluck({ f = 523.25, dur = 0.9, seed = 9, bright = 0.5 } = {}) {
    const r = rng(seed), x = buf(dur), N = Math.round(SR / f), line = new Float32Array(N);
    for (let i = 0; i < N; i++) line[i] = r() * 2 - 1;
    let lp = 0;
    for (let i = 0; i < x.length; i++) {
      const j = i % N, nxt = line[(i + 1) % N];
      const v = 0.5 * (line[j] + nxt) * 0.996; lp += (v - lp) * (0.35 + bright * 0.5);
      line[j] = lp; x[i] = lp * Math.min(1, i / 48);
    }
    return norm(x, 0.6);
  },
  /** Spring "boing" for squash & stretch gags. */
  boing({ seed = 10, f = 240 } = {}) {
    const x = buf(0.5); let ph = 0;
    for (let i = 0; i < x.length; i++) { const t = i / SR; ph += (2 * Math.PI * f * (1 + 0.25 * Math.sin(2 * Math.PI * 14 * t) * Math.exp(-t / 0.2))) / SR; x[i] = Math.sin(ph) * env(i, x.length, 0.003, 0.14); }
    void seed;
    return norm(x, 0.6);
  },
  /** Typewriter-ish key for 'type' text mode. */
  key({ seed = 11 } = {}) { return sounds.tick({ seed, tone: 1800 + (seed % 5) * 150 }); },
};

/**
 * Procedural music bed: a calm pentatonic pluck pattern over a soft
 * two-note pad. Light, editorial, never louder than the voice.
 * bpm ~ 92–104. Returns mono Float32 of `dur` seconds.
 */
export function bed({ dur = 30, bpm = 96, seed = 21, root = 261.63 } = {}) {
  const r = rng(seed), x = new Float32Array(Math.round(dur * SR));
  const scale = [0, 2, 4, 7, 9, 12, 14, 16].map(s => root * Math.pow(2, s / 12));
  const beat = 60 / bpm, steps = Math.floor(dur / (beat / 2));
  const motif = Array.from({ length: 8 }, () => Math.floor(r() * scale.length));
  for (let s = 0; s < steps; s++) {
    if (s % 8 === 7 || (s % 2 === 1 && r() < 0.55)) continue;
    const bar = Math.floor(s / 8), note = scale[(motif[s % 8] + (bar % 4 === 3 ? 2 : 0)) % scale.length];
    const p = sounds.pluck({ f: note, dur: 0.8, seed: seed + s, bright: 0.3 }), at = Math.round(s * (beat / 2) * SR);
    const g = (s % 8 === 0 ? 0.5 : 0.32) * (0.85 + r() * 0.3);
    for (let i = 0; i < p.length && at + i < x.length; i++) x[at + i] += p[i] * g;
  }
  // pad: root + fifth, slow swell per 4 bars
  const pad = [root / 2, (root / 2) * 1.5, root * 0.75 * 1.25];
  for (let i = 0; i < x.length; i++) {
    const t = i / SR, sw = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / (beat * 16));
    let v = 0; for (const f of pad) v += Math.sin(2 * Math.PI * f * t + Math.sin(t * 0.7) * 0.3);
    x[i] += v * 0.035 * (0.4 + 0.6 * sw) * Math.min(1, t / 1.5, (dur - t) / 2);
  }
  return norm(x, 0.5);
}

/** Signature names used in scenes, mapped to procedural stand-ins. Drop a
 *  file at <project>/audio/sfx/<name>.mp3 (e.g. from ElevenLabs) to override. */
export const ALIASES = {
  'draw-on': ['pen', { dur: 0.9, rate: 9 }],
  scratch: ['pen', { dur: 0.5, rate: 17 }],
  circle: ['pen', { dur: 0.6, rate: 7 }],
  wipe: ['whoosh', { dur: 0.55 }],
  'tick-check': ['tick', { tone: 2200 }],
  shuffle: ['paper', { dur: 0.25, bright: 1.4 }],
};

/** Render a named sound. name may carry params: "pluck:659.25". */
export function render(name, opts = {}) {
  if (ALIASES[name]) { const [b, o] = ALIASES[name]; return sounds[b]({ ...o, ...opts }); }
  const [base, arg] = String(name).split(':');
  const fn = sounds[base];
  if (!fn) throw Error(`unknown procedural sound "${base}" — have: ${Object.keys(sounds).join(', ')}`);
  if (base === 'pluck' && arg) opts.f = Number(arg);
  if (base === 'pen' && arg) opts.dur = Number(arg);
  return fn(opts);
}
