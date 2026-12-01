// Bramwell Motion — openers: the first 1.5–2.5 s of a reel.
// A good opener earns the hook: something is being drawn on frame 0, the
// title lands on a beat, and it hands over to the scene without a cut.
//
//   const op = OPENERS.inkSplat;
//   op.draw(ctx, t, { W, H, title: 'Reels, but civilised.', kicker: 'bramwell.me' });
//   op.cues(at)   → [{ t, sfx, gain }] for the cue sheet
//   op.dur        → seconds until it hands over (draw your scene after `op.dur - op.overlap`)
//
// Every opener paints its own background only while it needs it, so the
// scene underneath can already be running during the overlap.
import { seg, clamp, ease } from './core.js';
import { C, paper } from './ink.js';
import * as S from './scribbles.js';
import { layout, words, find } from './type.js';
import { makeCharacter, makeCast, drawCharacter } from './cast.js';
import { logo } from './brand.js';
import { LOGO_VIEWBOX } from './logo-data.js';

const centerTitle = (ctx, title, { W, H, size = 120, y, color = C.ink }) =>
  layout(ctx, title.split('\n'), { x: W / 2, y: y ?? H * 0.36, size, align: 'center' });

export const OPENERS = {
  /** Olive ink splats onto the page; the title knocks out of it in paper; the splat wipes away. */
  inkSplat: {
    dur: 2.2, overlap: 0.6,
    draw(ctx, t, o) {
      const { W, H, title = 'Reels, but civilised.' } = o;
      const grow = seg(t, 0, 0.45);
      if (t < 1.6) S.splat(ctx, { cx: W / 2, cy: H * 0.4, r: W * 0.46, p: grow, color: C.olive, seed: o.seed ?? 11 });
      if (t >= 0.25 && t < 1.75) {
        const L = centerTitle(ctx, title.replace(', ', ',\n'), { W, H, size: o.size ?? 128, y: H * 0.34 });
        words(ctx, L, t, { start: 0.3, stagger: 0.09, mode: 'pop', color: C.paper });
      }
      S.inkWipe(ctx, { W, H, p: seg(t, 1.45, 0.75), color: C.olive, seed: 4 });
    },
    cues: (at = 0) => [{ t: at, sfx: 'splat', gain: -8 }, { t: at + 0.3, sfx: 'pop', gain: -12 }, { t: at + 1.45, sfx: 'wipe', gain: -10 }],
  },

  /** The title is written word by word with an ink nib, underlined, then slides up out of the way. */
  penTitle: {
    dur: 2.0, overlap: 0.5,
    draw(ctx, t, o) {
      const { W, H, title = 'Reels, but civilised.' } = o, lift = ease.inOutCubic(seg(t, 1.5, 0.5));
      ctx.save(); ctx.translate(0, -lift * H * 0.22); ctx.globalAlpha *= 1 - lift;
      const L = centerTitle(ctx, title.replace(', ', ',\n'), { W, H, size: o.size ?? 124 });
      words(ctx, L, t, { start: 0.05, stagger: 0.16, mode: 'ink' });
      const last = L.words[L.words.length - 1];
      S.underline(ctx, { x: last.x - 6, y: last.y + last.h * 1.02, len: last.w + 10, p: seg(t, 0.95, 0.4), t, sw: 9 });
      ctx.restore();
    },
    cues: (at = 0) => [{ t: at + 0.05, sfx: 'draw-on', gain: -12 }, { t: at + 0.95, sfx: 'pen', gain: -14 }, { t: at + 1.5, sfx: 'whoosh', gain: -16 }],
  },

  /** A character walks in, stops, looks at camera and waves; the title pops above. */
  walkIn: {
    dur: 2.4, overlap: 0.4,
    draw(ctx, t, o) {
      const { W, H, title = 'Hello.' } = o, c = o.character || makeCharacter(o.seed ?? 31, { pose: 'down', face: 'smile' });
      const k = ease.outCubic(seg(t, 0, 1.1)), x = -120 + (W / 2 + 120) * k, walking = t < 1.1;
      drawCharacter(ctx, c, { x, y: o.ground ?? H * 0.7, s: o.s ?? 2.6, t, walk: walking, pose: t > 1.2 ? 'wave' : 'down', from: 'down', poseK: seg(t, 1.2, 0.3), look: walking ? 2 : 0 });
      const L = centerTitle(ctx, title, { W, H, size: o.size ?? 120, y: H * 0.18 });
      words(ctx, L, t, { start: 1.25, stagger: 0.1, mode: 'pop' });
    },
    cues: (at = 0) => [{ t: at, sfx: 'shuffle', gain: -18 }, { t: at + 1.2, sfx: 'pop', gain: -12 }, { t: at + 1.25, sfx: 'pluck', gain: -16 }],
  },

  /** Three-two-one film leader, drawn in ink circles; on "one" the page snaps to the title. */
  countdown: {
    dur: 2.1, overlap: 0.3,
    draw(ctx, t, o) {
      const { W, H } = o, n = Math.min(2, Math.floor(t / 0.5));
      if (t < 1.5) {
        const u = (t % 0.5) / 0.5, R = W * 0.26;
        S.circle(ctx, { cx: W / 2, cy: H * 0.42, rx: R, ry: R, p: Math.min(1, u * 1.6), t, sw: 7, seed: n + 1 });
        ctx.save(); ctx.translate(W / 2, H * 0.42); ctx.rotate(u * Math.PI * 2);
        ctx.strokeStyle = C.moss; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -R * 0.92); ctx.stroke(); ctx.restore();
        const L = layout(ctx, [String(3 - n)], { x: W / 2, y: H * 0.42 - 150, size: 260, align: 'center' });
        words(ctx, L, (t % 0.5) + 1, { start: 0.88, dur: 0.25, mode: 'pop' });
      } else {
        const L = centerTitle(ctx, (o.title || 'Action.'), { W, H, size: o.size ?? 140 });
        words(ctx, L, t, { start: 1.5, stagger: 0.08, mode: 'pop' });
      }
    },
    cues: (at = 0) => [0, 0.5, 1].map((d, i) => ({ t: at + d, sfx: 'tick', gain: -10, rate: 1 + i * 0.12 })).concat([{ t: at + 1.5, sfx: 'chime', gain: -12 }]),
  },

  /** The cast pops in one by one, a burst over each; title on top. Best for "meet the team" or series intros. */
  castCall: {
    dur: 2.3, overlap: 0.5,
    draw(ctx, t, o) {
      const { W, H, title = 'Meet the cast.' } = o, cast = o.cast || makeCast(o.seed ?? 2026, 3, [{ pose: 'wave' }, { pose: 'cheer' }, { pose: 'shrug' }]);
      const L = centerTitle(ctx, title, { W, H, size: o.size ?? 110, y: H * 0.16 });
      words(ctx, L, t, { start: 0.05, stagger: 0.08, mode: 'rise' });
      cast.forEach((c, i) => {
        const x = W * (0.22 + i * 0.28), p = seg(t, 0.35 + i * 0.28, 0.42);
        drawCharacter(ctx, c, { x, y: o.ground ?? H * 0.68, s: o.s ?? 1.9, t, pop: p });
        S.burst(ctx, { cx: x, cy: (o.ground ?? H * 0.68) - 520, r: 60, p: seg(t, 0.45 + i * 0.28, 0.3) * (1 - seg(t, 1.6, 0.3)), t, sw: 5 });
      });
    },
    cues: (at = 0) => [0, 1, 2].map(i => ({ t: at + 0.35 + i * 0.28, sfx: 'pop', gain: -11, rate: 1 + i * 0.1, pan: [-0.4, 0, 0.4][i] })),
  },

  /** Brand sting: the logo tile pops, the scribble draws itself, the wordmark slides out. */
  logoSting: {
    dur: 2.0, overlap: 0.4,
    draw(ctx, t, o) {
      const { W, H, dark = true } = o, h = o.h ?? 150, lw = h * LOGO_VIEWBOX[0] / LOGO_VIEWBOX[1];
      if (t < 1.75) paper(ctx, W, H, dark ? C.olive : C.paper);
      logo(ctx, { x: (W - lw) / 2, y: H * 0.42 - h / 2, h, dark, tile: seg(t, 0.05, 0.45), draw: seg(t, 0.2, 0.9), word: seg(t, 0.7, 0.5) });
      S.inkWipe(ctx, { W, H, p: seg(t, 1.45, 0.6), color: dark ? C.paper : C.olive, seed: 6 });
    },
    cues: (at = 0) => [{ t: at + 0.05, sfx: 'pop', gain: -10 }, { t: at + 0.2, sfx: 'draw-on', gain: -12 }, { t: at + 0.7, sfx: 'whoosh', gain: -16 }, { t: at + 1.45, sfx: 'wipe', gain: -11 }],
  },

  /** Scribbled-over page: hatching fills the frame, then gets scratched away to reveal the title. */
  scratchReveal: {
    dur: 2.0, overlap: 0.5,
    draw(ctx, t, o) {
      const { W, H, title = 'Look closer.' } = o;
      const L = centerTitle(ctx, title, { W, H, size: o.size ?? 130 });
      words(ctx, L, t, { start: 0.9, mode: 'none' });
      const fade = 1 - ease.inCubic(seg(t, 0.85, 0.6));
      if (fade > 0) {
        ctx.save(); ctx.globalAlpha *= fade;
        S.hatch(ctx, { x: 60, y: H * 0.2, w: W - 120, h: H * 0.42, p: seg(t, 0, 0.55), t, gap: 26, sw: 5, radius: 30 });
        ctx.restore();
      }
      const w = find(L, L.words[L.words.length - 1].text);
      S.underline(ctx, { x: w.x, y: w.y + w.h * 1.02, len: w.w, p: seg(t, 1.3, 0.4), t, sw: 9 });
    },
    cues: (at = 0) => [{ t: at, sfx: 'scratch', gain: -10 }, { t: at + 0.85, sfx: 'paper', gain: -13 }, { t: at + 1.3, sfx: 'pen', gain: -14 }],
  },
};

export const OPENER_NAMES = Object.keys(OPENERS);
export function defineOpener(name, def) { OPENERS[name] = def; if (!OPENER_NAMES.includes(name)) OPENER_NAMES.push(name); }

/** Which opener fits which hook family (see reference/hooks.md). */
export const OPENER_FOR = {
  'pattern-break': 'inkSplat', roast: 'scratchReveal', question: 'penTitle', story: 'walkIn',
  list: 'countdown', 'series': 'logoSting', launch: 'logoSting', team: 'castCall', 'how-to': 'penTitle',
};
export { clamp };
