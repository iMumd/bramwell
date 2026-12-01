// Bramwell — opening reel. "Reels, but civilised."
// Every beat is anchored to the narration (audio/vo.words.json) with
// fallbacks, so the storyboard works before the voice exists and retimes
// itself if the voice is regenerated.
import { seg, ease, clamp, win, lerp, rng, squash } from '/engine/lib/core.js';
import { C, paper, line, smooth } from '/engine/lib/ink.js';
import { makeCast, makeCharacter, drawCharacter } from '/engine/lib/cast.js';
import * as S from '/engine/lib/scribbles.js';
import { layout, words, find, span, label, captions, font, FONT } from '/engine/lib/type.js';
import { logo, mark, chrome, card, button, toast } from '/engine/lib/brand.js';
import { at, loadWords, cueSheet } from '/engine/lib/timeline.js';

export const meta = { W: 1080, H: 1920, fps: 30, duration: 25, title: 'Bramwell — opening reel' };
export const sound = { voice: 'audio/vo.mp3', voiceAt: 0.15, music: 'audio/music.mp3', musicGain: -15, duck: 8, musicFadeOut: 1.8 };

const VO_OFFSET = sound.voiceAt;
let VO = [], T = {};
export async function init() {
  VO = await loadWords();
  const a = (p, f) => (at(VO, p, f) ?? f) + VO_OFFSET;
  T = {
    hook: 0, bold: a('bold choice', 2.2),
    meet: a('meet bramwell', 3.5), ink: a('ink', 4.9), cast: a('cast', 6.2), never: a('never', 7.1), twice: a('twice', 7.7),
    describe: a('you describe', 8.6), hook2: a('writes the hook', 10.2), scenes: a('draws the scenes', 11.5), voice: a('adds the voice', 12.6),
    hand: a('hand-drawn', 14.6), purpose: a('on purpose', 15.7), civ: a('civilised', 17), mostly: a('mostly', 18.1),
    cta: a("it's a claude skill", 19), get: a('get it at', 20.4), domain: a('bramwell dot me', 21), end: meta.duration,
  };
}

// ------------------------------------------------------------------ helpers
const SAFE = { l: 72, r: 930 };
const FEET = 1310;

/** A stiff, too-perfect "stock clipart" person: geometric, moss grey, lifeless. */
function clipart(ctx, x, y, s, a, t) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y - Math.abs(Math.sin(t * 3)) * 6 * s); ctx.scale(s, s);
  ctx.fillStyle = '#C9CCBC';
  ctx.beginPath(); ctx.arc(0, -205, 42, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-46, -158, 92, 112, 30); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-40, -52, 34, 54, 14); ctx.roundRect(6, -52, 34, 54, 14); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-74, -150, 24, 86, 12); ctx.fill();
  ctx.save(); ctx.translate(62, -146); ctx.rotate(-2.4 + Math.sin(t * 6) * 0.25); ctx.beginPath(); ctx.roundRect(-12, 0, 24, 86, 12); ctx.fill(); ctx.restore();
  ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(-14, -212, 5, 0, 7); ctx.arc(14, -212, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = C.white; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -200, 18, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  ctx.restore();
}

/** Character that pops in at `t0` and (optionally) reshuffles at given times. */
function shuffled(ctx, specs, swaps, t, st) {
  let k = 0; for (const s of swaps) if (t >= s) k++;
  const spec = specs[Math.min(k, specs.length - 1)];
  const last = swaps.filter(s => t >= s).pop();
  let pop = st.pop;
  if (last != null) { const d = t - last; pop = d < 0.09 ? 1 - d / 0.09 * 0.92 : Math.min(1, 0.08 + (d - 0.09) / 0.3); }
  drawCharacter(ctx, spec, { ...st, pop });
  if (last != null && t - last < 0.35) S.burst(ctx, { cx: st.x, cy: st.y - 250 * st.s / 1.6, r: 70, p: seg(t, last, 0.3), t, sw: 5, n: 8, rot: k });
}

