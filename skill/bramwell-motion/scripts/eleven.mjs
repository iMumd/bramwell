#!/usr/bin/env node
// Bramwell Motion — ElevenLabs client (voice, sound effects, music).
//
// Free (read-only):
//   node eleven.mjs credits
//   node eleven.mjs voices [--search british]
//   node eleven.mjs cast  <project> [--script audio/script.txt] [--tone dry|story|energetic|teach|warm|formal|playful] [--gender female] [--accent British]
// Paid — dry run unless --yes (prints what it would send and the estimate):
//   node eleven.mjs tts   <project> --script audio/script.txt [--voice auto|<id>] [--model eleven_v4] [--out audio/vo] [--yes]
//                         --voice auto (default) casts a narrator from the script; see audio/voices.json
//   node eleven.mjs sfx   <project> --prompt "pen scratch on paper" --dur 1.2 --out audio/sfx/pen.mp3 [--yes]
//   node eleven.mjs sfx-batch <project> --plan audio/sfx-plan.json [--yes]     plan: [{ "name","prompt","dur" }]
//   node eleven.mjs music <project> --prompt "..." --ms 24000 [--out audio/music.mp3] [--yes]
//
// Output: --format mp3_44100_128 (default, all plans); 192 kbps / PCM need Creator+.
// The key comes from ELEVENLABS_API_KEY or ~/.config/bramwell-motion/credentials.json
// (written by `setup.mjs --key`). It is never printed or logged. Request
// receipts (no key) are saved next to outputs.
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { elevenKey, projectConfig } from './lib/config.mjs';
import { castVoice } from '../audio/cast-voice.mjs';

const API = 'https://api.elevenlabs.io';
const KEY = elevenKey().key;
const [cmd, ...rest] = process.argv.slice(2);
const flag = (k) => rest.includes('--' + k);
const opt = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1]; };
const project = path.resolve(rest[0] && !rest[0].startsWith('--') ? rest[0] : '.');
const P = (p) => path.resolve(project, p);

