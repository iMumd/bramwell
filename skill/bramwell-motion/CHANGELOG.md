# Changelog

## 1.0.0 — 2026-12-01
First public release.

- **Ink engine:** seeded wobbly lines with line boil, stroke-on, pressure and paper grain. Every frame is a pure function of time.
- **Cast:** generated characters (8 hairstyles, 4 faces, 10 poses, 6 accessories) that blink, talk, wave, walk, sit and draw themselves on. `extendCast` adds your own.
- **Sets & props:** 7 ink sets (office, studio, podcast, park, city, living room, blank) and 22 props; `defineProp` / `defineSet`.
- **Openers:** inkSplat, penTitle, walkIn, countdown, castCall, logoSting and scratchReveal, each with its own sound cues.
- **Transitions:** inkWipe, inkIris, scribbleOut, paperSlide, hatchWipe, blink and cut.
- **Camera:** keyframed moves, a world camera for push-ins, dolly-outs and whip-pans, and 3D perspective planes for phones and cards.
- **Auto-direction:** `direct.mjs` reads the script and the voice timings and picks the opener, set, poses, scribbles, a transition per cut and the sound cues, each with a reason.
- **Scribbles & type:** 15 stroke-on annotations, word-box layout, four reveal modes and voice-synced captions.
- **Voice & sound:** narrator cast from the script's tone (14 ElevenLabs voices), Eleven v4 with word timings, sound effects, Eleven Music and an offline procedural kit; one-timeline mix at −14 LUFS / −1.5 dBTP.
- **Setup:** `setup.mjs` checks the toolchain and stores the ElevenLabs key with hidden input, `chmod 600`.
- **Make it yours:** `bramwell.config.json` for palette, fonts, voices and direction overrides; `extend.js` for new hairs, poses, props, sets and openers.
- **Renderer:** Playwright + FFmpeg stills, contact sheets with safe-zone guides, previews, finals and alpha overlays. Always 1080×1920.

Tested on Linux, Node 20, FFmpeg 8, Playwright (Chromium) and the ElevenLabs Starter plan.
