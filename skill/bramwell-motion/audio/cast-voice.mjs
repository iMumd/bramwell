// Bramwell Motion — automatic voice casting.
// Reads the script (hook first, it weighs double), scores it against each
// tone's keywords and punctuation, then picks a voice for the winning tone.
// The pick is "improvised" but reproducible: the same script always gets the
// same voice, a different script may get a different one from the same pool.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CATALOGUE = JSON.parse(readFileSync(path.join(HERE, 'voices.json'), 'utf8'));

const fnv = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Score tones for a script. Returns [{tone, score}] sorted high → low. */
export function readTone(script, catalogue = CATALOGUE) {
  const text = script.toLowerCase(), [hook = ''] = text.split(/\n\s*\n|(?<=[.?!])\s/);
  const score = {};
  for (const [tone, { keywords }] of Object.entries(catalogue.tones)) {
    let s = 0;
    for (const k of keywords) {
      const re = new RegExp(k === '!' ? '!' : `\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
      s += (text.match(re) || []).length + 2 * (hook.match(re) || []).length; // the hook weighs triple overall
    }
    score[tone] = s;
  }
  const q = (text.match(/\?/g) || []).length, ex = (text.match(/!/g) || []).length, ell = (text.match(/\.\.\./g) || []).length;
  const words = text.split(/\s+/).filter(Boolean), avg = words.reduce((a, w) => a + w.length, 0) / Math.max(1, words.length);
  score.dry += ell * 1.5 + (q && !ex ? 1 : 0);
  score.energetic += ex * 1.5 + (avg < 4.3 ? 1 : 0);
  score.teach += /\b(1|2|3|one|two|three|first|second|third)\b/.test(text) ? 1 : 0;
  return Object.entries(score).map(([tone, s]) => ({ tone, score: +s.toFixed(2) })).sort((a, b) => b.score - a.score);
}

/**
 * Cast a narrator.
 * o: { tone (force), gender ('male'|'female'|'any'), accent ('British'…), exclude: [ids], extra: [voices] }
 */
export function castVoice(script, o = {}) {
  const cat = { ...CATALOGUE, voices: [...CATALOGUE.voices, ...(o.extra || [])] };
  const ranked = readTone(script, cat);
  const tone = o.tone || (ranked[0].score > 0 ? ranked[0].tone : 'dry'); // no signal → house voice
  let pool = cat.voices.filter(v => v.tones.includes(tone) && !(o.exclude || []).includes(v.id));
  const narrow = (f) => { const n = pool.filter(f); if (n.length) pool = n; };
  if (o.gender && o.gender !== 'any') narrow(v => v.gender === o.gender);
  if (o.accent) narrow(v => v.accent.toLowerCase() === o.accent.toLowerCase());
  if (!pool.length) pool = cat.voices.filter(v => v.tones.includes(tone));
  // primary-tone voices first, then a stable hash of the script picks within the top two
  pool.sort((a, b) => (a.tones[0] === tone ? 0 : 1) - (b.tones[0] === tone ? 0 : 1));
  const top = pool.slice(0, Math.min(2, pool.length)), voice = top[fnv(script) % top.length];
  return {
    voice, tone, ranked,
    reason: `${cat.tones[tone].label}${ranked[0].score > 0 ? ` (signals: ${ranked.filter(r => r.score > 0).slice(0, 3).map(r => `${r.tone} ${r.score}`).join(', ')})` : ' (no strong signal, house voice)'}`,
    settings: voice.settings,
  };
}
