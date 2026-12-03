// Bramwell Motion — timeline helpers. One source of timing for picture,
// captions and sound cues.

/** Sequential beats: beats([['hook', 2.4], ['turn', 3]]) → { hook:{start,end,dur}, …, total } */
export function beats(list, start = 0) {
  const out = {}; let t = start;
  for (const [id, dur] of list) { out[id] = { start: t, end: t + dur, dur }; t += dur; }
  out.total = t;
  return out;
}

const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, '').trim();

/**
 * Time (s) the narration starts saying `phrase` (first match after `after`).
 * words = [{w,start,end}] from audio/vo.words.json. Returns `fallback`
 * when there is no narration yet, so scenes work before the voice exists.
 */
export function at(words, phrase, fallback = null, after = 0) {
  if (!words?.length) return fallback;
  const target = norm(phrase).split(/\s+/);
  for (let i = 0; i < words.length; i++) {
    if (words[i].start < after) continue;
    let ok = true;
    for (let k = 0; k < target.length; k++) if (norm(words[i + k]?.w || '') !== target[k]) { ok = false; break; }
    if (ok) return words[i].start;
  }
  return fallback;
}
/** End time of a phrase (last word's end). */
export function until(words, phrase, fallback = null) {
  if (!words?.length) return fallback;
  const n = norm(phrase).split(/\s+/).length, s = at(words, phrase);
  if (s === null) return fallback;
  const i = words.findIndex(w => w.start === s);
  return words[i + n - 1]?.end ?? fallback;
}

/** Load narration words inside a scene's init(); [] if not generated yet. */
export async function loadWords(url = '/p/audio/vo.words.json') {
  try { const r = await fetch(url); return r.ok ? await r.json() : []; } catch { return []; }
}

/**
 * Cue sheet builder. Scenes call cue(t, 'pop', {gain:-8}) while describing
 * the timeline and export cues() → sheet.list. Same numbers drive motion.
 */
export function cueSheet() {
  const list = [];
  const cue = (t, sfx, o = {}) => { if (Number.isFinite(t)) list.push({ t: +t.toFixed(3), sfx, ...o }); return t; };
  return { cue, list };
}

/**
 * Voice track: the narration words shifted onto the reel's clock, with the
 * helpers every talking scene needs. `offset` = sound.voiceAt.
 *   const V = voiceTrack(await loadWords(), sound.voiceAt);
 *   V.W(5)                      → start of the 6th spoken word (fallback if missing)
 *   V.at('here is the fix', 9)  → start of a phrase
 *   V.talking(t)                → true while a word is being said (drive `talk`)
 *   V.from(5)                   → words from index 5 on (for captions)
 *   V.end                       → end of the last word
 * Index words with `node <skill>/scripts/words.mjs <proj>` (prints i · time · word).
 */
export function voiceTrack(words = [], offset = 0) {
  const VO = words.map(w => ({ ...w, start: w.start + offset, end: w.end + offset }));
  return {
    VO,
    W: (i, fallback = 0) => VO[i]?.start ?? fallback,
    E: (i, fallback = 0) => VO[i]?.end ?? fallback,
    at: (phrase, fallback = null, after = 0) => at(VO, phrase, fallback, after),
    until: (phrase, fallback = null) => until(VO, phrase, fallback),
    talking: (t, pad = 0.02) => VO.some(w => t >= w.start - pad && t <= w.end + pad),
    from: (i, to) => VO.slice(i, to),
    end: VO.at(-1)?.end ?? null,
  };
}
