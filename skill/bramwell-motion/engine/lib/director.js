// Bramwell Motion — the director. Reads a script and decides what a good
// editor would: hook family, opener, set, a pose per beat, which words get a
// scribble, which transition sits on each cut, and the sound for all of it.
// Pure (no DOM), so it runs in the browser stage and in Node (scripts/direct.mjs).
//
//   const plan = direct(scriptText, { words, tone, duration, voiceAt });
//   // in draw():  playTransitions(ctx, t, plan, env)   ·   in cues():  plan.cues
//
// Every choice carries a `why`, and nothing is random: the same script always
// gets the same plan. Override anything by editing the plan or passing `force`.
import { hash, rng } from './core.js';

const has = (s, list) => list.some(k => new RegExp(`(^|[^a-z])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`, 'i').test(s));

/* ── vocabulary ── */
const LEX = {
  question: ['?'],
  roast: ['still', 'bold choice', 'apparently', 'really', 'seriously', 'clipart', 'cringe'],
  contrast: ['but', 'instead', 'actually', 'not', "isn't", "don't", "won't", 'wrong', 'stop', 'myth', 'forget', 'except'],
  list: ['first', 'second', 'third', 'one', 'two', 'three', 'four', 'five', 'next', 'last', 'step', 'tip', 'rule', '1', '2', '3'],
  reveal: ['meet', 'introducing', 'here is', "here's", 'this is', 'the answer', 'the secret', 'result', 'look', 'say hello'],
  story: ['once', 'yesterday', 'last week', 'i was', 'we were', 'turns out', 'then', 'later', 'meanwhile', 'so i', 'story'],
  time: ['then', 'later', 'next', 'meanwhile', 'after', 'tomorrow', 'a week', 'years'],
  cta: ['get it', 'follow', 'comment', 'link in bio', 'dot me', 'download', 'try it', 'sign up', 'save this', 'share'],
  launch: ['introducing', 'today', 'launch', 'new', 'now available', 'available', 'out now'],
  team: ['team', 'we', 'crew', 'cast', 'everyone', 'people'],
  howto: ['how to', 'how do', 'steps', 'guide', 'do this', 'here is how', "here's how"],
};
const SETS = {
  office: ['office', 'work', 'desk', 'boss', 'meeting', 'email', 'spreadsheet', 'deadline', 'laptop', 'client', 'job'],
  podcast: ['podcast', 'interview', 'episode', 'mic', 'guest', 'listen'],
  studio: ['learn', 'lesson', 'explain', 'teach', 'class', 'course', 'whiteboard', 'tutorial', 'school'],
  park: ['walk', 'outside', 'park', 'sun', 'weekend', 'nature', 'calm', 'breathe', 'health', 'morning'],
  city: ['city', 'launch', 'business', 'shop', 'store', 'market', 'brand', 'customers', 'local'],
  livingRoom: ['home', 'sofa', 'couch', 'family', 'cosy', 'cozy', 'evening', 'netflix', 'house'],
};
const POSES = [
  ['think', ['?', 'why', 'what if', 'wonder', 'hmm', 'how']], ['wave', ['hello', 'hi', 'meet', 'welcome', 'hey']],
  ['point', ['this', 'here', 'look', 'see', 'that one', 'notice']], ['cheer', ['done', 'yes', 'win', 'finally', 'works', 'love', 'free']],
  ['shrug', ['whatever', 'no idea', 'apparently', 'bold choice', 'sure', 'mostly', 'still']], ['pen', ['draw', 'write', 'sketch', 'describe', 'design']],
  ['crossed', ['no', 'stop', 'wrong', 'never', "don't"]],
];
const SCRIB = [
  ['scratch', ['stock', 'clipart', 'old', 'boring', 'wrong', 'bad', 'generic', 'template', 'spreadsheet']],
  ['heart', ['love', 'like', 'favourite', 'favorite']], ['sparkle', ['new', 'fresh', 'magic', 'premium', 'beautiful', 'civilised']],
  ['check', ['done', 'ready', 'works', 'yes', 'approved']],
];
const STOP = new Set('a an the and or but so to of in on at for with is are was were be been it its it\'s this that you your we our i my me they them he she his her not no do does did just than then into from up out as by about very really'.split(' '));

