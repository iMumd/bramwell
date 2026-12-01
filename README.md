<p>
  <img src="docs/assets/logo.svg" alt="bramwell.me" height="44">
</p>

# Reels, but civilised.

Bramwell is an open-source ink & scribble 2D animation skill for Claude. Describe a reel; it researches the hook, writes the script, casts a narrator, draws the cast in a set, records the voice, adds the sound and hands you a 1080×1920 MP4. Every part of it can be customised.

<p><img src="docs/assets/reel-strip.png" alt="Frames from the opening reel" width="100%"></p>

---

### What's inside

| | |
|---|---|
| **Ink engine** | Wobbly hand-drawn lines that boil on twos, stroke-on reveals, squash-and-stretch, paper grain. Deterministic: every frame is a pure function of time. |
| **A cast, not a mascot** | Random characters: 8 hairstyles, 5 faces, 10 poses, 6 accessories. They blink, talk, wave, walk and draw themselves on. Nobody repeats. |
| **Sets & props** | 7 ink sets (office, studio, podcast, park, city, living room) and 22 props, drawn in soft ink so the cast pops. |
| **Openers** | 7 premium intros with their own sound cues: ink splat, pen title, walk-in, countdown, cast call, logo sting, scratch reveal. |
| **Scribble language** | Underline, circle, arrow, burst, squiggle, scratch-out, hatch, bubble, sketch frame, spiral, plus ink wipes and splats. |
| **Hooks & scripts** | A trend check every time, three-layer hooks scored on a rubric, five-beat scripts in the Bramwell voice. |
| **Voice, SFX, music** | Narration auto-cast from the script's tone (14 voices), Eleven v4 with word timings, AI sound effects, Eleven Music beds. An offline procedural kit fills the rest. |
| **Make it yours** | `bramwell.config.json` for palette, fonts and voices; `extend.js` for new hairs, poses, props, sets and openers. MIT licensed. |
| **Mix & delivery** | One timeline for picture and sound, music ducked under the voice, −14 LUFS / −1.5 dBTP. Always Reel size. |
| **Visual QA** | Contact sheets with Instagram safe-zone guides that Claude reviews and fixes before you see anything. |

### Install

Easiest: ask Claude Code *"Install the Bramwell skill from github.com/iMumd/bramwell"*. Or by hand, download the skill zip from the [latest release](https://github.com/iMumd/bramwell/releases/latest):

```bash
curl -L https://github.com/iMumd/bramwell/releases/latest/download/bramwell-motion.zip -o bramwell-motion.zip
unzip bramwell-motion.zip -d ~/.claude/skills/
node ~/.claude/skills/bramwell-motion/scripts/setup.mjs   # installs what's missing, asks for your ElevenLabs key
```

Needs Node 18+ and FFmpeg. ElevenLabs is optional: the key is entered with hidden input, verified and stored in `~/.config/bramwell-motion/` (chmod 600). `ELEVENLABS_API_KEY` works too.

### Make a reel

Ask Claude: *"Make a Bramwell reel about …"*. It works in three gates: plan, storyboard, complete preview. By hand:

```bash
S=~/.claude/skills/bramwell-motion
node $S/scripts/new.mjs reels/my-reel --title "My reel"
node $S/scripts/eleven.mjs cast reels/my-reel                         # who narrates, and why
node $S/scripts/eleven.mjs tts reels/my-reel --yes                    # narration + word timings
node $S/engine/render.mjs reels/my-reel --stills auto --sheet --guides
node $S/scripts/sound.mjs reels/my-reel                               # mix, measured
node $S/engine/render.mjs reels/my-reel --out renders/my-reel-v1.mp4 --audio audio/mix.wav
```

### Repository

```
skill/bramwell-motion/   the skill: SKILL.md, engine/, audio/, scripts/, reference/, templates/, brand/
reels/opening/           the launch reel, source to final MP4
# website: github.com/iMumd/bramwell.me (separate repo)
```

### Docs

The full guide, API and tips live at **[docs.bramwell.me](https://docs.bramwell.me)**.

### Contributing

New props, sets, openers and voices are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

### Brand

Paper `#F6F4EC` · Sage `#EDEFE1` · Olive `#3D4535` · Ink `#2B2F25` · Newsreader + Inter. Dry, kind, a bit smug.

### Licence

Code: MIT. The Bramwell name, logo and mark are brand assets. Fonts: SIL OFL. Website illustrations and icons: Icons8. See [LICENSE](LICENSE).

<sub>bramwell.me</sub>
