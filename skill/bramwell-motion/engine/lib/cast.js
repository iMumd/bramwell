// Bramwell Motion — the cast.
// Characters are generated, not chosen: a seed picks hair, face, pose and
// extras. Fixed rules (wobbly ink line, stick body, round white head, ink
// shoes, olive accents) keep the crowd one family.
//
// Local space: 200 units wide, feet on y=228, head centre (100,65).
// drawCharacter() places that space at (x,y)=feet-centre with scale s.
import { rng, hash, pick, clamp, lerp, lerpPt, boil, seg, ease, squash } from './core.js';
import { C, scrawl, ellipse, coil, fill, line, smooth, wobble, shadow } from './ink.js';

export const HAIRS = ['messy', 'pony', 'bun', 'short', 'bald', 'spiky', 'cap', 'long'];
export const FACES = ['sarcastic', 'deadpan', 'smile', 'open'];
export const POSES = ['down', 'wave', 'point', 'think', 'shrug', 'pen', 'crossed'];   // + cheer, hold, pointL, facepalm (in ARMS, not random)
export { SH, HIP };
const POSE_FACE = { down: 'sarcastic', wave: 'smile', point: 'sarcastic', think: 'deadpan', shrug: 'sarcastic', pen: 'smile', crossed: 'deadpan', cheer: 'open', hold: 'smile' };

const SH = [100, 110], HIP = [100, 166];
/** Arm joint chains [shoulder, elbow, hand] for left (screen-left) and right arm. */
export const ARMS = {
  down:    [[SH, [86, 128], [80, 150]], [SH, [114, 128], [120, 150]]],
  wave:    [[SH, [86, 128], [80, 150]], [SH, [126, 104], [136, 80]]],
  point:   [[SH, [86, 128], [80, 150]], [SH, [126, 112], [152, 104]]],
  think:   [[SH, [86, 128], [80, 150]], [SH, [122, 124], [112, 100]]],
  shrug:   [[SH, [80, 116], [68, 98]],  [SH, [120, 116], [132, 98]]],
  pen:     [[SH, [86, 128], [80, 150]], [SH, [120, 128], [132, 140]]],
  crossed: [[SH, [84, 126], [112, 132]], [SH, [116, 126], [88, 136]]],
  cheer:   [[SH, [76, 98], [70, 72]],   [SH, [124, 98], [130, 72]]],
  hold:    [[SH, [84, 130], [92, 140]], [SH, [116, 130], [108, 140]]],
  pointL:  [[SH, [74, 112], [48, 104]], [SH, [114, 128], [120, 150]]],
  facepalm:[[SH, [76, 102], [70, 70]],   [SH, [124, 102], [130, 70]]],   // both hands to the head: "not again"
};
export const LEGS = {
  stand: [[HIP, [92, 196], [88, 224]], [HIP, [108, 196], [112, 224]]],
  step:  [[HIP, [92, 196], [86, 224]], [HIP, [110, 190], [124, 214]]],
  // seated: place the character with its feet on the floor; hips land ~62 units above (a sofa seat at the same scale)
  sit:      [[HIP, [80, 172], [82, 224]], [HIP, [120, 172], [118, 224]]],
  sitCross: [[HIP, [122, 176], [116, 224]], [HIP, [134, 160], [160, 194]]],   // one leg crossed over the other, foot dangling
};

/** Make a random character spec from a seed. Override any field. */
export function makeCharacter(seed, o = {}) {
  const r = rng(seed);
  const spec = {
    seed,
    hair: pick(r, HAIRS),
    pose: pick(r, POSES),
    face: pick(r, FACES),
    glasses: r() < 0.45,
    tie: r() < 0.35,
    look: pick(r, [-2, 0, 2]),
    blinkPhase: r() * 3,
    blinkEvery: 2.6 + r() * 1.8,
  };
  return { ...spec, ...o };
}

/** A whole cast: n unique-looking characters from one seed. */
export function makeCast(seed, n, overrides = []) {
  const r = rng(seed), out = [], seen = new Set();
  for (let i = 0; out.length < n && i < n * 20; i++) {
    const c = makeCharacter(Math.floor(r() * 1e6), overrides[out.length] || {});
    const key = c.hair + c.glasses;
    if (seen.has(key) && i < n * 10) continue;
    seen.add(key); out.push(c);
  }
  return out;
}

