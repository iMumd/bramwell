# Tips — good to great

## Writing
1. **Write the on-screen hook first, then the voice line.** If the text alone doesn't stop the thumb on mute, rewrite it.
2. **One idea per reel.** If the brief has three ideas, make three reels (offer it as a series).
3. **Concrete nouns beat adjectives.** "Stock clipart" beats "generic visuals"; "a 25-second reel" beats "short content".
4. **Read it aloud at 2.5 words/s.** If you run out of breath, cut a clause, not a beat.
5. **End on an action, not a slogan.** "Get it at bramwell dot me" beats "Unleash your creativity".

## Voice
6. **Let casting run on the final script.** Tone is read from the words, so cast after the script is locked, not before.
7. **Punctuation is direction.** A full stop is a beat, `...` a hesitation, a comma a breath. Keep commas out of the hook.
8. **Spell out what must be said:** "bramwell dot me", "twenty-five", "A-I".
9. **One narrator per series.** Pin the voice in `bramwell.config.json` once a series has a voice.

## Picture
10. **Frame 0 is a poster.** Something is already drawn, and the hook text is readable.
11. **Anchor to words, never to seconds.** `at(VO, 'phrase')` keeps everything in sync when the voice is regenerated.
12. **Scale up.** Characters under `s` 1.6 vanish on a phone. A full-height character (s 2.4–2.8) beats three tiny ones.
13. **Soft sets, loud cast.** Sets in soft ink, the cast in full ink, one story prop in full ink.
14. **Scribble the exact word.** Circle or underline the word the voice is stressing, at the frame it's said.
15. **Change something every 2–3 s:** a pose, a pop, a scribble or a cut. Line boil alone isn't enough motion.

## Sound
16. **Every pop gets a sound and every sound gets a pop.** Effects without visuals feel random, and visuals without effects feel cheap.
17. **Generate 3–5 signature effects per reel, not 30.** The procedural kit fills texture for free.
18. **Duck the music, don't bury it.** Music-only passages should sit about 6–9 LU under the voice.

## Process
19. **Look at the sheet before you show anything.** Render stills with `--guides`, critique them, fix, then show.
20. **Ship v1, iterate to v2.** A complete v1 with sound gets better notes than a perfect storyboard.
21. **Save what worked.** When a reel performs, keep its `scene.js` as a template for the series.
