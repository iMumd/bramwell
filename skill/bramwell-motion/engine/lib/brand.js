// Bramwell Motion — brand components drawn on canvas.
// The logo uses the official supplied paths (logo-data.js); we only animate
// how it appears (stroke-on, tile pop), never its shape.
import { clamp, seg, ease, squash } from './core.js';
import { C } from './ink.js';
import { font, label, FONT } from './type.js';
import { MARK_D, MARK_STROKE, WORD_D, WORD_TRANSFORM } from './logo-data.js';

let markPath, wordPath, markLen = 900;
function paths() {
  if (!markPath && typeof Path2D !== 'undefined') {
    markPath = new Path2D(MARK_D); wordPath = new Path2D(WORD_D);
    // Approximate the mark length once for dash-offset reveal.
    const nums = MARK_D.match(/-?\d+(\.\d+)?/g).map(Number);
    let L = 0; for (let i = 2; i + 1 < nums.length; i += 2) L += Math.hypot(nums[i] - nums[i - 2], nums[i + 1] - nums[i - 1]);
    markLen = L * 0.62; // control points overshoot the curve; tuned so p=1 is exactly complete
  }
}

/**
 * The mark (olive tile + paper scribble).
 * o: { x, y (top-left), size, tile (0..1 pop), draw (0..1 stroke-on),
 *      bg, fg, radius }
 */
export function mark(ctx, o) {
  paths();
  const { x, y, size = 160, tile = 1, draw = 1, bg = C.olive, fg = C.paper } = o, k = size / 64;
  ctx.save(); ctx.translate(x + size / 2, y + size / 2);
  const [sx, sy] = tile >= 1 ? [1, 1] : squash(tile);
  ctx.scale(sx, sy); ctx.translate(-size / 2, -size / 2); ctx.scale(k, k);
  if (bg) { ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(0, 0, 64, 64, 16); ctx.fill(); }
  if (draw > 0) {
    ctx.strokeStyle = fg; ctx.lineWidth = MARK_STROKE; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (draw < 1) { ctx.setLineDash([markLen * 1.6, markLen * 1.6]); ctx.lineDashOffset = markLen * 1.6 * (1 - ease.inOutCubic(clamp(draw))) ; }
    ctx.stroke(markPath);
  }
  ctx.restore();
}

/** Full horizontal lockup: mark + wordmark (official outlines). */
export function logo(ctx, o) {
  paths();
  const { x, y, h = 64, tile = 1, draw = 1, word = 1, dark = false } = o, k = h / 64;
  // bg: null draws the mark without its tile; fg / color recolour the mark and the wordmark
  mark(ctx, { x, y, size: h, tile, draw, bg: o.bg !== undefined ? o.bg : (dark ? C.paper : C.olive), fg: o.fg ?? (dark ? C.olive : C.paper) });
  if (word <= 0) return;
  ctx.save();
  const m = WORD_TRANSFORM.match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/) || [0, 84, 45];
  ctx.translate(x, y); ctx.scale(k, k); ctx.translate(+m[1], +m[2]);
  // wordmark slides out from behind the tile
  const e = ease.outExpo(clamp(word));
  ctx.beginPath(); ctx.rect(-12, -60, 200, 80); ctx.clip();
  ctx.translate(-(1 - e) * 60, 0); ctx.globalAlpha *= clamp(word * 1.5);
  ctx.fillStyle = o.color ?? (dark ? C.paper : C.ink); ctx.fill(wordPath);
  ctx.restore();
}

/** Reel chrome: small logo top-left, kicker top-right, domain bottom. */
export function chrome(ctx, o) {
  const { W = 1080, H = 1920, kicker, p = 1, dark = false, t = 0 } = o;
  const a = ease.outCubic(clamp(p));
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  logo(ctx, { x: 72, y: 236, h: 54, dark });
  if (kicker) label(ctx, kicker, W - 150, 263, { align: 'right', size: 26, color: dark ? C.moss : C.muted });
  label(ctx, 'Ink & scribble motion library', 72, H - 395, { size: 24, color: dark ? C.moss : C.muted });
  label(ctx, 'bramwell.me', W - 150, H - 395, { size: 24, weight: 600, align: 'right', color: dark ? C.paper : C.ink });
  ctx.restore();
  void t;
}