// ------------------------------------------------------------------ cast
const hero = makeCharacter(31, { hair: 'messy', glasses: true, face: 'sarcastic', pose: 'down', tie: true, look: -2 });
const SH = [
  [makeCharacter(101, { pose: 'wave', face: 'smile' }), makeCharacter(207, { pose: 'cheer', face: 'open', hair: 'cap' }), makeCharacter(305, { pose: 'shrug', face: 'sarcastic', hair: 'long' })],
  [makeCharacter(112, { pose: 'think', face: 'deadpan', hair: 'bun' }), makeCharacter(219, { pose: 'point', face: 'sarcastic', hair: 'spiky' }), makeCharacter(318, { pose: 'wave', face: 'smile', hair: 'pony' })],
  [makeCharacter(124, { pose: 'pen', face: 'smile', hair: 'short', glasses: true }), makeCharacter(231, { pose: 'crossed', face: 'deadpan', hair: 'messy' }), makeCharacter(329, { pose: 'cheer', face: 'open', hair: 'bald' })],
  [makeCharacter(136, { pose: 'shrug', face: 'sarcastic', hair: 'pony', glasses: true }), makeCharacter(243, { pose: 'wave', face: 'smile', hair: 'bun' }), makeCharacter(341, { pose: 'think', face: 'deadpan', hair: 'cap' })],
];
const writer = makeCharacter(77, { pose: 'pen', hair: 'long', glasses: true, face: 'smile' });
const civ = makeCast(909, 3, [{ pose: 'wave', face: 'smile' }, { pose: 'cheer', face: 'open' }, { pose: 'crossed', face: 'sarcastic' }]);
const endPair = [makeCharacter(55, { pose: 'wave', face: 'smile', hair: 'messy', glasses: true }), makeCharacter(66, { pose: 'crossed', face: 'sarcastic', hair: 'spiky' })];

// ------------------------------------------------------------------ draw
export function draw(ctx, t, env) {
  const { W, H } = env;
  const dark = t >= T.cta + 0.25;
  paper(ctx, W, H, dark ? C.olive : C.paper, dark ? 0.02 : 0.035);
  if (t < T.meet) hook(ctx, t);
  else if (t < T.describe) meet(ctx, t);
  else if (t < T.hand) how(ctx, t);
  else if (t < T.cta + 0.25) turn(ctx, t);
  if (t >= T.cta - 0.2) cta(ctx, t);
  if (t >= T.meet - 0.3 && t < T.cta + 0.3) chrome(ctx, { W, H, kicker: kicker(t), p: seg(t, T.meet + 0.3, 0.4) });
  // transitions: olive ink wipe into Meet, ink wipe into the olive end card
  S.inkWipe(ctx, { W, H, p: seg(t, T.meet - 0.32, 0.64), color: C.olive, seed: 3 });
  S.inkWipe(ctx, { W, H, p: seg(t, T.cta - 0.25, 0.55), color: C.olive, seed: 8 });
  const spoken = VO.map(w => ({ ...w, start: w.start + VO_OFFSET, end: w.end + VO_OFFSET })).filter(w => w.start >= T.bold - 0.05 && w.start < T.cta - 0.1);
  captions(ctx, spoken, t, {
    y: 1430, size: 46, max: 4, W, color: dark ? C.paper : C.ink, dim: dark ? C.moss : C.muted, accent: dark ? C.moss : C.olive,
  });
}
const kicker = (t) => (t < T.describe ? 'Random by design' : t < T.hand ? 'How it works' : 'Hello');

// 1 — HOOK -----------------------------------------------------------------
function hook(ctx, t) {
  const L = layout(ctx, ['Still using', 'stock clipart?'], { x: SAFE.l, y: 290, size: 138 });
  words(ctx, L, t, { start: -0.75, stagger: 0.09, dur: 0.4, mode: 'rise' }); // frame 0 already reads
  const w = find(L, 'clipart?');
  S.underline(ctx, { x: w.x, y: w.y + w.h + 6, len: w.w - 20, p: seg(t, 0.75, 0.4), t, seed: 2 });
  // clipart figure, scratched out on "Bold"
  const gone = seg(t, T.bold + 0.35, 0.35);
  clipart(ctx, 300, FEET, 1.75, 1 - gone, t);
  S.scratch(ctx, { x: 150, y: 1010, len: 320, h: 280, n: 15, p: seg(t, T.bold - 0.15, 0.4), t, sw: 9, color: C.ink });
  S.scratch(ctx, { x: 165, y: 1130, len: 300, h: 240, n: 13, p: seg(t, T.bold + 0.05, 0.35), t, sw: 9, color: C.ink, seed: 9 });
  // our character draws itself in, then side-eyes the clipart
  const rv = seg(t, 1.15, 0.95);
  drawCharacter(ctx, hero, { x: 740, y: FEET, s: 2.6, t, reveal: rv, look: t > T.bold ? -2 : 2, face: t > T.bold ? 'sarcastic' : 'smile', pose: t > T.bold + 0.2 ? 'crossed' : 'down', from: 'down', poseK: seg(t, T.bold + 0.2, 0.3) });
  if (t > T.bold) S.arrow(ctx, { from: [590, 700], to: [450, 800], bend: -0.35, p: seg(t, T.bold + 0.1, 0.4), t, sw: 6 });
}