export const OPENER_FOR = { 'pattern-break': 'inkSplat', roast: 'scratchReveal', question: 'penTitle', story: 'walkIn', list: 'countdown', series: 'logoSting', launch: 'logoSting', team: 'castCall', 'how-to': 'penTitle', contrarian: 'inkSplat' };

/* ── reading ── */
export function splitBeats(script) {
  const blocks = script.replace(/\r/g, '').split(/\n\s*\n/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (blocks.length > 1) return blocks;
  return (script.match(/[^.?!]+[.?!]+(\s|$)/g) || [script]).map(s => s.trim()).filter(Boolean); // no blank lines → one beat per sentence
}

export function hookFamily(hook) {
  const h = hook.toLowerCase();
  if (has(h, LEX.roast)) return { family: 'roast', why: 'gentle roast ("still…", "bold choice")' };
  if (has(h, LEX.howto)) return { family: 'how-to', why: 'promises a how-to' };
  if (/\b(\d+|three|five|seven|ten)\b/.test(h) && has(h, ['ways', 'things', 'tips', 'mistakes', 'rules', 'steps', 'reasons', 'scribbles'])) return { family: 'list', why: 'number + list promise' };
  if (has(h, LEX.launch)) return { family: 'launch', why: 'announces something new' };
  if (has(h, LEX.story)) return { family: 'story', why: 'opens a story' };
  if (h.includes('?')) return { family: 'question', why: 'opens on a question' };
  if (has(h, LEX.contrast)) return { family: 'contrarian', why: 'pushes against common advice' };
  if (has(h, ['meet', 'every reel', 'cast', 'team'])) return { family: 'team', why: 'introduces people' };
  return { family: 'pattern-break', why: 'a bold statement; break the pattern' };
}

export function beatKind(text, i, n) {
  const s = text.toLowerCase();
  if (i === 0) return 'hook';
  if (i === n - 1 && has(s, LEX.cta)) return 'cta';
  if (has(s, LEX.cta) && i >= n - 2) return 'cta';
  if (/^(but|actually|instead|except|no\b|wrong|forget)/.test(s)) return 'contrast';
  if (/^(meet|introducing|say hello|here's|here is|this is)/.test(s) || has(s, LEX.reveal)) return 'reveal';
  if (/^(first|second|third|next|last|one|two|three|four|five|\d)/.test(s) || has(s, ['step', 'tip', 'rule'])) return 'list';
  if (has(s, ['instead', 'actually', "isn't", "don't", "won't", 'wrong', 'myth']) && s.length < 90) return 'contrast';
  if (has(s, LEX.time)) return 'time';
  if (i === n - 2) return 'proof';
  return 'point';
}

export function pickSet(script) {
  const s = script.toLowerCase(); let best = 'blank', score = 0;
  for (const [name, kws] of Object.entries(SETS)) { const k = kws.filter(w => has(s, [w])).length; if (k > score) { best = name; score = k; } }
  return score >= 2 || (score === 1 && best !== 'blank') ? { set: best, why: `the script talks about ${SETS[best].filter(w => has(s, [w])).slice(0, 3).join(', ')}` } : { set: 'blank', why: 'no clear place; the blank page keeps focus on the cast' };
}

export function pickPose(text, kind) {
  const s = text.toLowerCase();
  if (kind === 'cta') return 'wave';
  for (const [pose, kws] of POSES) if (kws.some(k => (k === '?' ? s.includes('?') : has(s, [k])))) return pose;
  return { hook: 'down', list: 'point', reveal: 'point', contrast: 'crossed', proof: 'cheer' }[kind] || 'down';
}

/** The word the voice will stress: a flagged word, else the longest content word near the end. */
export function stressWord(text) {
  const ws = text.replace(/[“”"]/g, '').split(/\s+/).filter(Boolean);
  for (const [, kws] of SCRIB) for (const w of ws) if (kws.includes(w.toLowerCase().replace(/[^a-z']/g, ''))) return w;
  const content = ws.map((w, i) => ({ w, i, k: w.toLowerCase().replace(/[^a-z0-9']/g, '') })).filter(x => x.k.length > 3 && !STOP.has(x.k));
  if (!content.length) return ws[ws.length - 1];
  return content.sort((a, b) => (b.k.length + b.i * 0.6) - (a.k.length + a.i * 0.6))[0].w;
}

export function pickScribble(text, kind, word) {
  const k = word.toLowerCase().replace(/[^a-z']/g, '');
  const dismissed = text.toLowerCase().match(/\b(?:not even|not|no|without|no more)\s+(?:an?\s+|the\s+|any\s+)?([a-z']+)/);
  if (dismissed && dismissed[1] === k) return { kind: 'scratch', why: `"${word}" is what's being dismissed; scratch it out` };
  for (const [name, kws] of SCRIB) if (kws.includes(k)) return { kind: name, why: `"${word}" reads as ${name === 'scratch' ? 'something to cross out' : name}` };
  if (kind === 'contrast') return { kind: 'circle', why: 'the new idea gets circled (the transition already scratched the old one)' };
  if (kind === 'list') return { kind: 'check', why: 'list item; tick it off' };
  if (kind === 'reveal' || kind === 'proof') return { kind: 'circle', why: 'the payoff word gets circled' };
  if (kind === 'hook') return { kind: 'underline', why: 'underline the hook word as it is said' };
  if (text.includes('?')) return { kind: 'circle', why: 'circle the question' };
  return { kind: 'underline', why: 'stress word' };
}

/** Choose the transition INTO beat i. */
export function pickTransition(prev, cur, i, history, energy = 1) {
  const last = history[history.length - 1], used = (n) => history.filter(x => x === n).length;
  let name, why;
  if (cur.kind === 'cta') { name = 'inkWipe'; why = 'ink wipe into the end card (house style)'; }
  else if (cur.kind === 'list' && prev.kind === 'list') { name = energy > 1.1 ? 'cut' : 'blink'; why = 'list rhythm: quick beats, no long wipes'; }
  else if (cur.kind === 'contrast') { name = 'scribbleOut'; why = 'a "but": scribble the old idea away'; }
  else if (cur.kind === 'reveal' && !used('inkIris')) { name = 'inkIris'; why = 'a reveal: open on the subject'; }
  else if (cur.kind === 'time') { name = 'paperSlide'; why = 'time passes: turn to a fresh page'; }
  else if (energy < 0.95) { name = 'hatchWipe'; why = 'calm tone: a soft hatch'; }
  else { name = 'inkWipe'; why = 'topic change: ink wipe'; }
  if (name === last && !['blink', 'cut'].includes(name) && cur.kind !== 'cta') {  // never the same big move twice in a row (the CTA keeps its house wipe)
    const alt = ['inkWipe', 'paperSlide', 'hatchWipe', 'inkIris'].filter(n => n !== last && (n !== 'inkIris' || !used('inkIris')));
    name = alt[hash(cur.text) % alt.length];
    why = `${{ inkWipe: 'ink wipe', paperSlide: 'a fresh page', hatchWipe: 'a soft hatch', inkIris: 'an iris on the subject' }[name]}, so two ${last}s don't run back to back`;
  }
  return { name, why };
}

const ENERGY = { energetic: 1.2, playful: 1.12, dry: 1, story: 0.95, formal: 1, teach: 0.98, warm: 0.9 };
const DUR = { inkWipe: 0.6, inkIris: 0.7, scribbleOut: 0.75, paperSlide: 0.65, hatchWipe: 0.7, blink: 0.32, cut: 0 };
const SFX = { inkWipe: 'wipe', inkIris: 'splat', scribbleOut: 'scratch', paperSlide: 'paper', hatchWipe: 'pen', blink: 'pop', cut: 'tick' };
const SCRIB_SFX = { underline: 'pen', circle: 'circle', scratch: 'scratch', check: 'tick', heart: 'pen', sparkle: 'chime' };

/**
 * Direct a reel.
 * o.words    — vo.words.json ([{word,start,end}]) to time beats to the voice (else 2.5 words/s)
 * o.tone     — narrator tone from eleven.mjs cast (sets the energy)
 * o.voiceAt  — voice offset in the scene (default 0.15)
 * o.force    — { opener, set, transitions: { 2: 'paperSlide' } } overrides
 */
export function direct(script, o = {}) {
  const texts = splitBeats(script), n = texts.length, voiceAt = o.voiceAt ?? 0.15, energy = ENERGY[o.tone] ?? 1;
  const hook = hookFamily(texts[0]);
  const opener = o.force?.opener ?? OPENER_FOR[hook.family] ?? 'penTitle';
  const where = o.force?.set ? { set: o.force.set, why: 'forced' } : pickSet(script);

  // timing: match each beat's first words in the voice timings, else estimate
  const W = (o.words || []).map(w => ({ ...w, k: String(w.word ?? w.w ?? w.text).toLowerCase().replace(/[^a-z0-9']/g, '') }));
  let cursor = 0, est = 0;
  const beats = texts.map((text, i) => {
    const toks = text.toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z0-9']/g, '')).filter(Boolean);
    let start = null, end = null;
    if (W.length) {
      for (let j = cursor; j < W.length; j++) if (W[j].k === toks[0] && (toks.length < 2 || W[j + 1]?.k === toks[1])) { start = W[j].start; cursor = j + toks.length - 1; end = W[Math.min(cursor, W.length - 1)].end; break; }
    }
    if (start == null) { start = est; end = est + toks.length / (2.5 * energy); }
    est = end + 0.35;
    const kind = beatKind(text, i, n), word = stressWord(text), scrib = pickScribble(text, kind, word);
    let wordAt = start + 0.4;
    if (W.length) { const wk = word.toLowerCase().replace(/[^a-z0-9']/g, ''); const hit = W.find(w => w.k === wk && w.start >= start - 0.01); if (hit) wordAt = hit.start; }
    else { const idx = text.split(/\s+/).indexOf(word); if (idx >= 0) wordAt = start + idx / (2.5 * energy); }
    return { i, text, kind, start: +(start + voiceAt).toFixed(2), end: +(end + voiceAt).toFixed(2), pose: pickPose(text, kind),
      stress: { word, at: +(wordAt + voiceAt).toFixed(2) }, scribble: { ...scrib, at: +(wordAt + voiceAt - 0.05).toFixed(2) } };
  });

  const history = [];
  beats.forEach((b, i) => {
    if (!i) return;
    const forced = o.force?.transitions?.[i];
    const tr = forced ? { name: forced, why: 'forced' } : pickTransition(beats[i - 1], b, i, history, energy);
    history.push(tr.name);
    const gap = (beats[i - 1].end + b.start) / 2;          // cut in the breath between beats, never mid-word
    b.transitionIn = { name: tr.name, at: +gap.toFixed(2), dur: +(DUR[tr.name] / Math.sqrt(energy)).toFixed(2), why: tr.why };
  });

  // sound: one cue per visible event, gains from reference/sound.md
  const cues = [];
  const r = rng(hash(script));
  cues.push({ t: 0, sfx: 'pen', gain: -16, why: 'opener texture' });
  beats.forEach(b => {
    if (b.transitionIn) cues.push({ t: +(b.transitionIn.at - b.transitionIn.dur / 2).toFixed(2), sfx: SFX[b.transitionIn.name], gain: b.transitionIn.name === 'cut' ? -14 : -11 });
    if (b.i) cues.push({ t: +(b.start + 0.05).toFixed(2), sfx: 'pop', gain: -13, rate: +(0.95 + r() * 0.15).toFixed(2), why: `${b.pose} pose` });
    cues.push({ t: b.scribble.at, sfx: SCRIB_SFX[b.scribble.kind] ?? 'pen', gain: -12 });
  });
  cues.sort((a, b) => a.t - b.t);

  const duration = Math.ceil((beats[n - 1].end + 2.2) * 2) / 2;  // hold the end card ~2 s
  return {
    hook: { text: texts[0], ...hook }, opener: { name: opener, why: `fits a ${hook.family} hook` }, set: where,
    tone: o.tone ?? null, energy, duration, beats, cues,
    notes: [
      beats.length > 7 && 'More than 7 beats: consider cutting one; reels lose people on long middles.',
      beats[0].end - beats[0].start > 3.5 && 'The hook runs past 3.5 s. Shorten it.',
      !beats.some(b => b.kind === 'cta') && 'No call to action detected. End on one action.',
      duration > 40 && `Runs ${duration}s. Bramwell reels land best at 20–35 s.`,
    ].filter(Boolean),
  };
}

/** Which beat is on screen at t (switches at each transition's midpoint). */
export function beatAt(plan, t) {
  let cur = plan.beats[0];
  for (const b of plan.beats) if (b.transitionIn && t >= b.transitionIn.at) cur = b;
  return cur;
}
