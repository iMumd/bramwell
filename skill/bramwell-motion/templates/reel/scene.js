// {{TITLE}} — Bramwell reel template (five beats).
// Works before narration exists (fallback times), then locks to
// audio/vo.words.json once `eleven.mjs tts` has run.
import { seg, clamp } from '/engine/lib/core.js';
import { C, paper } from '/engine/lib/ink.js';
import { makeCharacter, makeCast, drawCharacter } from '/engine/lib/cast.js';
import * as S from '/engine/lib/scribbles.js';
import { layout, words, find, captions, font, FONT } from '/engine/lib/type.js';
import { logo, chrome, button } from '/engine/lib/brand.js';
import { at, loadWords, cueSheet } from '/engine/lib/timeline.js';

export const meta = { W: 1080, H: 1920, fps: 30, duration: 20, title: '{{TITLE}}' };
export const sound = { voice: 'audio/vo.mp3', voiceAt: 0.15, music: 'procedural', musicGain: -21, duck: 8 };

let VO = [], T = {};
export async function init() {
  VO = await loadWords();
  const a = (p, f) => (at(VO, p, f) ?? f) + sound.voiceAt;
  // Anchor each beat to its first spoken words. Fallbacks = storyboard timing.
  T = { hook: 0, payoff: a('brave', 2.2), turn: a('every reel', 3.4), how: a('describe the idea', 9.0), cta: a('get it at', 13.5) };
}

const hero = makeCharacter(31, { hair: 'messy', glasses: true, face: 'sarcastic', pose: 'down' });
const cast = makeCast(2026, 3, [{ pose: 'wave' }, { pose: 'cheer' }, { pose: 'shrug' }]);

export function draw(ctx, t, env) {
  const { W, H } = env, dark = t >= T.cta;
  paper(ctx, W, H, dark ? C.olive : C.paper);

  if (t < T.turn) {                                   // 1 · HOOK — frame 0 must read as a poster
    const L = layout(ctx, ['Still drawing', 'in a spreadsheet?'], { x: 72, y: 290, size: 124 });
    words(ctx, L, t, { start: -0.75, mode: 'rise' });
    const w = find(L, 'spreadsheet?');
    S.underline(ctx, { x: w.x, y: w.y + w.h + 6, len: w.w - 20, p: seg(t, 0.7, 0.4), t });
    drawCharacter(ctx, hero, { x: 540, y: 1310, s: 2.4, t, reveal: seg(t, -0.35, 1.0), face: t > T.payoff ? 'sarcastic' : 'smile' });
  } else if (t < T.how) {                             // 2 · TURN
    const L = layout(ctx, ['Every reel gets', 'a new cast.'], { x: 540, y: 400, size: 96, align: 'center' });
    words(ctx, L, t, { start: T.turn, mode: 'rise' });
    cast.forEach((c, i) => drawCharacter(ctx, c, { x: 235 + i * 305, y: 1310, s: 1.85, t, pop: seg(t, T.turn + 0.4 + i * 0.2, 0.45) }));
  } else if (t < T.cta) {                             // 3–4 · MECHANISM + PROOF
    const L = layout(ctx, ['Describe it.', 'We draw the rest.'], { x: 72, y: 400, size: 110 });
    words(ctx, L, t, { start: T.how, mode: 'ink', stagger: 0.12 });
    const w = find(L, 'rest.');
    S.circle(ctx, { cx: w.x + w.w / 2, cy: w.y + w.h * 0.58, rx: w.w * 0.75, ry: w.h * 0.62, p: seg(t, T.how + 1.6, 0.6), t });
    drawCharacter(ctx, hero, { x: 760, y: 1310, s: 2.1, t, pose: 'pen', pop: seg(t, T.how + 0.3, 0.4) });
  }
  if (dark) {                                         // 5 · CTA
    const x = (1080 - 110 * (244.3 / 64)) / 2;
    logo(ctx, { x, y: 420, h: 110, dark: true, tile: seg(t, T.cta + 0.1, 0.45), draw: seg(t, T.cta + 0.2, 0.8), word: seg(t, T.cta + 0.5, 0.5) });
    ctx.save(); font(ctx, { family: FONT.text, size: 34, weight: 600 }); const bw = ctx.measureText('Get the skill').width + 34 * 2.9; ctx.restore();
    button(ctx, { x: (1080 - bw) / 2, y: 700, text: 'Get the skill', kind: 'paper', arrow: true, p: seg(t, T.cta + 0.8, 0.4) });
    ctx.save(); font(ctx, { family: FONT.text, size: 44, weight: 600 }); ctx.textAlign = 'center'; ctx.fillStyle = C.paper; ctx.globalAlpha = clamp(seg(t, T.cta + 1.1, 0.4) * 2);
    ctx.fillText('bramwell.me', 540, 920); ctx.restore();
    S.underline(ctx, { x: 420, y: 942, len: 240, p: seg(t, T.cta + 1.3, 0.45), t, color: C.moss, sw: 6 });
  }
  if (t > T.turn - 0.3 && !dark) chrome(ctx, { W, H, kicker: 'Random by design', p: seg(t, T.turn, 0.4) });
  S.inkWipe(ctx, { W, H, p: seg(t, T.turn - 0.3, 0.6), color: C.olive, seed: 3 });
  S.inkWipe(ctx, { W, H, p: seg(t, T.cta - 0.3, 0.6), color: C.olive, seed: 8 });
  const spoken = VO.map(w => ({ ...w, start: w.start + sound.voiceAt, end: w.end + sound.voiceAt })).filter(w => w.start >= T.payoff - 0.1 && w.start < T.cta);
  captions(ctx, spoken, t, { y: 1430, size: 46 });
}

export function cues() {
  const { cue, list } = cueSheet();
  cue(0.0, 'draw-on', { gain: -13 });
  cue(T.payoff, 'tick', { gain: -12 });
  cue(T.turn - 0.3, 'wipe', { gain: -11 });
  for (let i = 0; i < 3; i++) cue(T.turn + 0.4 + i * 0.2, 'pop', { gain: -11, seed: i, rate: 1 + i * 0.1, pan: [-0.4, 0, 0.4][i] });
  cue(T.how, 'paper', { gain: -14 });
  cue(T.how + 1.6, 'circle', { gain: -10 });
  cue(T.cta - 0.3, 'wipe', { gain: -10 });
  cue(T.cta + 0.1, 'pop', { gain: -10, seed: 9 });
  cue(T.cta + 0.8, 'pop', { gain: -12, seed: 10, rate: 1.2 });
  cue(T.cta + 1.4, 'chime', { gain: -14 });
  return list;
}
