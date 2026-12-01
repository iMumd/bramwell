# Customise Bramwell

Everything is open source (MIT) and meant to be bent. There are three layers, from lightest to deepest:

## 1 · Per project: `bramwell.config.json`
Put it in the reel's folder (next to `scene.js`). The stage loads it before the scene, so every module sees it.
```json
{
  "brand": {
    "colors": { "olive": "#1F3A5F", "paper": "#FBF7F0", "sage": "#EAF0F6" },
    "fonts": { "display": "Fraunces", "text": "Inter",
               "files": [{ "family": "Fraunces", "src": "fonts/Fraunces.ttf" }] }
  },
  "cast": { "hairs": ["messy", "bun", "curly"], "poses": ["wave", "point", "salute"] },
  "extend": "extend.js",
  "audio": {
    "voice": "auto",
    "music": "eleven",
    "voices": [{ "id": "YOUR_VOICE_ID", "name": "Nadia", "accent": "Levantine", "gender": "female",
                 "description": "warm, quick", "tones": ["warm", "energetic"],
                 "settings": { "stability": 0.45, "similarity": 0.8, "style": 0.35, "speed": 1.0 } }]
  }
}
```
- `brand.colors` overrides any palette key (`paper sage olive ink muted line sageDeep moss blush white`) and can add new ones.
- `brand.fonts.files` are loaded from the project folder, and `display`/`text` switch every layout and caption.
- `cast.hairs`/`cast.poses` act as allow-lists for random casts. Explicit specs can still use anything.
- `audio.voices` adds voices to the casting pool. `audio.voice` pins one (`"auto"` lets the casting decide).

## 2 · Extensions: `extend.js`
Referenced by `"extend"`. It gets the whole engine and registers new parts:
```js
export default ({ extendCast, defineProp, defineSet, defineOpener, prop, ground, SH, C }) => {
  extendCast({
    hairs: { curly: ({ RAW, smooth, coil, r }) => [RAW(smooth(coil(100, 56, 30, 190, 350, 9, 6, r)))] },
    poses: { salute: [[SH, [86, 128], [80, 150]], [SH, [126, 94], [108, 58]]] },
    accessories: { crown: ({ F, C }) => [F(ctx => { /* draw in the 200×232 character space */ })] },
  });
  defineProp('cactus', () => [ { pts: [[-10, 0], [-10, -80], [10, -80], [10, 0]], closed: true, fill: C.sage } ]);
  defineSet('desert', (ctx, o) => { prop(ctx, 'cactus', { x: o.W * 0.8, y: o.ground, s: o.s, t: o.t, tone: o.tone, p: o.p }); ground(ctx, { ...o, y: o.ground }); });
};
```
Character space: head centre (100, 65), radius ≈ 32; shoulders (100, 110); hips (100, 166); feet at y 224. A pose is two arm chains `[shoulder, elbow, hand]`, screen-left arm first. Props use the same units with their origin on the floor.

Helpers handed to hair/accessory functions: `L(points, {w, color, noWobble})` (a wobbly stroke), `RAW(points)` (an already-smooth stroke), `F(ctx => …)` (free drawing), `smooth`, `coil`, `C`, `r` (seeded random).

## 3 · Fork the engine
Every module is a small, plain ES module with no build step: `core`, `ink`, `cast`, `env`, `scribbles`, `type`, `brand`, `openers`, `timeline`. Change anything. Keep the rules that make it Bramwell: frames are pure functions of `t`, lines boil on twos, and nothing is random without a seed.

## User defaults (machine-wide)
`~/.config/bramwell-motion/config.json` (written by `setup.mjs`):
```json
{ "voice": "auto", "model": "eleven_v4", "format": "mp3_44100_128", "music": "eleven", "sfx": "mixed", "loudness": -14 }
```
Project config beats user config, and command flags beat both.
