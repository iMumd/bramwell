// Bramwell Motion — scene kit. The building blocks hand-made reels kept re-writing:
// ink shapes, word-timed text, stamps, notes, a terminal, a facecam window, a hook
// poster, cost rows, a feature checklist, a caption strip, a comment CTA and a
// satirical portrait. Bind once per frame, then call:
//
//   import * as K from '/engine/lib/kit.js';
//   export function draw(ctx, t) { K.use(ctx, t); K.box(0, 0, 1080, 1920, C.paper, { stroke: false }); … }
//
// Every block is a pure function of t (and of the times you pass in): no state.
import { seg, clamp, lerp, ease, boil } from './core.js';
import { C, scrawl } from './ink.js';
import { font, FONT, captions } from './type.js';
import { drawCharacter } from './cast.js';
import * as S from './scribbles.js';

let c = null, T = 0;
/** Bind the kit to this frame's context and time. Call first thing in draw(). */
export function use(ctx, t) { c = ctx; T = t; }
export const now = () => T;

/* ───────── easing shorthands ───────── */
export const fadeIn = (t, at, d = 0.3) => ease.outCubic(seg(t, at, d));
export const pop = (t, at, d = 0.32) => ease.outBack(seg(t, at - 0.06, d));
export const outBounce = (p) => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375; return n * (p -= 2.625 / d) * p + 0.984375; };

/* ───────── ink shapes ───────── */
/** A boiling ink line through pts. id = a stable number per line (seeds the wobble). */
export const ln = (pts, id, o = {}) => scrawl(c, pts, { w: 5, color: C.ink, amp: 0.9, step: 10, seed: id * 31 + boil(T), ...o });
/** Flat filled rectangle with an ink outline (stroke: false to skip it). */
export function box(x, y, w, h, fill, o = {}) {
  c.save(); c.globalAlpha *= o.alpha ?? 1; c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, o.r ?? 0); c.fill();
  if (o.stroke !== false) { c.strokeStyle = o.color ?? C.ink; c.lineWidth = o.sw ?? 5; c.lineJoin = 'round'; c.stroke(); }
  c.restore();
}
/** Hand-drawn circle or ellipse (o.ry), filled. */
export function circ(cx, cy, r, fill, id, o = {}) {
  const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push([cx + r * Math.cos(a), cy + (o.ry ?? r) * Math.sin(a)]); }
  ln(pts, id, { fill, w: o.w ?? 5, color: o.color ?? C.ink });
}

/** A flat room: wall from y `wall` to `floor`, then the floor to the bottom (reusable set for story beats). */
export function room(wallC, floorC, o = {}) { const w = o.wall ?? 470, f = o.floor ?? 1500; box(-10, w, 1100, f - w, wallC, { sw: 5 }); box(-10, f, 1100, 1930 - f, floorC, { sw: 5 }); }

/* ───────── type ───────── */
/** One line of text. o: family (FONT.display|FONT.text), w (weight), style, color, align. */
export function txt(s, x, y, size, o = {}) {
  font(c, { family: o.family ?? FONT.display, size, weight: o.w ?? 400, style: o.style ?? 'normal' });
  c.fillStyle = o.color ?? C.ink; c.textAlign = o.align ?? 'center'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y);
}
/** Text width at a size (same options as txt). */
export function measure(s, size, o = {}) { c.save(); font(c, { family: o.family ?? FONT.display, size, weight: o.w ?? 400, style: o.style ?? 'normal' }); const w = c.measureText(s).width; c.restore(); return w; }
/**
 * A centred line whose words rise in on their own spoken times:
 *   words([['Hand-drawn', V.W(5)], ['is', V.W(9)], ['slow.', V.W(10), C.olive]], 540, 140, 64)
 */
