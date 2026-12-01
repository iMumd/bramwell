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

<p align="center"><img src="docs/assets/hero.gif" alt="The Bramwell cast: hand-drawn ink characters around an easel" width="100%"></p>

## How it works

<img src="docs/assets/how-it-works.png" alt="1. You ask Claude. 2. It plans and draws. 3. You get the reel." width="100%">

Claude finds the hook, writes the script, picks a narrator, directs the shots (sets, poses, scribbles, transitions), shows you a storyboard, then renders the MP4 with voice, effects and music mixed to Instagram loudness.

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

## A cast, not a mascot

<img src="docs/assets/cast.png" alt="Seven randomly generated ink characters" width="100%">

Every reel gets new characters: hair, faces, poses and accessories are generated, so nobody repeats. They blink, talk, wave, walk, sit and draw themselves on.

## What's inside

| | |
|---|---|
| **Ink engine** | Wobbly lines that boil, stroke-on reveals, paper grain. Every frame is a pure function of time. |
| **Director** | Reads your script and picks the opener, set, poses, scribbles and transitions for each beat. |
| **Sets & props** | Office, studio, podcast, park, city, living room; 22 props. |
| **Voice & sound** | Narrator cast from the script's tone, word-synced captions, effects and music, mixed to −14 LUFS. |
| **Make it yours** | `bramwell.config.json` for colours, fonts and voices; `extend.js` for new poses, props and sets. |

Full guide and API: **[bramwell.me/docs](https://bramwell.me/docs/)** · Contributing: [CONTRIBUTING.md](CONTRIBUTING.md) · MIT [licence](LICENSE).
