// Launch reel — "This reel cost nothing. Not even an animator."
// Directed by plan/direction.json (cuts, transitions, cues), set in the office.
// One overrule: beat 2 circles "free" (the message), not "animation".
import { seg, clamp, ease } from '/engine/lib/core.js';
import { C, paper } from '/engine/lib/ink.js';
import { makeCharacter, makeCast, drawCharacter } from '/engine/lib/cast.js';
import { set, prop } from '/engine/lib/env.js';
import * as S from '/engine/lib/scribbles.js';
import { layout, words, find, captions, font, FONT, label } from '/engine/lib/type.js';
import { logo, button, card } from '/engine/lib/brand.js';
import { at, loadWords, cueSheet } from '/engine/lib/timeline.js';
import { playPlan } from '/engine/lib/transitions.js';

export const meta = { W: 1080, H: 1920, fps: 30, duration: 23, title: 'Free launch' };
export const sound = { voice: 'audio/vo.mp3', voiceAt: 0.15, music: 'audio/music.mp3', musicGain: -16, duck: 9, musicFadeOut: 2 };

let VO = [], PLAN, T = {};
export async function init() {
  VO = await loadWords();
  PLAN = await fetch('/p/plan/direction.json').then(r => r.json());
  const a = (p, f) => (at(VO, p, f) ?? f) + sound.voiceAt;
  const cut = (i) => PLAN.beats[i].transitionIn.at;
  T = {
    not: a('not even', 2.0), animator: a('animator', 2.6),
    b2: cut(1), bramwell: a("it's bramwell", 3.7), free: a('a free', 4.6) + 0.1,
    b3: cut(2), type: a('you type', 7.4), hook: a('writes the hook', 9.3) + 0.35, cast: a('draws the cast', 10.4) + 0.35,
    voice: a('picks a voice', 11.4) + 0.35, sound: a('adds the sound', 12.6) + 0.35,
    b4: cut(3), nobody: a('nobody repeats', 15.2),
    cta: cut(4), open: a('open source', 17.6), domain: a('bramwell dot', 19.2),
  };
}

const G = 1440, SC = 1.6;                                   // ground line and set scale
const hero = makeCharacter(31, { hair: 'messy', glasses: true, face: 'sarcastic', pose: 'point', tie: true });
const crowdA = makeCast(4101, 3, [{ pose: 'wave', face: 'smile' }, { pose: 'cheer', face: 'open', accessories: ['headphones'] }, { pose: 'shrug', face: 'sarcastic' }]);
const crowdB = makeCast(5207, 3, [{ pose: 'think', face: 'deadpan', accessories: ['beret'] }, { pose: 'point', face: 'smile' }, { pose: 'wave', face: 'open', accessories: ['scarf'] }]);

/* ── 1 · HOOK: frame 0 is a poster ── */
function hook(ctx, t) {
  set(ctx, 'office', { W: 1080, H: 1920, ground: G, s: SC, p: clamp(0.55 + t / 1.6), t });
  const L = layout(ctx, ['This reel', 'cost nothing.'], { x: 72, y: 240, size: 128 });
  words(ctx, L, t, { start: -0.8, mode: 'rise', stagger: 0.08 });
  const n = find(L, 'nothing.');
  S.underline(ctx, { x: n.x, y: n.y + n.h + 4, len: n.w - 18, p: seg(t, 0.95, 0.45), t, color: C.olive, sw: 8 });
  // "Not even an animator." — the word gets scratched out as it's said
  const L2 = layout(ctx, ['Not even an animator.'], { x: 74, y: 540, size: 60, family: FONT.text, weight: 500 });
  words(ctx, L2, t, { start: T.not - 0.05, mode: 'pop', stagger: 0.06, family: FONT.text, weight: 500, color: C.muted });
  const an = find(L2, 'animator.');
  S.scratch(ctx, { x: an.x - 6, y: an.y + an.h * 0.55, len: an.w + 10, h: 40, p: seg(t, T.animator + 0.05, 0.4), t, color: C.ink, sw: 6 });
  drawCharacter(ctx, hero, { x: 330, y: G, s: 2.3, t, reveal: seg(t, -1.2, 1.0), face: t > T.animator + 0.4 ? 'smile' : 'sarcastic', look: 1 });
}

