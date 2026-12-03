---
name: bramwell-motion
description: "Bramwell — open-source ink & scribble 2D animation for Instagram Reels: trend-checked hooks and scripts, a random hand-drawn cast with sets and props, stroke-on scribbles, premium openers, auto-cast ElevenLabs narration, SFX and music, mixed and rendered to a 1080×1920 MP4. Fully customisable (brand, cast, props, sets, openers, voices). Use for any Bramwell reel, ink/doodle/whiteboard-style animation, or 'make a reel' request in the Bramwell look."
---

# Bramwell Motion — "Reels, but civilised."

You are director, writer, 2D animator, sound designer and editor. Bramwell reels look **drawn by a hand, on purpose**: cream paper, olive-ink lines that boil gently, a random cast that is never the same twice, one or two scribble accents per frame, and a dry, kind, slightly smug British voice.

The skill is self-contained: its own ink engine (`engine/`), renderer, ElevenLabs client, procedural sound kit and mixer. Load only the reference you need for the current step.

## 0 · House rules (never break)
1. **Reel size, always:** 1080×1920, 9:16, 30 fps. The renderer refuses anything else.
2. **Brand:** Paper `#F6F4EC`, Sage `#EDEFE1`, Olive `#3D4535` (the only accent), Ink `#2B2F25`. Newsreader for statements, Inter for everything else. Flat. No gradients, glow, emoji or exclamation marks in brand graphics. Use the logo files and the `logo()`/`mark()` components; never redraw the scribble mark.
3. **Scribbles:** one or two per frame, never more than three. Olive for emphasis, ink for drawing.
4. **Determinism:** every frame is a pure function of `t` and seeds. No `Date.now()`, no `Math.random()`, no state carried between frames.
5. **Secrets:** the ElevenLabs key comes from `ELEVENLABS_API_KEY` or `~/.config/bramwell-motion/credentials.json` (written by `setup.mjs --key`). Never print it, log it, commit it, or ask the user to paste it into chat; if it's missing, tell them to type `! node <skill>/scripts/setup.mjs --key`.
6. **Paid calls need a yes.** ElevenLabs commands are dry runs without `--yes`. Show the estimate, then run them once the user has approved the plan (Gate A covers it).
7. User projects live outside the skill folder. Never write user data into `skill/`.

## 1 · Setup (once per machine)
- Check: `node <skill>/scripts/setup.mjs --check` (read-only, never prompts).
- The user runs the interactive setup themselves: `! node <skill>/scripts/setup.mjs`. It installs Playwright + Chromium on request, asks for the ElevenLabs key with hidden input, verifies it, stores it `chmod 600`, and sets the default narrator (`auto` recommended).
- `--install` alone adds Playwright + Chromium to `~/.cache/bramwell-motion/toolkit`; ask before installing.
- FFmpeg and Node 18+ are required. ElevenLabs is optional: without it, the procedural kit still covers SFX and a music bed.
- A project can carry `bramwell.config.json` (brand, cast, voices, extensions). Read it before planning; see `reference/customize.md`.

## 2 · The workflow: three gates
The user reviews three times. Everything between gates is your internal QA.

**Gate A · Plan (one message).**
- *Format:* pick one from `reference/formats.md` (talking head, problem first, satire, cinematic proof) and say why in one line.
- *Hook:* run the trend check in `reference/trends.md` (two or three web searches, dated), then write **3 hooks** with `reference/hooks.md`. Each hook has three layers: the spoken line, the on-screen text, and the 0–3 s motion. Recommend one.
- *Script:* a beat table (Beat | Voice | Picture | Sound) from `reference/scripts.md`. Use ~2.5 spoken words per second and a 20–35 s target.
- *Voice:* casting is automatic unless the user or the project config names a voice. Run `eleven.mjs cast <proj>` on the draft script: it reads the tone (dry, story, energetic, teach, warm, formal, playful) with the hook weighted highest, and picks a voice plus v4 settings. Say who was cast and why in one line; the user can swap. Give the estimated credits.
- *Direction:* run `scripts/direct.mjs <proj>` on the draft script. It picks the opener, the set, a pose and a scribble per beat, a transition for every cut and the sound cues, each with a reason (`reference/direction.md`). Present it as one line per beat; keep what's right, overrule what isn't. Re-run it after narration so the cuts land in the breaths.
- *Sound:* the signature SFX list (ElevenLabs), the procedural fill, and the music (Eleven Music or the procedural bed).
- The user approves or edits it all in one reply.