// ---------------------------------------------------------------- ops
// We build a list of drawing ops, then render them. This lets us draw a
// character "on" stroke by stroke (reveal) and boil every line coherently.
const L = (raw, o = {}) => ({ k: 'line', raw, o });
const RAW = (pts, o = {}) => ({ k: 'raw', pts, o }); // already-smooth points
const F = (draw) => ({ k: 'fn', draw });

// ---------------------------------------------------------------- extend
// Add your own hairstyles, poses and accessories without touching this file:
//   extendCast({
//     hairs: { mohawk: ({ L, r }) => [L([[100, 30], [100, 8]], { w: 4 })] },
//     poses: { salute: [[SH, [86, 128], [80, 150]], [SH, [124, 92], [104, 56]]] },
//     accessories: { monocle: ({ F, C }) => [F(ctx => { … })] },
//   });
// Coordinates are the character's own 200 × 232 space (head centre 100,65 r≈32;
// shoulders 100,110; hips 100,166; feet y 224).
const CUSTOM_HAIR = {};
const ACCESSORIES = {
  headphones: ({ F, C }) => [F((ctx) => {
    ctx.lineWidth = 3.2; ctx.strokeStyle = C.ink; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(100, 64, 38, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    for (const x of [60, 128]) { ctx.beginPath(); ctx.roundRect(x, 54, 12, 24, 5); ctx.fillStyle = C.olive; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
  })],
  beret: ({ F, C }) => [F((ctx) => {
    ctx.beginPath(); ctx.ellipse(94, 36, 36, 13, -0.12, 0, Math.PI * 2); ctx.fillStyle = C.olive; ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(96, 23); ctx.lineTo(99, 15); ctx.stroke();
  })],
  bowtie: ({ F, C }) => [F((ctx) => {
    ctx.beginPath(); ctx.moveTo(100, 104); ctx.lineTo(88, 98); ctx.lineTo(88, 110); ctx.closePath();
    ctx.moveTo(100, 104); ctx.lineTo(112, 98); ctx.lineTo(112, 110); ctx.closePath();
    ctx.fillStyle = C.olive; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.stroke();
  })],
  scarf: ({ L, C }) => [L([[82, 98], [100, 104], [118, 98]], { w: 7, color: C.olive }), L([[110, 102], [114, 126]], { w: 6, color: C.olive })],
  mustache: ({ L }) => [L([[86, 82], [93, 78], [100, 81], [107, 78], [114, 82]], { w: 3, noWobble: true })],
  earring: ({ F, C }) => [F((ctx) => { ctx.beginPath(); ctx.arc(134, 80, 3.2, 0, Math.PI * 2); ctx.fillStyle = C.olive; ctx.fill(); })],
  // costume pieces
  shades: ({ F, C }) => [F((ctx) => {
    ctx.fillStyle = C.ink; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.roundRect(77, 56, 21, 13, 5); ctx.roundRect(102, 56, 21, 13, 5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(98, 60); ctx.lineTo(102, 60); ctx.moveTo(77, 59); ctx.lineTo(68, 56); ctx.moveTo(123, 59); ctx.lineTo(132, 56); ctx.stroke();
    ctx.strokeStyle = C.white; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(81, 59); ctx.lineTo(86, 59); ctx.moveTo(106, 59); ctx.lineTo(111, 59); ctx.stroke();
  })],
  chefHat: ({ F, C }) => [F((ctx) => {
    ctx.fillStyle = C.white; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.roundRect(74, 22, 52, 16, 3); ctx.fill(); ctx.stroke();
    [[82, 14, 13], [100, 6, 16], [118, 14, 13]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
    ctx.beginPath(); ctx.rect(76, 14, 48, 10); ctx.fill();
    ctx.beginPath(); ctx.moveTo(88, 24); ctx.lineTo(88, 36); ctx.moveTo(100, 24); ctx.lineTo(100, 36); ctx.moveTo(112, 24); ctx.lineTo(112, 36); ctx.lineWidth = 1.4; ctx.stroke();
  })],
  apron: ({ F, C }) => [F((ctx) => {
    ctx.fillStyle = C.white; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(90, 112); ctx.lineTo(110, 112); ctx.lineTo(114, 140); ctx.lineTo(116, 176); ctx.lineTo(84, 176); ctx.lineTo(86, 140); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(90, 112); ctx.lineTo(96, 100); ctx.moveTo(110, 112); ctx.lineTo(104, 100); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(86, 140); ctx.lineTo(114, 140); ctx.strokeStyle = C.olive; ctx.lineWidth = 3; ctx.stroke();
  })],
  // closed eyes, for sleeping or "I can't look": paints over the eyes and draws two soft curves
  asleep: ({ F, C }) => [F((ctx) => {
    ctx.fillStyle = C.white; ctx.fillRect(78, 54, 44, 18);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    [88, 112].forEach((x) => { ctx.beginPath(); ctx.moveTo(x - 7, 62); ctx.quadraticCurveTo(x, 67, x + 7, 62); ctx.stroke(); });
  })],
};
export const ACCESSORY_NAMES = Object.keys(ACCESSORIES);

export function extendCast({ hairs = {}, poses = {}, accessories = {}, faces = [] } = {}) {
  for (const [k, fn] of Object.entries(hairs)) { CUSTOM_HAIR[k] = fn; if (!HAIRS.includes(k)) HAIRS.push(k); }
  for (const [k, arms] of Object.entries(poses)) { ARMS[k] = arms; if (!POSES.includes(k)) POSES.push(k); }
  for (const [k, fn] of Object.entries(accessories)) { ACCESSORIES[k] = fn; if (!ACCESSORY_NAMES.includes(k)) ACCESSORY_NAMES.push(k); }
  for (const f of faces) if (!FACES.includes(f)) FACES.push(f);
}
/** Building blocks handed to custom hair/accessory functions. */
const kit = (r) => ({ L, RAW, F, C, smooth, coil, r });

function hairOps(kind, r) {
  if (CUSTOM_HAIR[kind]) return CUSTOM_HAIR[kind](kit(r));
  switch (kind) {
    case 'messy': return [
      RAW(smooth(coil(100, 58, 35, 198, 342, 6, 9.5, r, 0, 1.5))),
      RAW(smooth(coil(100, 58, 28, 212, 328, 5, 7.5, r, 2.1))),
      RAW(smooth(coil(70, 46, 5, 90, 270, 2, 5, r, 1))),
      RAW(smooth(coil(130, 46, 5, -90, 90, 2, 5, r, 2))),
      L([[100, 20], [95, 9], [103, 4], [108, 12], [101, 15]], { noWobble: true }),
      L([[132, 30], [145, 24], [149, 33]], { noWobble: true }),
      L([[68, 32], [58, 27], [61, 17]], { noWobble: true }),
    ];
    case 'pony': return [
      RAW(smooth(coil(100, 60, 31, 195, 345, 8, 5, r))),
      RAW(smooth(coil(137, 68, 4, -60, 120, 3, 6, r))),
      L([[130, 44], [145, 50], [150, 68], [144, 82]], { noWobble: true }),
    ];
    case 'bun': return [
      { k: 'ell', cx: 100, cy: 24, rx: 11, ry: 9, fill: C.white },
      RAW(smooth(coil(100, 24, 5, 0, 330, 3, 4, r))),
      L([[72, 50], [84, 36], [100, 32], [118, 36], [128, 50]], { noWobble: true }),
    ];
    case 'short': return [RAW(smooth(coil(100, 62, 30, 200, 340, 10, 4, r)))];
    case 'bald': return [L([[84, 40], [90, 36], [96, 38]], { noWobble: true, w: 2.2 })];
    case 'spiky': return Array.from({ length: 6 }, (_, i) => L(
      [[70 + i * 10, 46 + Math.abs(i - 3) * 3], [74 + i * 10, 26 + (r() * 8 - 4)], [80 + i * 10, 44 + Math.abs(i - 3) * 3]], { step: 6, amp: 0.5 }));
    case 'cap': return [
      F((ctx) => {
        ctx.beginPath(); ctx.moveTo(68, 56); ctx.quadraticCurveTo(70, 26, 100, 26); ctx.quadraticCurveTo(130, 26, 132, 56); ctx.closePath();
        ctx.fillStyle = C.olive; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.stroke();
      }),
      L([[68, 56], [150, 54]], { w: 3.2 }),
    ];
    case 'long': return [
      RAW(smooth(coil(100, 60, 32, 190, 350, 7, 5, r))),
      L([[70, 60], [64, 92], [68, 116]], { step: 6 }),
      L([[130, 60], [136, 92], [132, 116]], { step: 6 }),
    ];
    default: return [];
  }
}

function faceOps(face, glasses, look, blink) {
  const ops = [];
  if (glasses) {
    ops.push({ k: 'ell', cx: 88, cy: 66, rx: 9.5, ry: 9.5, w: 2.2 }, { k: 'ell', cx: 112, cy: 66, rx: 9.5, ry: 9.5, w: 2.2 });
    ops.push(L([[97.5, 65], [100, 63.5], [102.5, 65]], { w: 2.2, noWobble: true }));
    ops.push(L([[78.5, 64], [69, 61]], { w: 2.2 }), L([[121.5, 64], [131, 61]], { w: 2.2 }));
  }
  // eyes
  if (blink) {
    ops.push(L([[83 + look, 66.5], [93 + look, 66.5]], { w: 2.4 }), L([[107 + look, 66.5], [117 + look, 66.5]], { w: 2.4 }));
  } else if (face === 'sarcastic' || face === 'deadpan') {
    for (const ex of [88, 112]) ops.push(F((ctx) => {
      ctx.beginPath(); ctx.moveTo(ex - 4.2 + look, 65.5); ctx.arc(ex + look, 65.5, 4.2, Math.PI, 0, true); ctx.closePath();
      ctx.fillStyle = C.ink; ctx.fill();
    }), L([[ex - 5.5, 65.5], [ex + 5.5, 65]], { w: 2.2 }));
  } else {
    ops.push(F((ctx) => { ctx.fillStyle = C.ink; for (const ex of [88, 112]) { ctx.beginPath(); ctx.arc(ex + look, 66, 2.8, 0, Math.PI * 2); ctx.fill(); } }));
  }
  // brows
  if (face === 'sarcastic') ops.push(L([[80, 52], [95, 53.5]], { w: 2.6 }), L([[105, 49], [113, 41], [123, 46]], { w: 2.6, noWobble: true }));
  else if (face === 'deadpan') ops.push(L([[80, 53], [95, 53]], { w: 2.6 }), L([[105, 53], [120, 53]], { w: 2.6 }));
  else if (face === 'surprised') ops.push(L([[80, 47], [87, 42], [94, 45]], { w: 2.4, noWobble: true }), L([[106, 45], [113, 42], [120, 47]], { w: 2.4, noWobble: true }));
  else ops.push(L([[80, 51], [87, 47.5], [94, 50]], { w: 2.4, noWobble: true }), L([[106, 50], [113, 46.5], [120, 51]], { w: 2.4, noWobble: true }));
  // mouth
  if (face === 'sarcastic') ops.push(L([[94, 83], [102, 83], [108, 80]], { w: 2.4, noWobble: true }));
  else if (face === 'deadpan') ops.push(L([[95, 83], [106, 83]], { w: 2.4 }));
  else if (face === 'open') ops.push(F((ctx) => {
    ctx.beginPath(); ctx.moveTo(92, 80); ctx.quadraticCurveTo(100, 92, 108, 80); ctx.closePath();
    ctx.fillStyle = C.ink; ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke();
  }));
  else if (face === 'surprised') ops.push({ k: 'ell', cx: 100, cy: 84, rx: 3.6, ry: 4.6, w: 2.2, fill: C.ink });
  else ops.push(L([[92, 80], [100, 86], [108, 80]], { w: 2.4, noWobble: true }));
  if (face === 'smile' || face === 'open') ops.push(F((ctx) => {
    ctx.globalAlpha *= 0.9; ctx.fillStyle = C.blush;
    for (const x of [79, 121]) { ctx.beginPath(); ctx.ellipse(x, 77, 5.5, 3.4, 0, 0, Math.PI * 2); ctx.fill(); }
  }));
  return ops;
}

function rot(p, o, a) {
  const c = Math.cos(a), s = Math.sin(a), dx = p[0] - o[0], dy = p[1] - o[1];
  return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c];
}

/** Interpolate arm chains between two poses. */
function armsFor(st, t) {
  const A = ARMS[st.from || st.pose] || ARMS.down, B = ARMS[st.pose] || ARMS.down;
  const k = st.from ? ease.inOutCubic(clamp(st.poseK ?? 1)) : 1;
  const arms = A.map((chain, i) => chain.map((p, j) => lerpPt(p, B[i][j], k)));
  // Live wave: the forearm of the waving arm swings around the elbow.
  if (st.pose === 'wave' && st.animate !== false) {
    const a = Math.sin(t * Math.PI * 2 * 2.2) * 0.32 * k;
    arms[1][2] = rot(arms[1][2], arms[1][1], a);
  }
  if (st.pose === 'cheer' && st.animate !== false) {
    const a = Math.sin(t * Math.PI * 2 * 3) * 0.12;
    arms[0][2] = rot(arms[0][2], arms[0][1], -a); arms[1][2] = rot(arms[1][2], arms[1][1], a);
  }
  if (st.pose === 'point' && st.animate !== false) {
    const a = Math.max(0, Math.sin(t * Math.PI * 2 * 1.6)) * 0.1;
    arms[1][2] = rot(arms[1][2], arms[1][1], -a);
  }
  return arms;
}

function legsFor(st, t) {
  if (st.walk) {
    const ph = t * Math.PI * 2 * (st.walkHz || 1.8);
    const sw = Math.sin(ph) * 12, lift = (s) => Math.max(0, s) * 6;
    return [
      [HIP, [100 - 6 + sw * 0.5, 196 - lift(Math.sin(ph))], [100 - 10 + sw, 224 - lift(Math.sin(ph))]],
      [HIP, [100 + 6 - sw * 0.5, 196 - lift(-Math.sin(ph))], [100 + 10 - sw, 224 - lift(-Math.sin(ph))]],
    ];
  }
  return LEGS[st.legs || 'stand'];
}

/** Build the op list for a character at time t with state st. */
export function buildOps(spec, st = {}, t = 0) {
  const r = rng(hash(spec.seed + ':geo'));
  const pose = st.pose || spec.pose;
  const s2 = { ...st, pose };
  const face = st.face || (st.talk ? (talkOpen(t, spec.seed) ? 'open' : 'smile') : (spec.faceLocked ? spec.face : st.faceAuto === false ? spec.face : spec.face || POSE_FACE[pose]));
  const blink = st.blink !== false && isBlink(t, spec);
  const look = st.look ?? spec.look;
  const ops = [];
  // body
  ops.push(L([[100, 97], [100, 166]], { step: 9, amp: 0.6 }));
  if (spec.tie) ops.push(F((ctx) => {
    ctx.beginPath(); ctx.moveTo(100, 101); ctx.lineTo(96.5, 106); ctx.lineTo(100, 132); ctx.lineTo(103.5, 106); ctx.closePath();
    ctx.fillStyle = C.olive; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke();
  }));
  for (const leg of legsFor(s2, t)) ops.push(L(leg, { step: 9, amp: 0.6 }));
  const lg = legsFor(s2, t);
  ops.push(F((ctx) => {
    ctx.fillStyle = C.ink;
    const shoe = (x, y, dir) => { ctx.beginPath(); ctx.moveTo(x - 10 * (dir < 0 ? 1.2 : 0.8), y + 4); ctx.quadraticCurveTo(x - 10, y - 4, x, y - 4); ctx.quadraticCurveTo(x + 10, y - 4, x + 10 * (dir < 0 ? 0.8 : 1.2), y + 4); ctx.closePath(); ctx.fill(); };
    shoe(lg[0][2][0] - 2, lg[0][2][1], -1); shoe(lg[1][2][0] + 2, lg[1][2][1], 1);
  }));
  const arms = armsFor(s2, t);
  for (const a of arms) ops.push(L(a, { step: 9, amp: 0.6 }));
  if (pose !== 'crossed') for (const a of arms) ops.push({ k: 'ell', cx: a[2][0], cy: a[2][1], rx: 3.8, ry: 3.8, w: 2.2, fill: C.white });
  if (pose === 'wave') ops.push(L([[146, 70], [151, 76], [149, 83]], { w: 2, noWobble: true }), L([[151, 62], [160, 72], [156, 86]], { w: 2, noWobble: true }));
  if (pose === 'pen') ops.push(F((ctx) => {
    ctx.lineCap = 'round'; ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(128, 150); ctx.lineTo(150, 104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(150, 104); ctx.lineTo(155, 90); ctx.lineTo(145, 101); ctx.closePath();
    ctx.fillStyle = C.olive; ctx.fill(); ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke();
  }), { k: 'ell', cx: 132, cy: 140, rx: 3.8, ry: 3.8, w: 2.2, fill: C.white });
  // head (bobs gently)
  const bob = st.still ? 0 : Math.sin((t + spec.blinkPhase) * Math.PI * 2 * 0.55) * 1.3 + (st.talk ? Math.abs(Math.sin(t * 9)) * 1.2 : 0);
  const tilt = (st.tilt ?? 0) + (pose === 'think' ? -0.06 : 0);
  ops.push({ k: 'push', dy: -bob, tilt });
  ops.push(L([[69, 62], [64, 66], [65, 74], [70, 76]], { noWobble: true }), L([[131, 62], [136, 66], [135, 74], [130, 76]], { noWobble: true }));
  ops.push({ k: 'ell', cx: 100, cy: 65, rx: 32, ry: 33, fill: C.white });
  ops.push(...hairOps(spec.hair, r));
  for (const a of spec.accessories || []) if (ACCESSORIES[a]) ops.push(...ACCESSORIES[a](kit(r)));
  ops.push(...faceOps(face, spec.glasses, look, blink));
  ops.push({ k: 'pop' });
  return ops;
}

function isBlink(t, spec) {
  const p = (t + spec.blinkPhase) % spec.blinkEvery;
  return p < 0.11;
}
function talkOpen(t, seed) {
  const k = Math.floor(t * 9);
  return rng(hash(seed + ':talk:' + k))() < 0.55;
}

/** Render an op list. reveal 0..1 draws strokes on in order. */
export function renderOps(ctx, ops, { seed = 1, b = 0, reveal = 1, boilAmp = 1 } = {}) {
  const drawable = ops.filter(o => o.k !== 'push' && o.k !== 'pop').length;
  let i = 0;
  for (const op of ops) {
    if (op.k === 'push') {
      ctx.save(); ctx.translate(100, 65 + op.dy); ctx.rotate(op.tilt || 0); ctx.translate(-100, -65); continue;
    }
    if (op.k === 'pop') { ctx.restore(); continue; }
    const p = reveal >= 1 ? 1 : clamp(reveal * drawable * 1.15 - i);
    i++;
    if (p <= 0) continue;
    const sd = hash(`${seed}:${i}:${b}`);
    if (op.k === 'line') scrawl(ctx, op.raw, { w: 2.6, amp: 0.6 * boilAmp, ...op.o, seed: sd, progress: p });
    else if (op.k === 'raw') {
      // Pre-built curves (coils) still boil: a coherent low-frequency nudge.
      const r = rng(sd), ox = (r() * 2 - 1) * 0.5 * boilAmp, oy = (r() * 2 - 1) * 0.5 * boilAmp, ph = r() * 6.28;
      const pts = op.pts.map(([x, y], j) => [x + ox + Math.sin(j * 0.21 + ph) * 0.35 * boilAmp, y + oy + Math.cos(j * 0.17 + ph) * 0.35 * boilAmp]);
      line(ctx, pts, { w: op.o.w ?? 2.6, progress: p });
    }
    else if (op.k === 'ell') {
      const r = rng(sd), pts = smooth(ellipse(op.cx, op.cy, op.rx, op.ry, r, 0.7 * boilAmp));
      if (op.fill) { ctx.save(); ctx.globalAlpha *= p; ctx.fillStyle = op.fill; ctx.beginPath(); ctx.ellipse(op.cx, op.cy, op.rx, op.ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      line(ctx, pts, { w: op.w ?? 2.6, progress: p });
    } else if (op.k === 'fn') { ctx.save(); ctx.globalAlpha *= p; op.draw(ctx); ctx.restore(); }
  }
}

/**
 * Draw a character.
 * st: { x, y (feet centre, px), s (scale), t, pose, from, poseK, face, talk,
 *       walk, legs ('stand'|'step'|'sit'|'sitCross'), look, tilt, reveal (draw-on 0..1), pop (0..1 squash-in),
 *       flip, alpha, boilFps, still, shadow }
 */
export function drawCharacter(ctx, spec, st = {}) {
  const t = st.t ?? 0, s = st.s ?? 1;
  const b = boil(t, st.boilFps ?? 12);
  const [sx, sy] = st.pop == null ? [1, 1] : squash(clamp(st.pop));
  if (sx <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= st.alpha ?? 1;
  ctx.translate(st.x ?? 0, st.y ?? 0);
  if (st.shadow !== false) shadow(ctx, 0, 2 * s, 38 * s * sx, 4.5 * s, C.sageDeep);
  ctx.scale(s * sx * (st.flip ? -1 : 1), s * sy);
  if (st.lean) ctx.rotate(st.lean);
  ctx.translate(-100, -228);
  renderOps(ctx, buildOps(spec, st, t), { seed: spec.seed, b, reveal: st.reveal ?? 1, boilAmp: st.boilAmp ?? 1 });
  ctx.restore();
}

/** Height of a character in px at scale s (feet to hair top). */
export const charHeight = (s) => 232 * s;