// 2 — MEET -----------------------------------------------------------------
function meet(ctx, t) {
  const t0 = T.meet;
  const size = 132, x = (1080 - size * (244.3 / 64)) / 2;
  logo(ctx, { x, y: 380, h: size, tile: seg(t, t0 + 0.1, 0.45), draw: seg(t, t0 + 0.25, 0.9), word: seg(t, t0 + 0.55, 0.5) });
  const L = layout(ctx, ['Every reel gets', 'a new cast.'], { x: 540, y: 600, size: 92, align: 'center' });
  words(ctx, L, t, { start: T.ink - 0.1, stagger: 0.08, mode: 'rise' });
  const sp = span(L, 3, 5);
  S.underline(ctx, { x: sp.x + 30, y: sp.y + sp.h + 4, len: sp.w - 40, p: seg(t, T.cast, 0.45), t, seed: 4 });
  const xs = [235, 540, 845];
  SH.forEach(() => {});
  for (let i = 0; i < 3; i++) {
    const t1 = T.ink + 0.25 + i * 0.22;
    const specs = SH.map(row => row[i]);
    shuffled(ctx, specs, [T.never - 0.02 + i * 0.05, T.twice + i * 0.05, T.twice + 0.42 + i * 0.05], t, { x: xs[i], y: FEET, s: 1.85, t, pop: seg(t, t1, 0.45) });
  }
}

// 3 — HOW ------------------------------------------------------------------
function how(ctx, t) {
  const t0 = T.describe;
  // prompt card
  const cx = SAFE.l, cy = 330, cw = 1080 - SAFE.l - 150, ch = 210;
  card(ctx, { x: cx, y: cy, w: cw, h: ch, bg: C.white, border: null, p: seg(t, t0, 0.35) });
  S.frame(ctx, { x: cx, y: cy, w: cw, h: ch, p: seg(t, t0 + 0.05, 0.5), t, sw: 4.5, seed: 12 });
  label(ctx, 'Describe your reel', cx + 34, cy + 46, { size: 24, color: C.muted, alpha: seg(t, t0 + 0.2, 0.3) });
  const brief = 'A 25-second launch reel. Dry, British, slightly smug.';
  const n = Math.floor(brief.length * ease.inOutQuad(seg(t, t0 + 0.35, 1.35)));
  ctx.save(); font(ctx, { family: FONT.text, size: 38, weight: 500 }); ctx.fillStyle = C.ink; ctx.textBaseline = 'alphabetic';
  const lines = wrap(ctx, brief.slice(0, n), cw - 68);
  lines.forEach((ln, i) => ctx.fillText(ln, cx + 34, cy + 112 + i * 52));
  const last = lines[lines.length - 1] || '', caretX = cx + 34 + ctx.measureText(last).width + 4;
  if (Math.floor(t * 2.4) % 2 === 0 || n < brief.length) { ctx.fillStyle = C.olive; ctx.fillRect(caretX, cy + 112 - 34 + (lines.length - 1) * 52, 4, 42); }
  ctx.restore();
  // three result rows
  const rows = [[T.hook2, 'Hook, written', 'Still using stock clipart?'], [T.scenes, 'Scenes, drawn', '5 beats · random cast'], [T.voice, 'Voice & sound, added', 'Narration · pen · paper · bed']];
  rows.forEach(([ts, head, sub], i) => {
    const y = 600 + i * 150, p = seg(t, ts - 0.1, 0.4);
    card(ctx, { x: cx, y, w: 600, h: 126, p, r: 28 });
    if (p <= 0) return;
    ctx.save(); ctx.globalAlpha *= clamp(p * 2);
    font(ctx, { family: FONT.text, size: 34, weight: 600 }); ctx.fillStyle = C.ink; ctx.fillText(head, cx + 110, y + 56 + (1 - ease.outExpo(p)) * 40);
    font(ctx, { family: FONT.text, size: 24, weight: 400 }); ctx.fillStyle = C.muted; ctx.fillText(sub, cx + 110, y + 94 + (1 - ease.outExpo(p)) * 40);
    ctx.restore();
    S.check(ctx, { x: cx + 32, y: y + 62, s: 48, p: seg(t, ts + 0.2, 0.3), t, sw: 7 });
  });
  // the writer character keeps drawing
  drawCharacter(ctx, writer, { x: 790, y: FEET, s: 2.1, t, pop: seg(t, t0 + 0.4, 0.45), tilt: Math.sin(t * 7) * 0.03 });
  S.squiggle(ctx, { x: 860, y: 1050, len: 60, amp: 6, per: 18, p: (t * 1.6) % 1, t, sw: 4 });
}
function wrap(ctx, text, maxW) {
  const out = []; let cur = '';
  for (const w of text.split(' ')) { const tryL = cur ? cur + ' ' + w : w; if (ctx.measureText(tryL).width > maxW && cur) { out.push(cur); cur = w; } else cur = tryL; }
  out.push(cur); return out;
}