export function words(list, cx, y, size, o = {}) {
  font(c, { family: o.family ?? FONT.display, size, weight: o.w ?? 400, style: o.style ?? 'normal' });
  const ws = list.map(([s]) => c.measureText(s + ' ').width), total = ws.reduce((a, b) => a + b, 0) - c.measureText(' ').width;
  let x = o.align === 'left' ? cx : cx - total / 2;
  list.forEach(([s, at, color], i) => {
    const k = ease.outCubic(seg(T, at - 0.06, 0.26));
    if (k > 0) { c.save(); c.globalAlpha *= k; txt(s, x, y + (1 - k) * 16, size, { ...o, align: 'left', color: color ?? o.color ?? C.ink }); c.restore(); }
    x += ws[i];
  });
}
/** Small spaced capitals (section labels: "WHAT IT DOES"). */
export function kicker(s, x, y, o = {}) {
  if ('letterSpacing' in c) c.letterSpacing = `${o.track ?? 6}px`;
  txt(s, x, y, o.size ?? 30, { family: FONT.text, w: 700, color: o.color ?? C.muted, align: o.align ?? 'center' });
  if ('letterSpacing' in c) c.letterSpacing = '0px';
}

/* ───────── the hook poster (frame 0 must read with the sound off) ───────── */
/**
 * Two-line hook that is fully legible on frame 0 (it settles from 1.08× instead of
 * fading in), with an olive italic second line, a scribble circle and an underline.
 *   hook(['Video editors,', "don't watch this."], { y: 430, size: 120, circleAt: V.W(2), underlineAt: V.W(4) })
 */
export function hook(lines, o = {}) {
  const { x = 540, y = 430, size = 120, gap = size * 1.08 } = o;
  const k = 1 + 0.08 * (1 - ease.outCubic(seg(T, o.at ?? 0, 0.3)));
  c.save(); c.translate(x, y); c.scale(k, k);
  lines.forEach((s, i) => txt(s, 0, (i - (lines.length - 1) / 2) * gap + size * 0.125, size, { color: i === lines.length - 1 ? (o.accent ?? C.olive) : C.ink, style: i === lines.length - 1 && o.italic !== false ? 'italic' : 'normal' }));
  c.restore();
  const half = lines.length * gap / 2;
  if (o.circleAt != null) S.circle(c, { cx: x, cy: y - 10, rx: o.rx ?? 470, ry: o.ry ?? half + 50, p: ease.outCubic(seg(T, o.circleAt, 0.45)), t: T, sw: 8, color: C.olive, seed: 4 });
  if (o.underlineAt != null) { const u = ease.outCubic(seg(T, o.underlineAt, 0.35)), w = o.underlineW ?? 700; if (u > 0) ln([[x - w / 2, y + half], [x - w / 2 + w * u, y + half - 8]], 2, { w: 10, color: C.olive }); }
}

/* ───────── props that carry jokes ───────── */
/** A rubber stamp that slams in (APPROVED, PENDING, FINAL_final). p = 0..1. */
export function stamp(word, x, y, p, o = {}) {
  if (p <= 0) return;
  const size = o.size ?? 64, k = 1 + 1.4 * (1 - ease.outCubic(p));
  c.save(); c.translate(x, y); c.rotate(o.rot ?? -0.18); c.scale(k, k); c.globalAlpha *= Math.min(1, p * 3);
  font(c, { family: FONT.text, size, weight: 800 }); const w = c.measureText(word).width + 50;
  c.strokeStyle = o.color ?? C.olive; c.lineWidth = 8; c.beginPath(); c.roundRect(-w / 2, -size * 0.85, w, size * 1.3, 12); c.stroke();
  txt(word, 0, size * 0.3, size, { family: FONT.text, w: 800, color: o.color ?? C.olive });
  c.restore();
}
/** A pinned sticky note with two lines ("DEADLINE:" / "YESTERDAY"). x, y = top-left. */
export function sticky(x, y, top, big, o = {}) {
  const w = o.w ?? 210, h = o.h ?? 160;
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate((o.rot ?? -0.06) + Math.sin(T * 1.3) * 0.01);
  box(-w / 2, -h / 2, w, h, o.paper ?? '#F3E6A8', { r: 4, sw: 4 });
  circ(0, -h / 2 + 10, 9, C.olive, 900, { w: 3 });
  txt(top, 0, -20, o.topSize ?? 26, { family: FONT.text, w: 700, color: C.muted });
  txt(big, 0, 28, o.bigSize ?? 34, { family: FONT.text, w: 800, color: C.olive });
  ln([[-w / 2 + 25, 44], [w / 2 - 25, 40]], 901, { w: 4, color: C.olive });
  c.restore();
}
/** A pill label ("Free · Open source"). Pops in with p. */
export function pill(cx, cy, s, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  const size = o.size ?? 46, w = measure(s, size, { family: FONT.text, w: 800 }) + size * 2.2, h = size * 2.1;
  c.save(); c.translate(cx, cy); c.rotate(o.rot ?? -0.03); c.scale(p, p);
  box(-w / 2, -h / 2, w, h, o.bg ?? C.olive, { r: h / 2, stroke: false });
  txt(s, 0, size * 0.38, size, { family: FONT.text, w: 800, color: o.fg ?? C.paper });
  c.restore();
}
/**
 * A dark terminal card with a typed command and a blinking caret.
 *   terminal(90, 580, 900, 140, '> one sentence to Claude', { at: V.W(39), dur: 1 })
 */
