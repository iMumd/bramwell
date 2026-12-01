// Bramwell Motion — project customisation (bramwell.config.json).
// Loaded by the stage before the scene, so every module sees the overrides.
//
// {
//   "brand":  { "colors": { "olive": "#1F3A5F", "paper": "#FBF7F0" },
//               "fonts":  { "display": "Fraunces", "text": "Inter",
//                           "files": [{ "family": "Fraunces", "src": "fonts/Fraunces.ttf" }] } },
//   "cast":   { "hairs": [...], "accessories": ["headphones"] },   // optional allow-lists
//   "extend": "extend.js",                                        // your own hairs / poses / props / sets / openers
//   "audio":  { "voice": "auto", "music": "eleven", "voices": [ … extra voices … ] }
// }
import { C } from './ink.js';
import { FONT } from './type.js';
import * as cast from './cast.js';
import * as env from './env.js';
import * as openers from './openers.js';

export const config = { brand: {}, cast: {}, audio: {} };

export async function applyConfig(cfg = {}, base = '/p/') {
  Object.assign(config, cfg);
  const colors = cfg.brand?.colors || {};
  for (const [k, v] of Object.entries(colors)) if (k in C || /^[a-z]+$/i.test(k)) C[k] = v;
  const fonts = cfg.brand?.fonts || {};
  for (const f of fonts.files || []) {
    const face = new FontFace(f.family, `url(${base}${f.src})`, f.descriptors || {});
    await face.load(); document.fonts.add(face);
  }
  if (fonts.display) FONT.display = fonts.display;
  if (fonts.text) FONT.text = fonts.text;
  if (cfg.cast?.hairs) cast.HAIRS.splice(0, cast.HAIRS.length, ...cfg.cast.hairs);
  if (cfg.cast?.poses) cast.POSES.splice(0, cast.POSES.length, ...cfg.cast.poses);
  if (cfg.extend) {
    const mod = await import(base + cfg.extend);
    await mod.default?.({ ...cast, ...env, ...openers, C, FONT });
  }
  return config;
}