/* ── 2 · WHO: Bramwell, a free skill for Claude ── */
function who(ctx, t) {
  set(ctx, 'office', { W: 1080, H: 1920, ground: G, s: SC, p: 1, t });
  const h = 92, x = (1080 - h * (244.3 / 64)) / 2;
  logo(ctx, { x, y: 300, h, tile: seg(t, T.bramwell - 0.1, 0.4), draw: seg(t, T.bramwell, 0.8), word: seg(t, T.bramwell + 0.3, 0.5) });
  const L = layout(ctx, ['A free animation', 'skill for Claude.'], { x: 540, y: 440, size: 86, align: 'center' });
  words(ctx, L, t, { start: T.free - 0.25, mode: 'rise', stagger: 0.07 });
  const f = find(L, 'free');
  S.circle(ctx, { cx: f.x + f.w / 2, cy: f.y + f.h * 0.58, rx: f.w * 0.62, ry: f.h * 0.58, p: seg(t, T.free + 0.15, 0.55), t, color: C.olive, sw: 6 });
  drawCharacter(ctx, hero, { x: 330, y: G, s: 2.3, t, pose: 'cheer', from: 'point', poseK: seg(t, T.b2 + 0.2, 0.3), face: 'open', talk: false });
  S.burst(ctx, { cx: 330, cy: G - 560, r: 70, p: seg(t, T.b2 + 0.3, 0.4), t, color: C.olive });
}

/* ── 3 · HOW: one sentence → four ticks ── */
const ROWS = [['Writes the hook', 'hook'], ['Draws the cast', 'cast'], ['Picks a voice', 'voice'], ['Adds the sound', 'sound']];
function how(ctx, t) {
  set(ctx, 'office', { W: 1080, H: 1920, ground: G, s: SC, p: 1, t, alpha: 0.45 });
  // the prompt card, typed
  const cx = 72, cy = 250, cw = 858, ch = 150;
  card(ctx, { x: cx, y: cy, w: cw, h: ch, r: 28, bg: C.ink, border: null, p: seg(t, T.b3 + 0.1, 0.4) });
  const msg = 'Make a reel about my café', k = Math.floor(clamp((t - T.type - 0.1) / 1.3) * msg.length);
  if (t > T.b3 + 0.3) {
    ctx.save(); ctx.font = `500 44px "DejaVu Sans Mono", monospace`; ctx.textBaseline = 'middle';
    ctx.fillStyle = C.moss; ctx.fillText('>', cx + 40, cy + ch / 2); ctx.fillStyle = C.paper; ctx.fillText(msg.slice(0, k), cx + 90, cy + ch / 2);
    if (k < msg.length || Math.floor(t * 2.4) % 2) { const w = ctx.measureText(msg.slice(0, k)).width; ctx.fillStyle = C.moss; ctx.fillRect(cx + 96 + w, cy + ch / 2 - 24, 20, 48); }
    ctx.restore();
  }
  ROWS.forEach(([text, key], i) => {
    const y = 460 + i * 104, t0 = T[key] - 0.35;
    card(ctx, { x: 72, y, w: 600, h: 84, r: 22, bg: C.white, border: C.line, p: seg(t, t0, 0.35) });
    if (t > t0) label(ctx, text, 172, y + 43, { size: 38, weight: 500, color: C.ink, alpha: seg(t, t0, 0.3) });
    S.check(ctx, { x: 104, y: y + 50, s: 44, p: seg(t, t0 + 0.12, 0.3), t, sw: 6, color: C.olive });
  });
  drawCharacter(ctx, hero, { x: 330, y: G, s: 2.1, t, pose: 'pen', from: 'cheer', poseK: seg(t, T.b3 + 0.3, 0.3), face: 'smile' });
}

/* ── 4 · CAST: every reel gets a new one ── */
function cast(ctx, t) {
  set(ctx, 'office', { W: 1080, H: 1920, ground: G, s: SC, p: 1, t, alpha: 0.7 });
  const L = layout(ctx, ['Every reel gets', 'a new cast.'], { x: 540, y: 270, size: 104, align: 'center' });
  words(ctx, L, t, { start: T.b4 + 0.1, mode: 'rise', stagger: 0.07 });
  const n = find(L, 'new');
  S.sparkle(ctx, { cx: n.x + n.w + 20, cy: n.y + 10, s: 34, p: seg(t, T.b4 + 0.6, 0.4), t, color: C.olive });
  const swap = T.nobody + 0.1, crowd = t < swap ? crowdA : crowdB;
  crowd.forEach((c, i) => {
    const t0 = t < swap ? T.b4 + 0.35 + i * 0.18 : swap + i * 0.12;
    const out = t < swap ? 1 - seg(t, swap - 0.12, 0.1) : 1;
    if (out <= 0) return;
    drawCharacter(ctx, c, { x: 235 + i * 305, y: G, s: 1.95, t, pop: Math.min(seg(t, t0, 0.42), out) });
  });
  if (t > swap) S.burst(ctx, { cx: 540, cy: G - 520, r: 90, p: seg(t, swap, 0.4), t, color: C.olive });
}