export function terminal(x, y, w, h, s, o = {}) {
  const k = seg(T, (o.at ?? 0) - 0.1, 0.25); if (k <= 0) return;
  c.save(); c.globalAlpha *= k;
  box(x, y, w, h, o.bg ?? '#0C0D09', { r: 24, sw: 2 });
  const n = Math.floor(seg(T, o.at ?? 0, o.dur ?? 1) * s.length), size = o.size ?? 44;
  c.font = `400 ${size}px "JetBrains Mono NL", "DejaVu Sans Mono", monospace`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = C.paper;
  const shown = s.slice(0, Math.max(o.keep ?? 2, n)), by = y + h / 2 + size * 0.36;
  c.fillText(shown, x + 40, by);
  if (Math.floor(T * 2.4) % 2 === 0 || n < s.length) c.fillRect(x + 44 + c.measureText(shown).width, by - size * 0.78, size * 0.5, size);
  c.restore();
}
/** Pairs with terminal(): one key cue every `every` characters. */
export const typingCues = (cue, at, s, dur = 1, every = 2, gain = -21) => { const n = Math.ceil(s.length / every); for (let i = 0; i < n; i++) cue(at + (i / n) * dur, 'key', { gain, rate: 0.95 + (i % 5) * 0.03 }); };

/* ───────── the argument: rows and checklists ───────── */
/**
 * Cost rows that tick in on their words (label left, value right, rule under each).
 *   rows([['Sketch every frame', '14 h', V.W(11)], …, ['Client changes', '+2 days', V.W(22), true]], { y: 250 })
 * A 4th item `true` marks the punchline row (olive value).
 */