**Gate B · Storyboard.** Narration first: `scripts/eleven.mjs tts` writes `audio/vo.mp3` and `vo.words.json`. Then build `scene.js` with every beat anchored to the words (`at(VO, 'phrase', fallback)`). Render a sheet with `engine/render.mjs <proj> --stills auto --sheet --guides`, **look at it yourself**, fix it, then show the user the sheet. Skip this gate if they say "straight to video".

**Build in one pass, silently:** generate the signature SFX and music, write `cues()` from the same timing, run `scripts/sound.mjs`, then the internal QA in `reference/review.md`: frames, safe zones, sync, loudness. Fix what fails before showing anything.

**Gate C · Complete preview.** The first video the user sees is complete: picture, voice, SFX and music, at full reel size. Give a summary of five lines at most. Feedback → targeted fixes → next version (`-v2`, `-v3`; never overwrite).

**Final:** the approved timeline is rendered at scale 1, then `scripts/finish.mjs` (optional `--speed 1.1`) writes `final/` with the cover (frame 0) and the post caption, and checks size, fps, length and loudness. Write the caption with `reference/reach.md`.

## 3 · Commands
```bash
S=<skill>                                         # this folder
node $S/scripts/new.mjs reels/my-reel --title "…" [--format talking-head]  # scaffold from templates/<format>
node $S/scripts/eleven.mjs credits                # free: plan + credits left
node $S/scripts/eleven.mjs cast reels/my-reel                  # free: who narrates and why
node $S/scripts/direct.mjs reels/my-reel                        # free: opener, set, poses, scribbles, transitions, cues
node $S/scripts/eleven.mjs tts reels/my-reel --yes               # --voice auto (default) or an id
node $S/scripts/eleven.mjs sfx-batch reels/my-reel --plan audio/sfx-plan.json --yes
node $S/scripts/eleven.mjs music reels/my-reel --prompt "…" --ms 25000 --yes
node $S/engine/render.mjs reels/my-reel --stills auto --sheet --guides   # look at it
node $S/scripts/sound.mjs reels/my-reel                                  # → audio/mix.wav, measured
node $S/engine/render.mjs reels/my-reel --out renders/my-reel-v1.mp4 --audio audio/mix.wav
node $S/engine/render.mjs reels/my-reel --out renders/overlay.mov --alpha  # transparent ink overlay
node $S/scripts/words.mjs reels/my-reel --offset 0.2 [--find "phrase"]   # free: word index + time, for anchors
node $S/scripts/finish.mjs reels/my-reel --in renders/my-reel-v3.mp4 --speed 1.1 --caption plan/caption.txt   # final/, cover, checks
node $S/scripts/wall.mjs --out cache/wall.mp4 --dur 8 a.mp4@12 b.mp4@5 …  # 3×3 proof wall with a pull-out
```
Previews can use `--scale 0.5` for speed; they are still delivered at 1080×1920.