/* ── 5 · CTA: free and open source ── */
function cta(ctx, t) {
  paper(ctx, 1080, 1920, C.olive, 0.02);
  const h = 96, x = (1080 - h * (244.3 / 64)) / 2;
  logo(ctx, { x, y: 380, h, dark: true, tile: seg(t, T.cta + 0.1, 0.45), draw: seg(t, T.cta + 0.2, 0.8), word: seg(t, T.cta + 0.5, 0.5) });
  const L = layout(ctx, ['Free and', 'open source.'], { x: 540, y: 600, size: 128, align: 'center' });
  words(ctx, L, t, { start: T.cta + 0.25, mode: 'rise', stagger: 0.08, color: C.paper });
  const f = find(L, 'Free');
  S.underline(ctx, { x: f.x, y: f.y + f.h + 2, len: f.w, p: seg(t, T.cta + 0.6, 0.4), t, color: C.moss, sw: 8 });
  ctx.save(); font(ctx, { family: FONT.text, size: 40, weight: 600 }); const bw = ctx.measureText('Get it free').width + 40 * 2.9; ctx.restore();
  button(ctx, { x: (1080 - bw) / 2, y: 940, text: 'Get it free', size: 40, kind: 'paper', arrow: true, p: seg(t, T.open + 0.3, 0.4) });
  label(ctx, 'bramwell.me', 540, 1130, { size: 58, weight: 600, color: C.paper, align: 'center', alpha: seg(t, T.domain - 0.2, 0.3) });
  S.underline(ctx, { x: 382, y: 1170, len: 316, p: seg(t, T.domain, 0.5), t, color: C.moss, sw: 7 });
  const a = makeCharacter(55, { pose: 'wave', face: 'smile', hair: 'messy', glasses: true }), b = makeCharacter(66, { pose: 'cheer', face: 'open', hair: 'bun', accessories: ['scarf'] });
  card(ctx, { x: 190, y: 1250, w: 700, h: 280, r: 36, bg: C.paper, border: null, p: seg(t, T.domain + 0.15, 0.4) });
  ctx.save();
  drawCharacter(ctx, a, { x: 400, y: 1500, s: 1.0, t, pop: seg(t, T.domain + 0.3, 0.4) });
  drawCharacter(ctx, b, { x: 680, y: 1500, s: 1.0, t, pop: seg(t, T.domain + 0.45, 0.4) });
  ctx.restore();
}

export function draw(ctx, t, env) {
  const { W, H } = env;
  paper(ctx, W, H, C.paper);
  if (t < T.b2) hook(ctx, t);
  else if (t < T.b3) who(ctx, t);
  else if (t < T.b4) how(ctx, t);
  else if (t < T.cta) cast(ctx, t);
  else cta(ctx, t);
  // voice-synced captions in the middle beats (the hook and CTA carry their own text)
  if (t >= T.b2 + 0.2 && t < T.cta - 0.2) {
    const spoken = VO.map(w => ({ ...w, start: w.start + sound.voiceAt, end: w.end + sound.voiceAt })).filter(w => w.start >= T.b2 && w.start < T.cta);
    captions(ctx, spoken, t, { y: 1530, size: 48 });
  }
  playPlan(ctx, t, PLAN, env);
}

export function cues() {
  const { cue, list } = cueSheet();
  PLAN.cues.filter(c => !['pen', 'tick', 'circle', 'pop', 'chime'].includes(c.sfx) || c.t < 0.2).forEach(c => cue(c.t, c.sfx === 'wipe' ? 'wipe' : c.sfx, { gain: c.gain }));
  cue(0.02, 'draw-on', { gain: -14 });
  cue(T.not - 0.05, 'pop', { gain: -14 });
  cue(T.animator + 0.05, 'scratch', { gain: -10 });
  cue(T.bramwell, 'draw-on', { gain: -14 });
  cue(T.free + 0.15, 'circle', { gain: -11 });
  cue(T.b2 + 0.3, 'pop', { gain: -12, rate: 1.1 });
  for (let i = 0; i < 25; i += 2) cue(T.type + 0.1 + (i / 25) * 1.3, 'key', { gain: -22, rate: 0.95 + (i % 5) * 0.03 });
  ['hook', 'cast', 'voice', 'sound'].forEach((k, i) => { cue(T[k] - 0.35, 'pop', { gain: -15, rate: 1 + i * 0.05 }); cue(T[k] - 0.2, 'tick-check', { gain: -12, rate: 1 + i * 0.06 }); });
  [0, 1, 2].forEach(i => cue(T.b4 + 0.35 + i * 0.18, 'pop', { gain: -12, rate: 1 + i * 0.1, pan: (i - 1) * 0.4 }));
  cue(T.nobody + 0.1, 'whoosh', { gain: -14 });
  [0, 1, 2].forEach(i => cue(T.nobody + 0.1 + i * 0.12, 'pop', { gain: -12, rate: 1.15 + i * 0.1, pan: (i - 1) * 0.4 }));
  cue(T.cta + 0.2, 'draw-on', { gain: -14 });
  cue(T.open + 0.3, 'pop', { gain: -12 });
  cue(T.domain, 'pen', { gain: -15 });
  cue(T.domain + 0.3, 'pop', { gain: -14, rate: 1.1 }); cue(T.domain + 0.45, 'pop', { gain: -14, rate: 1.2 });
  return list;
}