// 4 — TURN -----------------------------------------------------------------
function turn(ctx, t) {
  const t0 = T.hand;
  label(ctx, 'Hand-drawn.', SAFE.l, 360, { size: 34, weight: 600, color: C.ink, alpha: seg(t, t0, 0.25) });
  label(ctx, 'On purpose.', SAFE.l + 230, 360, { size: 34, weight: 500, color: C.muted, alpha: seg(t, T.purpose, 0.25) });
  const L = layout(ctx, ['Reels, but', 'civilised.'], { x: SAFE.l, y: 440, size: 150 });
  words(ctx, L, t, { start: t0 + 0.05, stagger: 0.1, mode: 'rise' });
  const w = find(L, 'civilised.');
  S.circle(ctx, { cx: w.x + w.w / 2 - 6, cy: w.y + w.h * 0.58, rx: w.w * 0.6, ry: w.h * 0.6, p: seg(t, T.civ - 0.05, 0.6), t, sw: 6 });
  // "mostly." — the dry footnote
  const mp = seg(t, T.mostly - 0.05, 0.35);
  if (mp > 0) {
    ctx.save(); ctx.translate(780, 860); ctx.rotate(-0.12);
    font(ctx, { family: FONT.display, size: 72, style: 'italic' }); ctx.fillStyle = C.olive; ctx.globalAlpha *= clamp(mp * 2);
    const tw = ctx.measureText('mostly.').width;
    ctx.beginPath(); ctx.rect(-10, -80, (tw + 20) * ease.outCubic(mp), 120); ctx.clip(); ctx.fillText('mostly.', 0, 0); ctx.restore();
    S.arrow(ctx, { from: [800, 800], to: [690, 720], bend: 0.4, p: seg(t, T.mostly + 0.15, 0.35), t, sw: 5, head: 26 });
  }
  const xs = [235, 540, 845];
  civ.forEach((c, i) => drawCharacter(ctx, c, { x: xs[i], y: FEET, s: 1.8, t, reveal: seg(t, t0 + 0.2 + i * 0.18, 0.8) }));
  S.burst(ctx, { cx: 930, cy: 1000, r: 70, p: seg(t, T.civ + 0.2, 0.4), t });
}

// 5 — CTA (olive end card) ---------------------------------------------------
function cta(ctx, t) {
  const t0 = T.cta + 0.2;
  if (t < t0) return;
  const size = 110, lw = size * (244.3 / 64), x = (1080 - lw) / 2;
  logo(ctx, { x, y: 270, h: size, dark: true, tile: seg(t, t0, 0.45), draw: seg(t, t0 + 0.1, 0.8), word: seg(t, t0 + 0.4, 0.5) });
  const L = layout(ctx, ['A Claude skill', 'for making reels.'], { x: 540, y: 440, size: 84, align: 'center' });
  words(ctx, L, t, { start: t0 + 0.3, stagger: 0.07, mode: 'rise', color: C.paper });
  // paper card with two characters
  const cp = seg(t, t0 + 0.5, 0.5);
  card(ctx, { x: 150, y: 660, w: 780, h: 500, bg: C.paper, border: null, p: cp, r: 40 });
  if (cp > 0.3) {
    drawCharacter(ctx, endPair[0], { x: 410, y: 1105, s: 1.6, t, pop: seg(t, t0 + 0.7, 0.45) });
    drawCharacter(ctx, endPair[1], { x: 680, y: 1105, s: 1.6, t, pop: seg(t, t0 + 0.85, 0.45) });
    S.burst(ctx, { cx: 850, cy: 750, r: 50, p: seg(t, t0 + 1.1, 0.4), t, sw: 5 });
  }
  // button + domain
  const bp = seg(t, T.get - 0.1, 0.4);
  ctx.save(); font(ctx, { family: FONT.text, size: 34, weight: 600 }); const bw = ctx.measureText('Get the skill').width + 34 * 1.1 + 34 * 1.8; ctx.restore();
  button(ctx, { x: (1080 - bw) / 2, y: 1205, text: 'Get the skill', kind: 'paper', p: bp, press: seg(t, T.domain + 0.2, 0.25), arrow: true });
  const dp = seg(t, T.domain - 0.05, 0.4);
  if (dp > 0) {
    ctx.save(); font(ctx, { family: FONT.text, size: 44, weight: 600, tracking: -0.02 }); ctx.textAlign = 'center'; ctx.fillStyle = C.paper; ctx.globalAlpha *= clamp(dp * 2);
    ctx.fillText('bramwell.me', 540, 1370); const dw = ctx.measureText('bramwell.me').width; ctx.restore();
    S.underline(ctx, { x: 540 - dw / 2, y: 1392, len: dw, p: seg(t, T.domain + 0.25, 0.45), t, color: C.moss, sw: 6, seed: 5 });
  }
  toast(ctx, { y: 1430, text: 'Reel exported. Looks almost civilised.', p: seg(t, T.domain + 1.4, 0.45) });
}