export function rows(list, o = {}) {
  const { x0 = 110, x1 = 970, y = 250, gap = 92, size = 46 } = o;
  list.forEach(([label, val, at, hot], i) => {
    const k = seg(T, at - 0.06, 0.25); if (k <= 0) return;
    const yy = y + i * gap;
    c.save(); c.globalAlpha *= k; c.translate((1 - ease.outCubic(k)) * -40, 0);
    txt(label, x0, yy, size, { family: FONT.text, w: 500, color: C.ink, align: 'left' });
    txt(val, x1, yy, size, { family: FONT.text, w: 700, color: hot ? C.olive : C.ink, align: 'right' });
    c.strokeStyle = 'rgba(40,42,34,0.15)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, yy + 28); c.lineTo(x1, yy + 28); c.stroke();
    c.restore();
  });
}
/** Little round icons for checklists: quote, cast, wave, note, play, clock, spark. */
export function icon(kind, cx, cy, o = {}) {
  circ(cx, cy, 34, C.sage, 300 + Math.round(cx) % 7, { w: 0, color: C.muted });
  if (kind === 'quote') txt('“”', cx, cy + 30, 64, { color: C.ink });
  if (kind === 'cast' && o.who) drawCharacter(c, o.who, { x: cx, y: cy + 26, s: 0.24, t: T, pose: 'wave', shadow: false });
  if (kind === 'wave') for (let b = 0; b < 5; b++) { const hh = 8 + 26 * Math.abs(Math.sin(T * 6 + b * 1.3)); box(cx - 22 + b * 10, cy - hh / 2, 5, hh, C.ink, { stroke: false, r: 2 }); }
  if (kind === 'note') { ln([[cx - 8, cy + 14], [cx - 8, cy - 18], [cx + 14, cy - 22], [cx + 14, cy + 8]], 310, { w: 4 }); circ(cx - 14, cy + 15, 7, C.ink, 311, { w: 3 }); circ(cx + 8, cy + 9, 7, C.ink, 312, { w: 3 }); }
  if (kind === 'play') { c.fillStyle = C.ink; c.beginPath(); c.moveTo(cx - 10, cy - 16); c.lineTo(cx + 16, cy); c.lineTo(cx - 10, cy + 16); c.fill(); }
  if (kind === 'clock') { circ(cx, cy, 18, C.white, 313, { w: 3 }); ln([[cx, cy], [cx, cy - 11], [cx, cy], [cx + 9 * Math.cos(T * 4), cy + 9 * Math.sin(T * 4)]], 314, { w: 3 }); }
  if (kind === 'spark') S.sparkle(c, { cx, cy, r: 18, p: 1, t: T, color: C.olive });
}
/**
 * Feature checklist: icon + label pop in on their word, a tick draws 0.25 s later.
 *   checklist([['Hook + script', V.W(47), 'quote'], ['A new cast, every time', V.W(51), 'cast'], …], { y: 230, who: HOST })
 */
export function checklist(list, o = {}) {
  const { x = 110, y = 230, gap = 118, size = 50, tickX = 930 } = o;
  list.forEach(([label, at, kind], i) => {
    const k = pop(T, at, 0.35); if (k <= 0) return;
    const yy = y + i * gap;
    c.save(); c.translate(x, yy); c.scale(k, k); c.translate(-x, -yy);
    if (kind) icon(kind, x + 40, yy - 14, { who: o.who });
    txt(label, x + (kind ? 105 : 0), yy + 2, size, { family: FONT.text, w: 600, color: C.ink, align: 'left' });
    c.restore();
    S.check(c, { x: tickX, y: yy - 50, s: 50, p: seg(T, at + 0.25, 0.3), t: T, sw: 8, color: C.olive, seed: 20 + i });
  });
}
/** Cues for checklist(): a pop on each item and a tick-check on each tick. */
export const checklistCues = (cue, list) => list.forEach(([, at], i) => { cue(at - 0.06, 'pop', { gain: -15, rate: 1 + i * 0.06 }); cue(at + 0.25, 'tick-check', { gain: -17 }); });

/* ───────── talking head ───────── */
/**
 * A facecam window: rounded, clipped, a wall colour, an optional back wall (your
 * jokes go there), the host drawn big and cropped at the chest, punch-in zoom,
 * a blinking REC badge and the ink frame.
 *   facecam({ rect: [60, 860, 960, 760], who: HOST, z, pose, talk: V.talking(t), wall: (x, y, w, h) => { sticky(…); portrait(…); } })
 */
export function facecam(o) {
  const [x, y, w, h] = o.rect ?? [60, 860, 960, 760];
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, o.r ?? 40); c.clip();
  c.fillStyle = o.bg ?? '#EEEBE0'; c.fillRect(x, y, w, h);
  o.wall?.(x, y, w, h);
  const cx = x + w / 2, foot = y + h + (o.sink ?? 380), s = o.s ?? 4.6, pivotY = y + h - 0;
  const z = o.z ?? 1;
  c.save(); c.translate(cx, pivotY); c.scale(z, z); c.translate(-cx, -pivotY);
  if (o.who) drawCharacter(c, o.who, { x: cx, y: foot, s, t: T, talk: !!o.talk, pose: o.pose ?? 'down', from: o.from, poseK: o.poseK, face: o.face, look: o.look, shadow: false });
  o.front?.(x, y, w, h);
  c.restore();
  c.restore();
  c.strokeStyle = C.ink; c.lineWidth = 6; c.beginPath(); c.roundRect(x, y, w, h, o.r ?? 40); c.stroke();
  if (o.rec !== false) {
    c.save(); c.globalAlpha = 0.5 + 0.5 * (Math.floor(T * 1.6) % 2); c.fillStyle = '#D9544A'; c.beginPath(); c.arc(x + 50, y + 52, 11, 0, 7); c.fill(); c.restore();
    txt('REC  00:' + String(Math.floor(T)).padStart(2, '0'), x + 72, y + 63, 30, { family: FONT.text, w: 700, color: C.ink, align: 'left' });
  }
}
/**
 * Burned-in captions on a white strip (no underline, centred in the strip).
 * Put it at the foot of the facecam or at y ≈ 1430, always above Instagram's UI.
 */