export const DEFAULT_VOICE = { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George — British, warm storyteller' };
export const DEFAULT_MODEL = 'eleven_v4';

function need() { if (!KEY) { console.error('No ElevenLabs key. Run: node scripts/setup.mjs --key   (or set ELEVENLABS_API_KEY). Never paste it into chat.'); process.exit(2); } }
async function api(method, p, body, { binary = false } = {}) {
  need();
  const res = await fetch(API + p, { method, headers: { 'xi-api-key': KEY, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) { const t = await res.text(); throw Error(`ElevenLabs ${res.status} on ${p}: ${t.slice(0, 400)}`); }
  return binary ? Buffer.from(await res.arrayBuffer()) : res.json();
}
const plan = (what, est, payload) => {
  console.log(`DRY RUN — ${what}\n  estimated cost: ${est}\n  payload: ${JSON.stringify(payload, null, 2).replace(/\n/g, '\n  ')}\nAdd --yes to spend credits.`);
};

/** Character alignment → words [{w,start,end}] (seconds). */
export function alignToWords(al) {
  const ch = al.characters, s = al.character_start_times_seconds, e = al.character_end_times_seconds, out = [];
  let cur = '', st = null, en = null;
  for (let i = 0; i < ch.length; i++) {
    if (/\s/.test(ch[i])) { if (cur) out.push({ w: cur, start: +st.toFixed(3), end: +en.toFixed(3) }); cur = ''; st = null; continue; }
    if (st === null) st = s[i];
    cur += ch[i]; en = e[i];
  }
  if (cur) out.push({ w: cur, start: +st.toFixed(3), end: +en.toFixed(3) });
  // strip delivery tags like [dry] that may come back in the alignment
  return out.filter(w => !/^\[.*\]$/.test(w.w));
}

const cmds = {
  async credits() {
    const d = await api('GET', '/v1/user/subscription');
    console.log(`tier: ${d.tier}\ncharacters used: ${d.character_count} / ${d.character_limit} (left ${d.character_limit - d.character_count})\nresets: ${d.next_character_count_reset_unix ? new Date(d.next_character_count_reset_unix * 1000).toISOString().slice(0, 10) : 'n/a'}`);
  },
  async voices() {
    const d = await api('GET', '/v1/voices'), q = (opt('search') || '').toLowerCase();
    for (const v of d.voices) {
      const l = v.labels || {}, line = `${v.voice_id}  ${v.name}  · ${[l.accent, l.gender, l.age, l.descriptive || l.description, l.use_case].filter(Boolean).join(' · ')}`;
      if (!q || line.toLowerCase().includes(q)) console.log(line);
    }
  },
  async cast() {
    const script = (await readFile(P(opt('script', 'audio/script.txt')), 'utf8')).trim();
    const cfg = projectConfig(project);
    const c = castVoice(script, { tone: opt('tone'), gender: opt('gender'), accent: opt('accent'), extra: cfg.voices });
    console.log(`voice: ${c.voice.name} (${c.voice.id}) — ${c.voice.accent}, ${c.voice.description}\ntone:  ${c.reason}\nsettings: ${JSON.stringify(c.settings)}\nranked: ${c.ranked.map(r => `${r.tone} ${r.score}`).join(' · ')}`);
    return c;
  },
  async tts() {
    const script = (await readFile(P(opt('script', 'audio/script.txt')), 'utf8')).trim();
    const cfg = projectConfig(project);
    let voice = opt('voice', cfg.voice || 'auto'), cast = null;
    if (voice === 'auto') { cast = castVoice(script, { tone: opt('tone'), gender: opt('gender'), accent: opt('accent'), extra: cfg.voices }); voice = cast.voice.id; console.log(`cast: ${cast.voice.name} — ${cast.reason}`); }
    const vs = cast?.settings || {};
    const model = opt('model', cfg.model || DEFAULT_MODEL), out = P(opt('out', 'audio/vo'));
    const body = {
      text: script, model_id: model,
      voice_settings: { stability: +opt('stability', vs.stability ?? 0.45), similarity_boost: +opt('similarity', vs.similarity ?? 0.8), style: +opt('style', vs.style ?? 0.3), use_speaker_boost: true, speed: +opt('speed', vs.speed ?? 1.0) },
    };
    if (!flag('yes')) return plan(`TTS ${script.length} chars, voice ${voice}, model ${model}`, `~${script.length} credits`, { ...body, text: script.slice(0, 160) + (script.length > 160 ? '…' : '') });
    const d = await api('POST', `/v1/text-to-speech/${voice}/with-timestamps?output_format=${opt('format', 'mp3_44100_128')}`, body);
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out + '.mp3', Buffer.from(d.audio_base64, 'base64'));
    const words = alignToWords(d.normalized_alignment || d.alignment);
    await writeFile(out + '.words.json', JSON.stringify(words, null, 1));
    await writeFile(out + '.request.json', JSON.stringify({ when: new Date().toISOString(), voice, cast: cast && { name: cast.voice.name, tone: cast.tone, reason: cast.reason }, model, voice_settings: body.voice_settings, chars: script.length }, null, 2));
    console.log(`✓ ${path.relative(process.cwd(), out)}.mp3  (${words.length} words, ${words.at(-1)?.end.toFixed(2)}s)\n✓ ${path.relative(process.cwd(), out)}.words.json`);
  },
  async sfx(job) {
    const j = job || { prompt: opt('prompt'), dur: opt('dur'), out: opt('out'), influence: opt('influence') };
    if (!j.prompt || !j.out) throw Error('sfx needs --prompt and --out');
    const body = { text: j.prompt, prompt_influence: +(j.influence ?? 0.55), ...(j.dur ? { duration_seconds: +j.dur } : {}) };
    const est = j.dur ? `~${Math.ceil(40 * j.dur)} credits` : '~200 credits (auto duration)';
    if (!flag('yes')) return plan(`SFX → ${j.out}`, est, body);
    const out = P(j.out);
    if (existsSync(out) && !flag('overwrite')) { console.log(`skip (exists): ${j.out}`); return; }
    const audio = await api('POST', `/v1/sound-generation?output_format=${opt('format', 'mp3_44100_128')}`, body, { binary: true });
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, audio);
    await writeFile(out + '.json', JSON.stringify({ source: 'ElevenLabs sound-generation', when: new Date().toISOString(), ...body }, null, 2));
    console.log(`✓ ${j.out}`);
  },
  async 'sfx-batch'() {
    const jobs = JSON.parse(await readFile(P(opt('plan', 'audio/sfx-plan.json')), 'utf8'));
    let total = 0; for (const j of jobs) total += j.dur ? 40 * j.dur : 200;
    console.log(`${jobs.length} sound effects, estimated ~${Math.ceil(total)} credits`);
    for (const j of jobs) await cmds.sfx({ ...j, out: j.out || `audio/sfx/${j.name}.mp3` });
  },
  async music() {
    const body = { prompt: opt('prompt'), music_length_ms: +opt('ms', 24000) };
    if (!body.prompt) throw Error('music needs --prompt');
    if (!flag('yes')) return plan('Eleven Music', 'plan-dependent (check your dashboard)', body);
    const audio = await api('POST', `/v1/music?output_format=${opt('format', 'mp3_44100_128')}`, body, { binary: true });
    const out = P(opt('out', 'audio/music.mp3'));
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, audio);
    await writeFile(out + '.json', JSON.stringify({ source: 'ElevenLabs music', when: new Date().toISOString(), ...body }, null, 2));
    console.log(`✓ ${path.relative(process.cwd(), out)}`);
  },
};

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!cmds[cmd]) { console.log('commands: ' + Object.keys(cmds).join(', ')); process.exit(1); }
  cmds[cmd]().catch(e => { console.error(String(e.message || e).replace(KEY || '\u0000', '[key]')); process.exit(1); });
}
