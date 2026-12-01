# Review — the visual feedback loop

You can see frames. Use that. A successful encode is not approval.

## The loop (repeat until clean)
1. `render.mjs <proj> --stills auto --sheet --guides` gives 12 evenly spaced frames with Instagram's UI zones tinted. Add beat times explicitly: `--stills 0,1.5,3,…`.
2. **Read the sheet yourself** and critique it against the checklist below. Write the problems down as a list.
3. Fix the code, re-render **only the affected stills**, and compare.
4. When the sheet is clean, build the sound, render the video, then pull frames **from the MP4** (`ffmpeg -vf select=…,tile=6x1`) to confirm what was actually encoded.

## Frame checklist
- **Frame 0** reads as a poster: the hook text is fully visible and there's a subject.
- Everything important sits inside the safe area (x 72–930, y 220–1540). Nothing collides with the captions line or the footer.
- One focal point per frame. One or two scribbles, never more than three.
- Text: Newsreader for statements, Inter for UI. No orphan word on its own line. No text over a busy drawing.
- Characters are readable on a phone (`s` ≥ 1.6), with feet on a shared ground line and shadows present.
- Olive is the only accent. No colours outside the palette, except a deliberately "wrong" element that is scratched out.
- No frame is static for longer than 1.5 s.
- The end card shows the logo, one CTA and the domain, and stays clear of the bottom UI zone.

## Motion and sync checklist
- Every beat starts on its word (`at(VO, …)`). The captions highlight the word being spoken.
- Every pop, check, circle and wipe has a cue, placed on the event frame.
- Transitions are 0.55–0.65 s and never cut in the middle of a word.

## Delivery checklist
- `ffprobe`: h264 + aac, **1080×1920**, 30 fps, duration as planned.
- Loudness −14 ±1 LUFS, true peak ≤ −1.5 dBTP (printed by `sound.mjs`).
- `final/` contains `<name>-vN.mp4`, `cover-1080x1920.png` (the best poster frame) and the post caption in `plan/brief.md`.
- No secrets anywhere in the project. ElevenLabs request receipts contain no key.
- The report to the user is ≤ 5 lines: what was made, the measured numbers, and what needs human ears or eyes.
