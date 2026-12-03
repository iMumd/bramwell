// {{TITLE}} — talking-head format (scene kit).
// A host speaks to camera from a facecam window at the bottom; the top half carries
// the argument. Hot-take hook → the problem (cost rows, "= 1 week") → the solution
// (name + one typed command) → features ticked on their words → free pill → comment CTA.
// Edit the CONTENT block, re-run narration, re-anchor with `words.mjs <proj> --offset 0.2`.
// Works before narration exists: every anchor has a fallback time.
import { seg, ease } from '/engine/lib/core.js';
import { C } from '/engine/lib/ink.js';
import { makeCharacter } from '/engine/lib/cast.js';
import { FONT } from '/engine/lib/type.js';
import { steps } from '/engine/lib/camera.js';
import { voiceTrack, loadWords, cueSheet } from '/engine/lib/timeline.js';
import * as K from '/engine/lib/kit.js';

export const meta = { W: 1080, H: 1920, fps: 30, duration: 34.6, title: '{{TITLE}}' };
export const sound = { voice: 'audio/vo.mp3', voiceAt: 0.2, music: 'procedural', musicGain: -18, duck: 8, musicFadeOut: 1.5 };

/* ─────────── CONTENT: change these, keep the shape ─────────── */
const HOOK = ['Video editors,', "don't watch this."];
const PROBLEM = { title: [['Hand-drawn', 'hand-drawn', 2.5], ['animation', 'animation', 3.0], ['is', "it's", 4.5], ['slow.', 'slow', 5.0, C.olive]] };
const ROWS = [            // label, value, the word it lands on, fallback, punchline?
  ['Sketch every frame', '14 h', 'sketch', 5.8], ['Animate it', '16 h', 'animate', 7.4], ['Record a voice', '3 h', 'record', 8.3],
  ['Find the sounds', '4 h', 'find the sounds', 9.4], ['Client changes', '+2 days', 'then the client', 11.0, true]];
const TOTAL = { big: '= 1 week', big_at: ["that's a week", 12.9], small: [['for', 'for', 13.9], ['20', 'twenty', 14.1], ['seconds.', 'seconds', 14.6, C.olive]] };
const PRODUCT = { name: 'Bramwell', at: ['bramwell does', 15.6], line: [['does', 'does', 16.2], ['it', 'it in', 16.3], ['in', 'in minutes', 16.4], ['minutes.', 'minutes', 16.6, C.olive]],
  command: '> one sentence to Claude', commandAt: ['type one sentence', 17.7] };
const FEATS = [           // label, word, fallback, icon (quote cast wave note play clock spark)
  ['Hook + script', 'hook and', 20.2, 'quote'], ['A new cast, every time', 'draws a new', 21.7, 'cast'], ['Voice-over', 'records', 24.1, 'wave'],
  ['Sound mixed for Reels', 'mixes', 25.4, 'note'], ['Rendered, ready to post', 'and renders', 27.3, 'play']];
const FREE = ['Free · Open source', ['free and', 29.5]];
const CTA = { keyword: 'REEL', at: ['comment', 31.5], linkAt: ['send you', 32.8] };
const HOST = makeCharacter(4471, { hair: 'messy', glasses: true, face: 'smile', accessories: ['headphones'], pose: 'down', tie: false });
const CAM = [60, 860, 960, 760];   // facecam window: x, y, w, h (bottom edge stays above Instagram's UI)

/* ─────────── timing ─────────── */
let V = voiceTrack([]), T = {};
export async function init() {
  V = voiceTrack(await loadWords(), sound.voiceAt);
  const a = ([p, f]) => V.at(p, f);
  T = { prob: a(['hand-drawn', 2.5]) - 0.12, sol: a(PRODUCT.at) - 0.12, feat: a(['it writes', 19.6]) - 0.12, cta: a(CTA.at) - 0.12,
    circle: a(["don't", 1.2]), under: a(['this', 1.84]), roll: a(['then the client', 11.0]), palm: a(["that's a week", 12.9]) };
}
const A = (p, f) => V.at(p, f);

