# Sound — voice, effects, music, mix

Every reel ships with sound: narration, effects on every meaningful motion, and a bed under it all. Silence is a choice you make on purpose, not a default.

## Sources, in order
1. **Project files:** `audio/sfx/<name>.(wav|mp3)`. These are the user's library or ElevenLabs takes. They always win.
2. **ElevenLabs** (with an approved budget): narration, signature SFX, music.
3. **Procedural kit** (`audio/synth.mjs`), always available offline: `pen tick pop paper whoosh thud splat chime pluck boing key` plus the aliases `draw-on scratch circle wipe tick-check shuffle` and a pentatonic `bed`.

The mixer resolves each cue name in that order automatically.

## Voice (Eleven v4): cast automatically
`eleven.mjs cast <proj>` (free) reads the script, weights the hook highest, scores seven tones and picks a narrator plus v4 settings from `audio/voices.json`. `tts` does the same when `--voice auto` (the default).

| Tone | Signals | Pool (first pick first) |
|---|---|---|
| dry | "bold choice", "apparently", "still using", ellipses, questions without exclamation marks | George, Lily, Callum, Laura |
| story | "once", "never", "secret", "turns out" | George, Brian, Lily, Callum |
| energetic | "stop", "wait", "you need", exclamation marks, short words | Liam, Laura, Charlie, Jessica |
| teach | "how to", "steps", numbers, "mistake" | Alice, Matilda, River, Daniel |
| warm | "you", "together", "home", "gentle" | Brian, Matilda, Will, George |
| formal | "introducing", "today", "available", "launch" | Daniel, Eric, Lily, Alice |
| playful | "pov", "me when", "oops", "tiny" | Jessica, Callum, Will, Liam |

- With no signal, it falls back to the house voice (George).
- The choice is reproducible: the same script always gets the same voice.
- Steer it with `--tone`, `--gender`, `--accent`, or pin a voice with `--voice <id>` or the project's `audio.voice`.
- Add voices (cloned or from the library) to `audio.voices` in `bramwell.config.json`; they join the pool.
- `eleven.mjs voices --search british` lists what the account actually has.
- Plan limits: `mp3_44100_128` works on every plan and is the default. Check `eleven.mjs credits` before spending.

## Signature SFX (ElevenLabs sound-generation)
Write prompts as **material + action + mic**, keep them short and say "dry":
```json
[
  { "name": "draw-on",    "dur": 1.0, "prompt": "Close-up felt-tip pen quickly sketching a small doodle on thick paper, dry, intimate, no reverb" },
  { "name": "scratch",    "dur": 0.6, "prompt": "Aggressive fast pen scribble scratching out a drawing on paper, zigzag strokes, dry close mic" },
  { "name": "circle",     "dur": 0.7, "prompt": "Marker pen drawing one smooth circle around a word on paper, single confident stroke, dry" },
  { "name": "wipe",       "dur": 0.7, "prompt": "Soft wet ink brush swoosh across paper, smooth whoosh, short tail, clean" },
  { "name": "tick-check", "dur": 0.5, "prompt": "Pencil drawing a quick check mark tick on paper followed by a tiny satisfying click" }
]
```
Cost ≈ 40 credits per second when `dur` is set. Takes come back quiet, with lead-in silence. The mixer trims them to the transient and peak-matches them, so the cue `gain` means the same thing for any source.

## Music
- **Eleven Music** (`eleven.mjs music`, `--ms` = the reel length). This prompt suits the brand: *"Light, witty, sophisticated underscore for a British comedy documentary: pizzicato strings, soft felt piano, brushed snare, 96 BPM, sparse and airy, gentle ending, no vocals"*.
- **Procedural bed** (`music: 'procedural'`): soft plucks + pad, offline.
- The bed is ducked under the voice (`duck` dB, default 9) and fades out over `musicFadeOut` seconds.

## Cue design
- Put the transient **on the visual event**: pops on the pop frame, `circle` when the pen starts, `wipe` at the wipe's start.
- Gains (dB, before the master): voice 0 · signature SFX −9 to −13 · pops −10 to −14 · pen/paper texture −15 to −20 · typing keys −21 · music −15 (file) / −21 (procedural).
- Groups (three characters popping): vary `rate` (1.0/1.1/1.2) and `pan` (−0.4/0/0.4), and stagger them like the picture.
- Never one sound on every frame. Use texture for continuous action (the pen while drawing on) and one transient per event.

## Mix targets (measured by `sound.mjs`)
- Integrated **−14 LUFS** (±1), true peak **≤ −1.5 dBTP**. That's the social-platform norm.
- Music-only passages sit about 6–9 LU under the narrated ones (check with `ebur128` on time ranges).
- Report the numbers honestly. A clean measurement isn't proof the mix sounds good, so ask the user to listen on a phone speaker.