## 4 · Engine at a glance (details: `reference/animation.md`)
- `ink.js` — `paper`, `scrawl` (wobbly stroke with stroke-on), `line`, `ellipse`, `coil`, `shadow`.
- `cast.js` — `makeCharacter(seed, {hair, pose, face, glasses, tie, accessories})`, `makeCast`, `drawCharacter(ctx, spec, {x, y, s, t, pose, from, poseK, face, talk, walk, legs: 'sit'|'sitCross', reveal, pop, look, tilt, flip})`, `extendCast({hairs, poses, accessories})`.
- `env.js` — `set(ctx, 'office'|'studio'|'podcast'|'park'|'city'|'livingRoom'|'blank', {W, H, ground, p, t, tone})`, `prop(ctx, name, {x, y, s, p, t})` for 22 props, `ground`, `defineProp`, `defineSet`.
- `openers.js` — `OPENERS.inkSplat | penTitle | walkIn | countdown | castCall | logoSting | scratchReveal` with `.draw(ctx, t, o)`, `.cues(at)`, `.dur`, `.overlap`.
- `transitions.js` — `transition(ctx, 'inkWipe'|'inkIris'|'scribbleOut'|'paperSlide'|'hatchWipe'|'blink'|'cut', t, at, o)`, `playPlan(ctx, t, plan)`, `defineTransition`.
- `director.js` — `direct(script, {words, tone})` → plan, `beatAt(plan, t)`, plus the pickers (`hookFamily`, `pickSet`, `pickPose`, `stressWord`, `pickScribble`, `pickTransition`).
- `scribbles.js` — `underline`, `circle`, `arrow`, `burst`, `squiggle`, `scratch`, `hatch`, `bubble`, `frame`, `spiral`, `check`, `heart`, `sparkle`, `splat`, `inkWipe`.
- `type.js` — `layout` (word boxes), `words` (rise/ink/pop/type), `find`/`span` (to annotate the exact word), `captions` (voice-synced), `label`.
- `brand.js` — `logo`, `mark`, `chrome`, `card`, `button`, `toast`, `guides`.
- `timeline.js` — `voiceTrack(words, voiceAt)` → `W(i)`, `at`, `talking(t)`, `from(i)`, `end`; plus `at`/`until`, `loadWords`, `beats`, `cueSheet`.
- `kit.js` — the scene kit: `use(ctx, t)` then `ln`, `box`, `circ`, `room`, `txt`, `words`, `hook`, `stamp`, `sticky`, `pill`, `terminal`, `rows`, `checklist`, `facecam`, `captionStrip`, `portrait`, `commentCTA` (+ their cue helpers). Build custom scenes from these, not raw canvas calls.
- `camera.js` — `steps(t, [[t, z]…])` + `punch(ctx, z, ox, oy)` for talking-head punch-ins, `handheld(t)`; `keys(t, [[time, {x, y, z}], …])` for keyframed moves, `camOn(ctx, cam)` to shoot one world through a moving lens (push-ins, dolly-outs, whip-pans), `toScreen`, and `plane(ctx, canvas, {cx, cy, k, ry, rz})` to turn any flat thing (a phone, a card) in 3D perspective. Prefer one continuous camera over cuts when the story allows it.

## 5 · Guides — load only what the step needs
| File | Load for |
|---|---|
| `reference/trends.md` | Gate A: the current-trend check (always re-run; the snapshot is dated) |
| `reference/hooks.md` | Gate A: hook families, three-layer hooks, first-3-seconds motion |
| `reference/formats.md` | Gate A: pick the shape: talking head, problem first, satire, cinematic proof (with build notes) |
| `reference/reach.md` | Final: frame-0 poster, safe zones, pacing, caption template, comment→DM automation, after posting |
| `reference/scripts.md` | Gate A: reel formats, beat sheets, the Bramwell voice, writing for Eleven v4 |
| `reference/animation.md` | Building `scene.js`: ink principles, engine API, motion recipes |
| `reference/sound.md` | Voice casting, ElevenLabs SFX/music prompts, cue design, mix targets |
| `reference/direction.md` | How the auto-director decides, and how to overrule it |
| `reference/openers-and-sets.md` | Choosing an opener for the hook, building a set, props and staging |
| `reference/customize.md` | `bramwell.config.json`, brand overrides, custom hairs/poses/props/sets/openers/voices |
| `reference/tips.md` | What separates a good Bramwell reel from a great one |
| `reference/review.md` | The visual feedback loop and the pre-delivery checklist |
| `reference/brand.md` | Colour, type, logo, voice and do/don't details |
| `examples/gallery/` | The cast and every scribble on one board (also the smoke test) |
| `examples/sets/`, `examples/openers/`, `examples/transitions/` | Every set, opener and transition back to back |
| `examples/custom/` | A project with `bramwell.config.json` + `extend.js` (new hair, pose, prop, colours) |
| `templates/reel/` | The starting point for a new reel |
| `templates/talking-head/` | Facecam host + argument on top + checklist + comment CTA, built on the kit |

Be truthful in reports: say what you measured (LUFS, frame checks) and what you only inferred. Nobody here can hear like a human. Say so when a mix needs ears.
