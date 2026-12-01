<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg">
    <img src="docs/assets/logo-light.svg" alt="Bramwell" height="52">
  </picture>
</p>

<h3 align="center">Reels, but civilised.</h3>

<p align="center">A free, open-source skill that lets Claude make hand-drawn animated reels.<br>Describe it in one sentence; get a finished 1080×1920 video with voice and sound.</p>

<p align="center">
  <a href="https://github.com/iMumd/bramwell/releases/latest"><b>Download</b></a> ·
  <a href="https://bramwell.me/docs/">Docs</a> ·
  <a href="https://bramwell.me">bramwell.me</a>
</p>

<p align="center"><img src="docs/assets/hero.svg" alt="Reels, but civilised. A pen draws a reel in ink." width="100%"></p>

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/how-it-works-dark.svg">
  <img src="docs/assets/how-it-works.svg" alt="One sentence branches into hook, script, voice, direction, ink and sound, and comes back as a 1080×1920 reel." width="100%">
</picture>

You approve twice, the plan and the storyboard; everything else is Claude's job.

## Install

The easy way: open Claude Code and say

> Install the Bramwell skill from github.com/iMumd/bramwell

Or by hand:

```bash
curl -L https://github.com/iMumd/bramwell/releases/latest/download/bramwell-motion.zip -o bramwell-motion.zip
unzip bramwell-motion.zip -d ~/.claude/skills/
node ~/.claude/skills/bramwell-motion/scripts/setup.mjs
```

Needs Node 18+ and FFmpeg. An [ElevenLabs](https://elevenlabs.io) key is optional (for the voice); setup asks for it with hidden input and keeps it in `~/.config/bramwell-motion/` (chmod 600).

## Use

> Make a Bramwell reel about my café's new winter menu.

That's it. You approve the plan and the storyboard; Claude does the rest.

## What's inside

| | |
|---|---|
| **Ink engine** | Wobbly lines that boil, stroke-on reveals, paper grain. Every frame is a pure function of time. |
| **A cast, not a mascot** | Characters are generated per reel, so nobody repeats. |
| **Camera** | Push-ins, dolly-outs, whip-pans and 3D perspective planes. |
| **Director** | Reads your script and picks the opener, set, poses, scribbles and transitions for each beat. |
| **Sets & props** | Office, studio, podcast, park, city, living room; 22 props. |
| **Voice & sound** | Narrator cast from the script's tone, word-synced captions, effects and music, mixed to −14 LUFS. |
| **Make it yours** | `bramwell.config.json` for colours, fonts and voices; `extend.js` for new poses, props and sets. |

Full guide and API: **[bramwell.me/docs](https://bramwell.me/docs/)** · Contributing: [CONTRIBUTING.md](CONTRIBUTING.md) · MIT [licence](LICENSE).