/* ─────────── the top half: the argument ─────────── */
function top(t) {
  if (t < T.prob) return K.hook(HOOK, { y: 430, size: 120, circleAt: T.circle, underlineAt: T.under + 0.1 });
  if (t < T.sol) {
    K.words(PROBLEM.title.map(([s, p, f, col]) => [s, A(p, f), col]), 540, 140, 64);
    K.rows(ROWS.map(([l, v, p, f, hot]) => [l, v, A(p, f), hot]), { y: 250 });
    const tk = K.pop(t, A(...TOTAL.big_at), 0.35);
    if (tk > 0) { const c = K; ctxScale(540, 730, tk, () => c.txt(TOTAL.big, 0, 0, 92)); K.words(TOTAL.small.map(([s, p, f, col]) => [s, A(p, f), col]), 540, 800, 44, { style: 'italic' }); }
    return;
  }
  if (t < T.feat) {
    const k = ease.outBack(seg(t, T.sol + 0.05, 0.45));
    ctxScale(540, 300, k, () => K.txt(PRODUCT.name, 0, 30, 150, { color: C.olive }));
    K.words(PRODUCT.line.map(([s, p, f, col]) => [s, A(p, f), col]), 540, 470, 84, { style: 'italic' });
    K.terminal(90, 580, 900, 140, PRODUCT.command, { at: A(...PRODUCT.commandAt), dur: 1 });
    return;
  }
  if (t < T.cta) {
    K.kicker('WHAT IT DOES', 540, 120);
    K.checklist(FEATS.map(([l, p, f, ic]) => [l, A(p, f), ic]), { y: 230, who: HOST });
    K.pill(540, 790, FREE[0], { p: K.pop(t, A(...FREE[1]), 0.4) });
    return;
  }
  K.commentCTA(CTA.keyword, { at: A(...CTA.at), linkAt: A(...CTA.linkAt) });
}
let ctx_ = null;
function ctxScale(x, y, k, fn) { if (k <= 0) return; ctx_.save(); ctx_.translate(x, y); ctx_.scale(k, k); fn(); ctx_.restore(); }

/* ─────────── the host ─────────── */
function host(t) {
  const z = steps(t, [[0, 1.08], [T.prob, 1], [A('slow', 5.0), 1.05], [T.sol, 1.1], [T.feat, 1], [T.cta, 1.06]]);
  const pose = t < T.prob ? (t > T.circle ? 'crossed' : 'down')
    : t < T.sol ? (t > T.palm - 0.1 ? 'facepalm' : t > T.roll - 0.1 ? 'shrug' : t > A("it's", 4.5) ? 'think' : 'down')
    : t < T.feat ? (t > A(...PRODUCT.commandAt) ? 'wave' : 'cheer')
    : t < T.cta ? (t > A(...FREE[1]) - 0.1 ? 'cheer' : 'down') : 'wave';
  K.facecam({ rect: CAM, who: HOST, z, pose, talk: V.talking(t), wall: (x, y) => {
    K.sticky(x + 40, y + 90, 'DEADLINE:', 'YESTERDAY');
    K.portrait(x + 742, y + 74, 180, 250, { eyes: t > T.roll && t < T.palm + 0.3 ? 'roll' : 'side', grin: t > T.sol + 0.4, shades: seg(t, T.sol + 0.1, 0.5) });
  } });
}

export function draw(ctx, t) {
  ctx_ = ctx; K.use(ctx, t);
  K.box(0, 0, 1080, 1920, C.paper, { stroke: false });
  top(t);
  host(t);
  // burned-in captions on a white strip at the foot of the facecam, from the first beat on
  K.captionStrip(V.VO.filter(w => w.start >= T.prob - 0.05), { x: CAM[0] + 40, y: CAM[1] + CAM[3] - 120, w: CAM[2] - 80 });
}

export function cues() {
  const { cue, list } = cueSheet();
  cue(0.02, 'thud', { gain: -8 }); cue(T.under, 'scratch', { gain: -17 });
  [T.prob, T.sol, T.feat, T.cta].forEach(x => cue(x, 'whoosh', { gain: -14, rate: 1.3 }));
  ROWS.forEach(([, , p, f, hot], i) => cue(A(p, f), hot ? 'boing' : 'tick', { gain: hot ? -15 : -17, rate: hot ? 0.7 : 1 + i * 0.06 }));
  cue(A(...TOTAL.big_at), 'thud', { gain: -10, rate: 0.8 });
  cue(T.sol + 0.05, 'pop', { gain: -12 }); cue(A('minutes', 16.6), 'chime', { gain: -14 });
  K.typingCues(cue, A(...PRODUCT.commandAt), PRODUCT.command, 1);
  K.checklistCues(cue, FEATS.map(([l, p, f]) => [l, A(p, f)]));
  cue(A(...FREE[1]), 'pop', { gain: -12, rate: 0.9 }); cue(A(...FREE[1]) + 0.05, 'chime', { gain: -16 });
  K.commentCTACues(cue, A(...CTA.at), A(...CTA.linkAt));
  return list;
}