export function captionStrip(wordsT, o = {}) {
  if (!wordsT?.length || T < wordsT[0].start - 0.05) return;
  const { x = 100, y = 1500, w = 880, h = 96, size = 50 } = o;
  box(x, y, w, h, o.bg ?? C.white, { r: 24, sw: 4 });
  captions(c, wordsT, T, { x: x + w / 2, y: y + h / 2 + size * 0.36, size, max: o.max ?? 4, left: x + 30, right: 1080 - x - w + 30, underline: false, W: 1080 });
}

/* ───────── the satirical portrait ───────── */
/**
 * A gilt-framed Renaissance-style portrait (flat colours, ink lines) who reacts:
 *   portrait(fx, fy, 180, 250, { eyes: 'side'|'roll'|'front', grin: bool, shades: 0..1, headphones: true })
 * Put her on the back wall of a talking head; she side-eyes the host, rolls her
 * eyes at the client, grins and drops "deal with it" shades at the reveal.
 */
export function portrait(fx, fy, fw, fh, o = {}) {
  const cx = fx + fw / 2;
  box(fx - 16, fy - 16, fw + 32, fh + 32, o.frame ?? '#C9A764', { r: 4, sw: 5 });
  c.save(); c.beginPath(); c.rect(fx, fy, fw, fh); c.clip();
  c.fillStyle = o.sky ?? '#A9B38C'; c.fillRect(fx, fy, fw, fh);
  c.fillStyle = '#8C9670'; c.fillRect(fx, fy + fh * 0.55, fw, fh * 0.45);
  ln([[fx, fy + fh * 0.34], [fx + fw * 0.3, fy + fh * 0.28], [fx + fw * 0.6, fy + fh * 0.36], [fx + fw, fy + fh * 0.3]], 910, { w: 3, color: C.moss });
  c.fillStyle = '#3E3224'; c.beginPath(); c.ellipse(cx, fy + fh * 0.46, fw * 0.3, fh * 0.34, 0, 0, 7); c.fill();             // hair, behind
  c.fillStyle = '#3A3B2B'; c.beginPath(); c.moveTo(cx - fw * 0.55, fy + fh); c.quadraticCurveTo(cx - fw * 0.36, fy + fh * 0.66, cx - fw * 0.1, fy + fh * 0.62);
  c.lineTo(cx + fw * 0.1, fy + fh * 0.62); c.quadraticCurveTo(cx + fw * 0.36, fy + fh * 0.66, cx + fw * 0.55, fy + fh); c.fill();     // dress
  c.fillStyle = '#EBCB9F'; c.strokeStyle = C.ink; c.lineWidth = 2.5;
  c.beginPath(); c.ellipse(cx, fy + fh * 0.37, fw * 0.17, fh * 0.17, 0, 0, 7); c.fill(); c.stroke();                         // face
  c.beginPath(); c.moveTo(cx - fw * 0.08, fy + fh * 0.62); c.lineTo(cx + fw * 0.08, fy + fh * 0.62); c.lineTo(cx + fw * 0.05, fy + fh * 0.53); c.lineTo(cx - fw * 0.05, fy + fh * 0.53); c.fill();
  [[-0.06, 0.92], [0.12, 0.9]].forEach(([dx, dy]) => { c.beginPath(); c.ellipse(cx + fw * dx, fy + fh * dy, fw * 0.12, fh * 0.045, -0.2, 0, 7); c.fill(); c.stroke(); });   // folded hands
  c.fillStyle = '#3E3224'; c.beginPath(); c.ellipse(cx, fy + fh * 0.24, fw * 0.18, fh * 0.07, 0, Math.PI, 0); c.fill();       // parting
  const ey = fy + fh * 0.36, eyes = o.eyes ?? 'side';
  const lx = eyes === 'side' ? -2.5 : 0, ly = eyes === 'roll' ? -3 : 0;
  [-1, 1].forEach(sd => { c.fillStyle = C.white; c.beginPath(); c.ellipse(cx + sd * fw * 0.065, ey, 7, 4.5, 0, 0, 7); c.fill(); c.fillStyle = C.ink; c.beginPath(); c.arc(cx + sd * fw * 0.065 + lx, ey + ly, 2.8, 0, 7); c.fill(); });
  c.strokeStyle = C.ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx - 12, fy + fh * 0.445);                               // smirk → grin
  c.quadraticCurveTo(cx + 2, fy + fh * (o.grin ? 0.475 : 0.455), cx + 13, fy + fh * (o.grin ? 0.44 : 0.437)); c.stroke();
  if (o.headphones !== false) {
    c.strokeStyle = C.ink; c.lineWidth = 5; c.beginPath(); c.arc(cx, fy + fh * 0.36, fw * 0.21, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    [-1, 1].forEach(sd => box(cx + sd * fw * 0.2 - 9, fy + fh * 0.33, 18, 30, C.olive, { r: 6, sw: 3 }));
  }
  const sh = o.shades ?? 0;
  if (sh > 0) { const yy = lerp(fy - 30, ey - 6, outBounce(clamp(sh)));
    c.fillStyle = C.ink; [-1, 1].forEach(sd => { c.beginPath(); c.roundRect(cx + sd * fw * 0.065 - 13, yy, 26, 13, 4); c.fill(); }); c.fillRect(cx - 6, yy + 2, 12, 3); }
  c.restore();
  c.strokeStyle = C.ink; c.lineWidth = 4; c.strokeRect(fx, fy, fw, fh);
}