/** Sage card panel (flat; optional hand-drawn frame handled by scribbles.frame). */
export function card(ctx, { x, y, w, h, r = 36, bg = C.sage, border = C.line, p = 1 }) {
  if (p <= 0) return;
  ctx.save(); ctx.globalAlpha *= clamp(p * 1.5);
  const e = ease.outExpo(clamp(p)), dy = (1 - e) * 40;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x, y + dy, w, h, r); ctx.fill();
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.restore();
}

/** Pill button. kind: 'solid' (olive) | 'ghost' | 'paper'. */
export function button(ctx, { x, y, text, size = 34, kind = 'solid', p = 1, press = 0, arrow = false }) {
  if (p <= 0) return { w: 0, h: 0 };
  ctx.save();
  font(ctx, { family: FONT.text, size, weight: 600, tracking: -0.01 });
  const tw = ctx.measureText(text).width + (arrow ? size * 1.1 : 0), padX = size * 0.9, h = size * 2.3, w = tw + padX * 2;
  const s = ease.outBack(clamp(p)) * (1 - 0.06 * Math.sin(Math.PI * clamp(press)));
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(s, s); ctx.translate(-w / 2, -h / 2);
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, h * 0.28);
  if (kind === 'solid') { ctx.fillStyle = C.olive; ctx.fill(); }
  else if (kind === 'paper') { ctx.fillStyle = C.paper; ctx.fill(); }
  else { ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.fillStyle = kind === 'solid' ? C.paper : C.ink; ctx.textBaseline = 'middle';
  ctx.fillText(text, padX, h / 2 + 1);
  if (arrow) {
    const ax = padX + tw - size * 0.55, ay = h / 2, q = size * 0.28;
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = size * 0.07; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax - q, ay + q); ctx.lineTo(ax + q, ay - q); ctx.moveTo(ax - q * 0.4, ay - q); ctx.lineTo(ax + q, ay - q); ctx.lineTo(ax + q, ay + q * 0.4); ctx.stroke();
  }
  ctx.restore();
  return { w, h };
}

/** Toast (brand component): dark pill with mark + message. */
export function toast(ctx, { x, y, text, p = 1, W = 1080 }) {
  if (p <= 0) return;
  ctx.save();
  font(ctx, { family: FONT.text, size: 32, weight: 500 });
  const w = ctx.measureText(text).width + 150, h = 96, e = ease.outExpo(clamp(p));
  const X = x ?? (W - w) / 2;
  ctx.globalAlpha *= clamp(p * 2); ctx.translate(0, (1 - e) * 60);
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.roundRect(X, y, w, h, 22); ctx.fill();
  mark(ctx, { x: X + 22, y: y + 22, size: 52, bg: C.paper, fg: C.olive });
  ctx.fillStyle = C.paper; ctx.textBaseline = 'middle'; ctx.fillText(text, X + 96, y + h / 2 + 1);
  ctx.restore();
}

/** Instagram UI safe-zone overlay for review stills (never in finals). */
export function guides(ctx, { W = 1080, H = 1920, safe = { top: 220, bottom: 380, left: 72, right: 150 } } = {}) {
  ctx.save();
  ctx.fillStyle = 'rgba(200,40,40,0.10)';
  ctx.fillRect(0, 0, W, safe.top); ctx.fillRect(0, H - safe.bottom, W, safe.bottom);
  ctx.fillRect(0, safe.top, safe.left, H - safe.top - safe.bottom); ctx.fillRect(W - safe.right, safe.top, safe.right, H - safe.top - safe.bottom);
  ctx.strokeStyle = 'rgba(200,40,40,0.7)'; ctx.setLineDash([12, 10]); ctx.lineWidth = 2;
  ctx.strokeRect(safe.left, safe.top, W - safe.left - safe.right, H - safe.top - safe.bottom);
  ctx.restore();
}
