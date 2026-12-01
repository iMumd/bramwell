#!/usr/bin/env node
// Bramwell Motion — sound mixer.
//   node sound.mjs <project> [--out audio/mix.wav] [--no-music] [--lufs -14]
//
// Reads the scene's own cues (via render.mjs --cues), so picture and sound
// share one timeline. Source order per cue name:
//   1. <project>/audio/sfx/<name>.(wav|mp3|ogg)   — your library or ElevenLabs takes
//   2. procedural kit (audio/synth.mjs)          — always available, offline
// Voice: scene.sound.voice. Music: scene.sound.music = file | "procedural".
// Music is side-chain ducked under the voice. Master is loudness-normalised
// with FFmpeg (default −14 LUFS integrated, −1.5 dBTP) and measured.
import { spawn, spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR, render as synth, bed } from '../audio/synth.mjs';

const SKILL = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const argv = process.argv.slice(2);
const flag = (k) => argv.includes('--' + k);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const project = path.resolve(argv[0] && !argv[0].startsWith('--') ? argv[0] : '.');
const FF = process.env.BRAMWELL_FFMPEG || 'ffmpeg';
const P = (p) => path.resolve(project, p);
const db = (g) => Math.pow(10, (g || 0) / 20);

// 1) cues from the scene
const r = spawnSync(process.execPath, [path.join(SKILL, 'engine/render.mjs'), project, '--cues'], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status || 1);
const { meta, sound = {}, cues = [] } = JSON.parse(await readFile(P('cache/cues.json'), 'utf8'));
const dur = meta.duration, N = Math.ceil(dur * SR) + SR;
const L = new Float32Array(N), R = new Float32Array(N);

function decode(file) {
  const p = spawnSync(FF, ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(SR), 'pipe:1'], { maxBuffer: 1 << 30 });
  if (p.status !== 0) throw Error('decode failed: ' + file + '\n' + p.stderr);
  return new Float32Array(p.stdout.buffer, p.stdout.byteOffset, p.stdout.length / 4);
}
function place(x, at, gain = 0, pan = 0, rate = 1) {
  const g = db(gain), gl = g * Math.cos((pan + 1) * Math.PI / 4), gr = g * Math.sin((pan + 1) * Math.PI / 4), s0 = Math.round(at * SR);
  const n = Math.floor(x.length / rate);
  for (let i = 0; i < n; i++) {
    const j = s0 + i; if (j < 0 || j >= N) continue;
    const k = i * rate, k0 = Math.floor(k), f = k - k0, v = x[k0] * (1 - f) + (x[k0 + 1] || 0) * f;
    L[j] += v * gl; R[j] += v * gr;
  }
}

/** Library/AI takes vary wildly in level and lead-in: trim leading silence
 *  (transient lands on the cue) and peak-normalise to the procedural kit's level. */
function prepSfx(x, peak = 0.8) {
  let m = 0; for (const v of x) m = Math.max(m, Math.abs(v));
  if (m === 0) return x;
  let s = 0; while (s < x.length && Math.abs(x[s]) < m * 0.04) s++;
  s = Math.max(0, s - Math.round(0.004 * SR));
  const y = x.slice(s), k = peak / m;
  for (let i = 0; i < y.length; i++) y[i] *= k;
  return y;
}

// 2) voice
let voiceEnv = null;
if (sound.voice && existsSync(P(sound.voice))) {
  const v = decode(P(sound.voice));
  place(v, sound.voiceAt || 0, sound.voiceGain ?? 0, 0);
  // envelope for ducking (attack 25 ms, release 350 ms)
  voiceEnv = new Float32Array(N); let e = 0; const a = Math.exp(-1 / (0.025 * SR)), rel = Math.exp(-1 / (0.35 * SR)), off = Math.round((sound.voiceAt || 0) * SR);
  for (let i = 0; i < N; i++) { const s = Math.abs(v[i - off] || 0); e = s > e ? a * e + (1 - a) * s : rel * e + (1 - rel) * s; voiceEnv[i] = e; }
  console.log(`voice: ${sound.voice}`);
} else if (sound.voice) console.warn(`! voice file missing (${sound.voice}) — mixing without narration`);

// 3) music bed (ducked)
if (!flag('no-music') && sound.music) {
  const m = sound.music === 'procedural' ? bed({ dur, bpm: sound.bpm || 96, seed: sound.seed || 21 }) : decode(P(sound.music));
  const g = db(sound.musicGain ?? -20), duck = db(-(sound.duck ?? 9)), fadeOut = (sound.musicFadeOut ?? 1.5) * SR, stop = Math.min(N, Math.round(dur * SR));
  for (let i = 0; i < Math.min(m.length, stop); i++) {
    const d = voiceEnv ? 1 - (1 - duck) * Math.min(1, voiceEnv[i] * 14) : 1;
    const f = Math.min(1, (stop - i) / fadeOut, i / (0.3 * SR));
    L[i] += m[i] * g * d * f; R[i] += m[i] * g * d * f;
  }
  console.log(`music: ${sound.music} (${sound.musicGain ?? -20} dB, ducks ${sound.duck ?? 9} dB under voice)`);
}

// 4) sfx cues — library/ElevenLabs file first, then procedural
const cache = new Map(), used = {};
for (const c of cues) {
  const name = c.sfx, key = `${name}|${c.seed ?? ''}`;
  if (!cache.has(key)) {
    const f = ['wav', 'mp3', 'ogg', 'flac'].map(e => P(`audio/sfx/${name}.${e}`)).find(existsSync);
    cache.set(key, f ? prepSfx(decode(f)) : synth(name, { seed: c.seed ?? 1 }));
    used[name] = f ? path.relative(project, f) : 'procedural';
  }
  place(cache.get(key), c.t + (c.offset || 0), c.gain ?? -8, c.pan ?? 0, c.rate ?? 1);
}
console.log(`sfx: ${cues.length} cues · ` + Object.entries(used).map(([k, v]) => `${k}=${v}`).join(', '));

// 5) write raw float stereo, then loudness-normalise with FFmpeg
const raw = Buffer.alloc(Math.round(dur * SR) * 8);
for (let i = 0; i < raw.length / 8; i++) { raw.writeFloatLE(Math.tanh(L[i] * 0.9) / 0.9, i * 8); raw.writeFloatLE(Math.tanh(R[i] * 0.9) / 0.9, i * 8 + 4); }
await mkdir(P('cache'), { recursive: true });
await writeFile(P('cache/mix-raw.f32'), raw);
const out = P(opt('out', 'audio/mix.wav')), lufs = opt('lufs', '-14');
await mkdir(path.dirname(out), { recursive: true });
await new Promise((ok, no) => {
  const p = spawn(FF, ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', P('cache/mix-raw.f32'), '-af', `loudnorm=I=${lufs}:TP=-1.5:LRA=11`, '-ar', String(SR), '-c:a', 'pcm_s24le', out], { stdio: 'inherit' });
  p.on('close', c => (c === 0 ? ok() : no(Error('ffmpeg loudnorm failed'))));
});
const m = spawnSync(FF, ['-hide_banner', '-nostats', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const I = m.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop(), TP = m.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop();
console.log(`✓ ${path.relative(process.cwd(), out)} · ${dur}s · ${I || '?'} · true ${TP || '?'}`);
