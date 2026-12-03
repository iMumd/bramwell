# Formats — four reel shapes that worked, and how to build each

Pick the format at Gate A, from the goal and the hook. Each one lists its beat shape, its picture, the kit blocks it uses and the traps we hit. Times are for ~2.5 spoken words a second; after `finish.mjs --speed 1.1` everything runs ~9 % shorter.

| Format | Best for | Length | Template |
|---|---|---|---|
| **Talking head** | A hot take, a product with features, "here's why" | 28–35 s | `new.mjs --format talking-head` |
| **Problem first** | Showing a pain the viewer lives, then the fix | 25–30 s | `reel` + this guide |
| **Satire ("In this town…")** | Shares and comments; brand as the punchline | 40–50 s | `reel` + this guide |
| **Cinematic proof** | Showing real output; a promo or ad | 14–18 s | `wall.mjs` + `--alpha` text layer |

---

## 1 · Talking head (hot take → problem → solution → features → CTA)
**Shape (word anchors in brackets):**
1. Hook, 0–2.4 s: a provocation aimed at a group ("Video editors, don't watch this."). The poster is legible on frame 0 (`K.hook`), circled on the 3rd word, underlined on the last.
2. Problem, 2.4–15 s: one claim ("Hand-drawn animation is slow."), then **cost rows** that tick in on their words, the last one the punchline (+2 days), then a total that thuds (`= 1 week`, "for 20 seconds").
3. Solution, 15–19.5 s: the name, big; "does it in minutes" word by word; one **typed command** in a terminal (the mechanism in a single image).
4. Features, 19.5–31 s: `K.checklist` with an icon each, ticked 0.25 s after its word; then a **pill** ("Free · Open source").
5. CTA: `K.commentCTA('REEL')`, title, keyword bubble, promise, arrow towards the comments.

**Picture:** the host in `K.facecam` (bottom 40 %, rect `[60, 860, 960, 760]`), big (`s` 4.6) and cropped at the chest. Punch-in sizes change on beats with `steps()`: 1.08 hook → 1 → 1.05 → 1.1 solution → 1 → 1.06 CTA. Poses follow the argument: crossed (hook) → think → shrug (client) → **facepalm** (the week) → cheer (solution) → wave (CTA).

**The back wall carries a running joke:** `K.sticky('DEADLINE:', 'YESTERDAY')` and `K.portrait` (a framed Renaissance lady with headphones who side-eyes the host, rolls her eyes at the client, grins and drops "deal with it" shades at the reveal). One joke that pays off at the turn beats three that don't.

**Captions:** `K.captionStrip` at the foot of the facecam (white, no underline), from the first problem word on. The hook needs no caption; it *is* text.

**Traps:** hours text in `C.sage` is unreadable on paper (use ink/muted); the sticky note's text must fit (26/34 px in 210×160); keep the facecam's bottom edge above y 1620.

## 2 · Problem first (the pain → the fix → the payoff)
**Shape:**
1. Hook = the pain in one image, no intro ("Day three of editing a fifteen-second reel."). Never introduce the narrator by name.
2. Escalate in three, the third the strangest: Cut. Re-cut. Export stuck at 12 %. Then "the client wants it *more fun*." Then the file names: `reel_v7` → `reel_v7_FINAL` → `reel_v7_FINAL_final` (a Save-as dialog, typed).
3. Turn: "Here's the fix." Ink wipe (`transition 'inkWipe'`, `wipe` cue).
4. The fix in one sentence typed to Claude (`K.terminal`), then what it does, each on its word.
5. Payoff image: the same person, relaxed (couch, 3 a.m. clock, `asleep` accessory on the old self). Then the CTA.

**Picture:** close-ups beat wide shots: put the editor UI full-frame and straight-on (not a tiny monitor at an angle). The person sits behind two monitor backs; a phone bubble from the client sits inside the safe area (x ≤ 800). Use `stamp()` for version labels and a stuck progress bar (9 → 14 %) for despair.

## 3 · Satire — "In this town, every reel needs a permit."
**Engine:** one absurd rule, taken literally, that hits the poor and the rich differently. Deadpan narrator; the rule is treated as normal.
1. 0–4 s: the rule, one sentence, on frame 0.
2. How it works, with a hard number ("approved on Friday… croissants from March").
3. Me, at the bottom of the system (queue, clerk, `stamp('PENDING')`).
4. The rich: a list of three, the third most specific ("three editors, a colourist, and a man whose only job is captions").
5. My workaround = the product ("I typed one sentence to Claude… Minutes. No permit.").
6. Twist that returns to line one, worse or recast: "But the next morning, there was a new rule. In this town, every reel needs one sentence."
7. CTA with its own keyword (TOWN), so the automation can tell which reel converted.

**Picture:** 4–5 reusable rooms (`K.room(wall, floor)` = wall + floor boxes), a counter with paper, a calendar that flips (draw the number *after* the flip), stamps landing on the counter paper (never on a face), and the clerk raised so the counter doesn't hide them. Satirise systems, not real people, brands or parties.

## 4 · Cinematic proof (real output, edited like a trailer)
**Shape (16 s):** a claim over a real reel playing in a card → two more cards slide in on "And this one. And this one." → `wall.mjs` pull-out on "And all of these." → logo + "Free, for Claude." → comment CTA.
**Build:**
```bash
node $S/engine/render.mjs <proj> --alpha --out cache/text.mov          # scene.js draws text only (no paper)
node $S/scripts/wall.mjs --out cache/wall.mp4 --dur 8 a.mp4@12 b.mp4@5 … # nine reels, centre = the strongest
# bed: dark ground + cards (overlay with enable/setpts offsets) + the wall from its cut time
ffmpeg -i cache/bed.mp4 -i cache/text.mov -i audio/mix.wav -filter_complex "[0:v][1:v]overlay=0:0[v]" \
  -map "[v]" -map 2:a -c:v libx264 -crf 18 -c:a aac -b:a 192k -movflags +faststart final/promo.mp4
```
Card: 820×1458 at (130, 330) on `#141510`. Slide-ins: `x='130+1080*pow(max(0,1-(t-T)/0.35),3)'`. Keep claims honest ("made with Bramwell", not "one sentence" unless it was).
**Taste note:** this dark, grainy look suits ads; for talking heads and explainers the house style (paper + ink, no blur, no grain) reads better and was preferred.

---

## Every format, every time
- Hook legible on frame 0 with the sound off; nothing fades in from blank.
- One CTA, one keyword per reel (REEL, TOWN, ROOM…), matched by the comment automation.
- Burned-in captions inside the safe area; nothing important below y 1620 or in the right 150 px.
- End on the last word; no outro card held in silence.
- Finish with `scripts/finish.mjs --speed 1.1` and read its checks. See `reference/reach.md` for posting.
