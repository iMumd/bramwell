// Bramwell Motion — where settings and secrets live.
//
//   ~/.config/bramwell-motion/credentials.json   { "elevenlabs_api_key": "…" }   (mode 600)
//   ~/.config/bramwell-motion/config.json        user defaults (voice, model, music…)
//   <project>/bramwell.config.json               per-project overrides (brand, cast, voice…)
//
// Resolution order for the ElevenLabs key: ELEVENLABS_API_KEY env → credentials file.
// The key is never printed, logged or written anywhere else.
import { readFileSync, writeFileSync, mkdirSync, existsSync, chmodSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const CONFIG_DIR = process.env.BRAMWELL_CONFIG_DIR || path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'bramwell-motion');
export const CREDENTIALS = path.join(CONFIG_DIR, 'credentials.json');
export const USER_CONFIG = path.join(CONFIG_DIR, 'config.json');

const readJSON = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };

export function elevenKey() {
  if (process.env.ELEVENLABS_API_KEY) return { key: process.env.ELEVENLABS_API_KEY, source: 'env' };
  const c = readJSON(CREDENTIALS);
  if (c?.elevenlabs_api_key) return { key: c.elevenlabs_api_key, source: 'file' };
  return { key: null, source: null };
}

export function saveElevenKey(key) {
  mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
  const prev = readJSON(CREDENTIALS) || {};
  writeFileSync(CREDENTIALS, JSON.stringify({ ...prev, elevenlabs_api_key: key }, null, 2), { mode: 0o600 });
  chmodSync(CREDENTIALS, 0o600);
}

export const DEFAULTS = {
  voice: 'auto',                 // 'auto' = cast per script (voices.json), or a voice id
  model: 'eleven_v4',
  format: 'mp3_44100_128',       // works on every plan
  music: 'eleven',               // 'eleven' | 'procedural' | 'none'
  sfx: 'mixed',                  // 'mixed' (signature SFX via ElevenLabs + procedural kit) | 'procedural'
  loudness: -14,
};

export function userConfig() { return { ...DEFAULTS, ...(readJSON(USER_CONFIG) || {}) }; }
export function saveUserConfig(patch) {
  mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
  writeFileSync(USER_CONFIG, JSON.stringify({ ...(readJSON(USER_CONFIG) || {}), ...patch }, null, 2));
}

/** Project config merged over user defaults. */
export function projectConfig(project) {
  const f = path.join(project, 'bramwell.config.json');
  const p = existsSync(f) ? readJSON(f) || {} : {};
  return { ...userConfig(), ...p.audio, project: p };
}
