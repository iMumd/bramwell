<p>
  <img src="docs/assets/logo.svg" alt="bramwell.me" height="44">
</p>

# Reels, but civilised.

Bramwell is an ink & scribble 2D animation skill for Claude. Describe a reel; it researches the hook, writes the script, draws the scenes, records the voice, adds the sound and hands you a 1080×1920 MP4.

<p><img src="docs/assets/reel-strip.png" alt="Frames from the opening reel" width="100%"></p>

---

### What's inside

| | |
|---|---|
| **Ink engine** | Wobbly hand-drawn lines that boil on twos, stroke-on reveals, squash-and-stretch, paper grain. Deterministic: every frame is a pure function of time. |
| **A cast, not a mascot** | Random characters: 8 hairstyles, 5 faces, 10 poses. They blink, talk, wave, walk and draw themselves on. Nobody repeats. |
| **Scribble language** | Underline, circle, arrow, burst, squiggle, scratch-out, hatch, bubble, sketch frame, spiral, plus ink wipes and splats. |
| **Hooks & scripts** | A trend check every time, three-layer hooks scored on a rubric, five-beat scripts in the Bramwell voice. |
| **Voice, SFX, music** | ElevenLabs Eleven v4 narration with word timings, AI sound effects, Eleven Music beds. An offline procedural kit fills the rest. |
| **Mix & delivery** | One timeline for picture and sound, music ducked under the voice, −14 LUFS / −1.5 dBTP. Always Reel size. |
| **Visual QA** | Contact sheets with Instagram safe-zone guides that Claude reviews and fixes before you see anything. |

### Install

```bash
git clone https://github.com/iMumd/bramwell.git
cp -r bramwell/skill/bramwell-motion ~/.claude/skills/
node ~/.claude/skills/bramwell-motion/scripts/setup.mjs            # check
node ~/.claude/skills/bramwell-motion/scripts/setup.mjs --install  # Playwright + Chromium
```

Needs Node 18+ and FFmpeg. ElevenLabs is optional: set `ELEVENLABS_API_KEY` in your shell profile.

### Make a reel

Ask Claude: *"Make a Bramwell reel about …"*. It works in three gates: plan, storyboard, complete preview. By hand:

```bash
S=~/.claude/skills/bramwell-motion
node $S/scripts/new.mjs reels/my-reel --title "My reel"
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

### Brand

Paper `#F6F4EC` · Sage `#EDEFE1` · Olive `#3D4535` · Ink `#2B2F25` · Newsreader + Inter. Dry, kind, a bit smug.

### Licence

Code: MIT. The Bramwell name, logo and mark are brand assets. Fonts: SIL OFL. Website illustrations and icons: Icons8. See [LICENSE](LICENSE).

<sub>bramwell.me</sub>
