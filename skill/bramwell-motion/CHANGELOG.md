# Changelog

## 1.2.0 — 2026-12-01
- **Camera:** `camera.js` with keyframed moves (`keys`), a world camera (`camOn`, `toScreen`) for push-ins, dolly-outs and whip-pans, and `plane()` to turn any canvas in 3D perspective (phones, cards, posters). Smoke test in `examples/camera`.

## 1.1.1 — 2026-12-01
- **Cast:** seated legs: `legs: 'sit'` and `'sitCross'` (one leg crossed over the other) for sofa and bench scenes.
- **Director:** reads real voice timings from `vo.words.json` (it was silently falling back to estimates), scratches out dismissed words ("not even an *animator*"), keeps the CTA's house wipe.

## 1.1.0 — 2026-12-01
Open, customisable, bigger.
- **Setup:** interactive `setup.mjs` with a hidden, verified ElevenLabs key prompt, stored `chmod 600` in `~/.config/bramwell-motion/`; default narrator; `--check` for CI.
- **Voice casting:** `eleven.mjs cast` and `tts --voice auto` read the script's tone (hook weighted) and cast from a verified catalogue of 14 ElevenLabs voices with tuned v4 settings.
- **Environments:** `env.js` with 22 ink props and 7 sets (office, studio, podcast, park, city, livingRoom, blank), soft-ink staging, `defineProp`/`defineSet`.
- **Openers:** `openers.js` with 7 premium intros (inkSplat, penTitle, walkIn, countdown, castCall, logoSting, scratchReveal), each with its own sound cues.
- **Cast:** accessories (headphones, beret, bowtie, scarf, mustache, earring) and `extendCast` for new hairs, poses and accessories.
- **Customisation:** per-project `bramwell.config.json` (palette, fonts, allow-lists, voices) and `extend.js`; machine-wide user defaults.
- **Auto-direction:** `direct.mjs` + `director.js` read the script (and the voice timings) and pick the opener, set, poses, stressed-word scribbles, a transition per cut and the sound cues, each with a reason. Overrides via `direction` in `bramwell.config.json`.
- **Transitions:** `transitions.js` with inkWipe, inkIris, scribbleOut, paperSlide, hatchWipe, blink and cut; `playPlan` plays a director plan.
- **Docs:** direction, openers-and-sets, customize and tips references; examples for sets, openers and a custom project.


## 1.0.0 — 2026-12-01
First release.
- Ink engine: seeded wobbly lines with line boil, stroke-on, pressure, paper grain.
- Cast: animatable port of the brand character generator (hair, faces, poses, blink, talk, wave, walk, reveal, pop).
- Scribble language: 15 stroke-on annotations plus ink wipe and splat transitions.
- Typography: word-box layout, four reveal modes, voice-synced captions; brand components from the official logo paths.
- Renderer: Playwright + FFmpeg stills, contact sheets with safe-zone guides, previews, finals, alpha overlays. Always 1080×1920.
- Sound: ElevenLabs Eleven v4 TTS with timestamps, sound-generation, Eleven Music; offline procedural kit; one-timeline mixer with ducking and loudness measurement.
- Docs: trend protocol, hooks, scripts, animation, sound, review loop, brand. Five-beat reel template.

Tested on: Linux, Node 20, FFmpeg 8, Playwright 1.61 (Chromium), ElevenLabs Starter plan.
