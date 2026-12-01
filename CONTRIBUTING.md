# Contributing to Bramwell

Thanks for helping. Bramwell is plain ES modules and Node scripts, with no build step.

## Run it locally
```bash
node skill/bramwell-motion/scripts/setup.mjs            # checks, offers to install, asks for the ElevenLabs key
node skill/bramwell-motion/engine/render.mjs skill/bramwell-motion/examples/gallery --stills auto --sheet
```
Smoke tests are the example projects: `examples/gallery`, `examples/sets`, `examples/openers`, `examples/custom`. Render their sheets before and after your change and compare them.

## What makes a good contribution
- **New props, sets, openers, hairs, poses, accessories.** Follow the unit spaces in `reference/customize.md`, draw in ink with `scrawl`, and make sure it boils (pass `t`) and reveals (pass `p`).
- **Voices.** Add to `audio/voices.json` with tones and settings you've actually listened to.
- **Docs and tips** from real reels you've made.

## Rules
- Every frame is a pure function of `t`. No `Math.random()` or `Date.now()` in the engine.
- Reel size stays 1080×1920.
- Never commit keys, `.env` files or generated audio/video beyond the examples.
- Keep the brand: one accent colour, flat, no gradients or emoji in graphics.
- Small, focused pull requests with a before/after contact sheet.

## License
By contributing, you agree that your code is released under the MIT License.