/* ───────── the CTA ───────── */
/**
 * "Comment KEYWORD and I'll send you the link": a speech-bubble keyword that pops,
 * a lead line above, the promise below and an arrow down towards the comments.
 *   commentCTA('REEL', { at: V.W(75), linkAt: V.W(79) })
 */
export function commentCTA(keyword, o = {}) {
  const { y = 480, at = 0, linkAt = at + 0.6 } = o;
  if (o.title !== false) txt(o.title ?? 'Want it?', 540, y - 280, 84, { color: C.ink });
  txt(o.lead ?? 'Comment', 540, y - 130, 58, { style: 'italic', color: C.muted });
  const k = pop(T, at, 0.35);
  if (k > 0) {
    const size = o.size ?? 128, bw = Math.max(480, measure(keyword, size, { family: FONT.text, w: 800 }) + 160);
    c.save(); c.translate(540, y); c.scale(k, k);
    c.fillStyle = o.bg ?? C.olive; c.beginPath(); c.roundRect(-bw / 2, -95, bw, 190, 48); c.moveTo(-120, 93); c.lineTo(-150, 155); c.lineTo(-60, 93); c.fill();
    txt(keyword, 0, 44, size, { family: FONT.text, w: 800, color: o.fg ?? C.paper }); c.restore();
  }
  const k4 = fadeIn(T, linkAt - 0.1, 0.4);
  c.save(); c.globalAlpha *= k4; txt(o.promise ?? "and I'll send you the link", 540, y + 240, 48, { family: FONT.text, w: 500, color: C.ink }); c.restore();
  S.arrow(c, { from: [820, y + 260], to: [960, y + 380], bend: -0.3, p: ease.outCubic(seg(T, linkAt + 0.2, 0.5)), color: C.olive, sw: 8, seed: 6 });
}
export const commentCTACues = (cue, at, linkAt) => { cue(at, 'pop', { gain: -11, rate: 0.9 }); cue(linkAt + 0.2, 'pen', { gain: -15 }); };
