// Bramwell Motion — type. Newsreader for statements, Inter for everything else.
// layout() returns word boxes so scenes can circle/underline the exact word.
import { clamp, seg, ease, rng, hash, jit } from './core.js';
import { C } from './ink.js';

export const FONT = { display: 'Newsreader', text: 'Inter' };

export function font(ctx, { family = FONT.display, size = 96, weight = 400, style = 'normal', tracking } = {}) {
  ctx.font = `${style} ${weight} ${size}px "${family}"`;
  const tr = tracking ?? (family === FONT.display ? -0.025 : family === FONT.text && weight >= 600 ? -0.01 : 0);
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(tr * size).toFixed(2)}px`;
}

/**
 * Lay out lines of text. `lines` is an array of strings (explicit breaks
 * keep editorial control). Returns { words:[{text,x,y,w,h,line,i}], width, height }.
 * x,y = top-left of the block; align 'left'|'center'.
 */
export function layout(ctx, lines, o = {}) {
  const { x = 0, y = 0, size = 96, lh = 1.05, align = 'left', family = FONT.display, weight = 400 } = o;
  font(ctx, { family, size, weight, tracking: o.tracking });
  const space = ctx.measureText(' ').width, words = [];
  let maxW = 0, i = 0;
  lines.forEach((ln, li) => {
    const parts = ln.split(' ').filter(Boolean), widths = parts.map(w => ctx.measureText(w).width);
    const lw = widths.reduce((a, b) => a + b, 0) + space * (parts.length - 1);
    maxW = Math.max(maxW, lw);
    let cx = align === 'center' ? x - lw / 2 : align === 'right' ? x - lw : x;
    parts.forEach((w, k) => {
      words.push({ text: w, x: cx, y: y + li * size * lh, w: widths[k], h: size, line: li, i: i++, size });
      cx += widths[k] + space;
    });
  });
  return { words, width: maxW, height: lines.length * size * lh, size };
}

/**
 * Draw laid-out words with a reveal.
 * mode: 'rise'  — words rise 0.35em and fade in, staggered (default)
 *       'ink'   — each word is uncovered left→right behind a wobbly nib edge
 *       'pop'   — words scale in with a small overshoot
 *       'type'  — characters appear one by one with a pen caret
 *       'none'  — static
 * start: seconds; stagger: seconds between words; dur: per-word duration.
 * Optional per-word style: o.style(word) → {color, family, weight, styleName}.
 */
export function words(ctx, L, t, o = {}) {
  const { start = 0, stagger = 0.07, dur = 0.45, mode = 'rise', color = C.ink, family = FONT.display, weight = 400, out } = o;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  for (const w of L.words) {
    const st = o.style ? o.style(w) || {} : {};
    font(ctx, { family: st.family || family, size: w.size, weight: st.weight || weight, style: st.styleName || 'normal', tracking: o.tracking });
    ctx.fillStyle = st.color || color;
    const p = seg(t, start + w.i * stagger, dur);
    let a = 1;
    if (out) a = 1 - ease.inCubic(seg(t, out.at + (out.stagger ?? 0.03) * w.i, out.dur ?? 0.3));
    if (p <= 0 || a <= 0) continue;
    const base = w.y + w.size * 0.8;
    ctx.save(); ctx.globalAlpha *= a;
    if (mode === 'rise') {
      const e = ease.outExpo(p);
      ctx.globalAlpha *= clamp(p * 2.2);
      ctx.fillText(w.text, w.x, base + (1 - e) * w.size * 0.35);
    } else if (mode === 'pop') {
      const e = ease.outBack(p, 2.2), cx = w.x + w.w / 2, cy = base - w.size * 0.35;
      ctx.translate(cx, cy); ctx.scale(e, e); ctx.translate(-cx, -cy);
      ctx.fillText(w.text, w.x, base);
    } else if (mode === 'ink') {
      const e = ease.inOutCubic(p), r = rng(hash(w.text + w.i));
      ctx.beginPath();
      const edge = w.x - 10 + (w.w + 30) * e;
      ctx.moveTo(w.x - 20, w.y - 20);
      for (let k = 0; k <= 8; k++) ctx.lineTo(edge + jit(r, 5), w.y - 20 + (k / 8) * (w.size * 1.4));
      ctx.lineTo(w.x - 20, w.y + w.size * 1.3);
      ctx.closePath(); ctx.clip();
      ctx.fillText(w.text, w.x, base);
    } else if (mode === 'type') {
      const n = Math.ceil(w.text.length * p);
      ctx.fillText(w.text.slice(0, n), w.x, base);
    } else ctx.fillText(w.text, w.x, base);
    ctx.restore();
  }
  ctx.restore();
}

/** Find a word box (first match, case-insensitive, punctuation-tolerant). */
export function find(L, text) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return L.words.find(w => norm(w.text) === norm(text));
}
/** Union bbox of words from index a to b inclusive. */
export function span(L, a, b) {
  const ws = L.words.slice(a, b + 1);
  const x0 = Math.min(...ws.map(w => w.x)), x1 = Math.max(...ws.map(w => w.x + w.w));
  const y0 = Math.min(...ws.map(w => w.y)), y1 = Math.max(...ws.map(w => w.y + w.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 + ws[0].size * 0.08 };
}

/** Small Inter label (kicker / HUD). */
export function label(ctx, text, x, y, o = {}) {
  ctx.save();
  font(ctx, { family: FONT.text, size: o.size ?? 30, weight: o.weight ?? 500, tracking: o.tracking ?? 0 });
  ctx.fillStyle = o.color ?? C.muted; ctx.textAlign = o.align ?? 'left'; ctx.textBaseline = 'middle';
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Voice-synced captions. `wordsT` = [{w, start, end}] (seconds) from the
 * narration alignment. Shows phrases of up to `max` words; the spoken word
 * is ink, the rest muted, with an olive nib underline that slides along
 * (`underline: false` drops it; `weight`, `color`, `dim`, `left`, `right` tune it).
 */
export function captions(ctx, wordsT, t, o = {}) {
  const { x = 540, y = 1500, size = 54, max = 4, gap = 0.35, W = 1080 } = o;
  if (!wordsT?.length) return;
  // group into phrases: break on punctuation, pauses or max words
  const phrases = []; let cur = [];
  wordsT.forEach((w, i) => {
    cur.push(w);
    const next = wordsT[i + 1];
    if (cur.length >= max || /[.,?!:;—]$/.test(w.w) || (next && next.start - w.end > gap) || !next) { phrases.push(cur); cur = []; }
  });
  const vis = o.hideFrom != null && t >= o.hideFrom ? null : 1;
  if (!vis) return;
  const ph = phrases.find(p => t >= p[0].start - 0.08 && t < (p[p.length - 1].end + 0.25));
  if (!ph) return;
  ctx.save();
  ctx.textAlign = 'left';
  font(ctx, { family: FONT.text, size, weight: o.weight ?? 600, tracking: -0.01 });
  const space = ctx.measureText(' ').width, ws = ph.map(w => ctx.measureText(w.w).width);
  const tw = ws.reduce((a, b) => a + b, 0) + space * (ph.length - 1);
  let cx = Math.max(o.left ?? 72, Math.min(x - tw / 2, W - (o.right ?? 150) - tw));
  const pin = ease.outExpo(seg(t, ph[0].start - 0.08, 0.25));
  ctx.globalAlpha *= pin;
  ctx.textBaseline = 'alphabetic';
  ph.forEach((w, i) => {
    const spoken = t >= w.start - 0.03, active = spoken && t < w.end + 0.04;
    ctx.fillStyle = spoken ? (o.color ?? C.ink) : (o.dim ?? C.muted);
    ctx.globalAlpha = pin * (spoken ? 1 : 0.55);
    ctx.fillText(w.w, cx, y + (1 - pin) * 18);
    if (active && o.underline !== false) {
      ctx.fillStyle = o.accent ?? C.olive; ctx.globalAlpha = pin;
      const k = ease.outCubic(seg(t, w.start, Math.max(0.12, w.end - w.start)));
      ctx.beginPath(); ctx.roundRect(cx, y + size * 0.22, ws[i] * k, size * 0.12, 4); ctx.fill();
    }
    cx += ws[i] + space;
  });
  ctx.restore();
}