// ------------------------------------------------------------------ sound
export function cues() {
  const { cue, list } = cueSheet();
  // hook
  cue(0.0, 'tick', { gain: -14 });
  cue(0.75, 'pen', { gain: -15, seed: 2 });
  cue(1.15, 'draw-on', { gain: -13 });
  cue(T.bold - 0.15, 'scratch', { gain: -9 });
  cue(T.bold + 0.1, 'whoosh', { gain: -20, seed: 3 });
  // into Meet
  cue(T.meet - 0.32, 'wipe', { gain: -11 });
  cue(T.meet + 0.1, 'pop', { gain: -10, seed: 4 });
  cue(T.meet + 0.25, 'pen', { gain: -15, seed: 5 });
  cue(T.meet + 0.65, 'chime', { gain: -16 });
  for (let i = 0; i < 3; i++) cue(T.ink + 0.25 + i * 0.22, 'pop', { gain: -11, seed: 10 + i, rate: 1 + i * 0.08, pan: [-0.4, 0, 0.4][i] });
  cue(T.cast, 'pen', { gain: -15, seed: 6 });
  for (const s of [T.never - 0.02, T.twice, T.twice + 0.42]) for (let i = 0; i < 3; i++) cue(s + i * 0.05, 'pop', { gain: -14, seed: 20 + i, rate: 1.15 + i * 0.1, pan: [-0.4, 0, 0.4][i] });
  // how
  cue(T.describe, 'paper', { gain: -13, seed: 7 });
  const brief = 'A 25-second launch reel. Dry, British, slightly smug.';
  for (let k = 0; k < brief.length; k += 2) { const p = k / brief.length; const tt = T.describe + 0.35 + 1.35 * (p < 0.5 ? Math.sqrt(p / 2) : 1 - Math.sqrt((1 - p) / 2)); cue(tt, 'key', { gain: -21, seed: 30 + k, pan: 0.1 }); }
  for (const ts of [T.hook2, T.scenes, T.voice]) { cue(ts - 0.1, 'paper', { gain: -16, seed: 8 }); cue(ts + 0.2, 'tick-check', { gain: -11 }); }
  // turn
  cue(T.hand, 'paper', { gain: -15, seed: 9 });
  for (let i = 0; i < 3; i++) cue(T.hand + 0.2 + i * 0.18, 'pen', { gain: -18, seed: 40 + i, pan: [-0.4, 0, 0.4][i] });
  cue(T.civ - 0.05, 'circle', { gain: -10 });
  cue(T.mostly - 0.05, 'pen', { gain: -14, seed: 11 });
  cue(T.civ + 0.2, 'pop', { gain: -15, seed: 12, rate: 1.3 });
  // cta
  cue(T.cta - 0.25, 'wipe', { gain: -10 });
  cue(T.cta + 0.2, 'pop', { gain: -10, seed: 13, rate: 0.9 });
  cue(T.cta + 0.3, 'pen', { gain: -15, seed: 14 });
  cue(T.cta + 0.7, 'pop', { gain: -12, seed: 15 }); cue(T.cta + 0.85, 'pop', { gain: -12, seed: 16, rate: 1.2 });
  cue(T.domain + 0.2, 'tick', { gain: -10, seed: 17 });
  cue(T.domain + 0.25, 'pen', { gain: -15, seed: 18 });
  cue(T.domain + 1.4, 'chime', { gain: -13 });
  return list;
}
