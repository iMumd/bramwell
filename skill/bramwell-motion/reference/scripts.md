# Scripts

## Length and pace
- Target **20–35 s**. Spoken pace with Eleven v4 (George): **~2.5 words/s**, so 25 s ≈ 55–65 words.
- One idea per sentence. One sentence per shot. A beat changes at least every 3 s; nothing on screen stays still for more than 1.5 s (line boil, a blink or a drift counts as movement).

## The five-beat skeleton (default)
| # | Beat | Job | Typical length |
|---|---|---|---|
| 1 | **Hook** | Stop the thumb (see `hooks.md`) | 2–3.5 s |
| 2 | **Turn** | Why this matters / who we are | 3–5 s |
| 3 | **Mechanism** | The real how: concrete, one example or number | 5–8 s |
| 4 | **Proof / twist** | Show it working; the dry joke lives here | 3–5 s |
| 5 | **CTA** | One action, said and shown | 3–5 s |

## Formats
- **Explainer:** hook → problem → 3 steps (cards tick off) → result → CTA.
- **Roast:** "Still using X?" → what X looks like (stiff) → scratch-out → the Bramwell way → CTA.
- **List:** "Three … " → numbered beats with check marks → "the third one is the point" → CTA.
- **Before/after:** split frame with a hatch on "before" → ink wipe → after, circled.
- **Series episode:** fixed opener + new subject + fixed sign-off ("Reels, but civilised.").
- **Behind the scenes:** "Animating. Please hold." → the sketch draws on → toast "Reel exported."

## Write the beat table (Gate A)
```
| # | Voice (exact words)                     | Picture                                     | Sound                     |
|---|-----------------------------------------|---------------------------------------------|---------------------------|
| 1 | Still using stock clipart? Bold choice. | Headline f0; clipart; scratch-out; side-eye | tick, scratch*, draw-on*  |
```
`*` = an ElevenLabs signature SFX. Everything else is procedural.

## The Bramwell voice
- Dry, kind, a bit smug. British spelling (civilised, colour). Short sentences.
- One joke per reel, at the expense of bad design, never the viewer.
- No exclamation marks. No "Hey guys". No "game-changer", "unlock", "level up", "secret".
- Prefer the concrete noun: "stock clipart", not "generic visuals".
- Brand lines you can reuse: *Reels, but civilised.* · *Every reel gets a new cast.* · *Animating. Please hold.* · *Spilled ink? We call it motion.* · *Looks almost civilised.*

## Writing for Eleven v4
- Punctuation is direction: a full stop is a beat, an ellipsis is a hesitation ("Civilised... mostly."), a comma is a breath.
- Spell out what must be pronounced: "bramwell dot me", "twenty-five seconds".
- Put a blank line between beats. The voice resets its energy there.
- Default settings: stability 0.5, similarity 0.8, style 0.3–0.35, speed 1.0. Lower stability means more expressive and less consistent.
- Generate **once** with timestamps (`eleven.mjs tts`). Re-generate only the beat that's wrong if the user dislikes a read, and say what it costs.

## CTA patterns
- "Get it at bramwell dot me." (button + domain underline on screen)
- "Follow for the next one. It has a new cast."
- "Comment INK and I'll send it over." (comment-keyword CTA; show the word big)
