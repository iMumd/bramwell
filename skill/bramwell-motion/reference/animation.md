# Animation — ink principles and the engine

## Principles that make it feel hand-made
1. **Line boil.** Every line re-jitters 12×/s (on twos). It's automatic: drawing calls take `t`, and `boil(t)` changes the seed. Never freeze lines. Static ink looks like clipart.
2. **Stroke-on, not fade-in.** Things are *drawn*: characters `reveal`, scribbles `p`, the logo `draw`. Fades are for text only.
3. **Squash & stretch pop.** Characters and cards arrive with `pop` (overshoot plus a volume-preserving bulge). Disappear with a fast reverse pop (≤ 0.1 s).
4. **Anticipation → action → settle.** Before a pose change, a 0.1 s counter-move; after it, `ease.ink` settles.
5. **Hold, but alive.** On holds, characters blink (seeded), bob, and the waving arm keeps swinging.
6. **One thing moves at a time.** Stagger 0.08–0.25 s. Big moves on voice stresses, small moves between.
7. **Motion timing:** entrances 0.3–0.5 s `outExpo`/`outBack`; exits 0.15–0.25 s `inCubic`; scribbles 0.35–0.7 s; ink wipe 0.55–0.65 s.

## Scene contract
```js
export const meta = { W: 1080, H: 1920, fps: 30, duration: 25 };   // always reel size
export const sound = { voice: 'audio/vo.mp3', voiceAt: 0.15, music: 'audio/music.mp3' | 'procedural', musicGain: -15, duck: 8 };
export async function init(env) { VO = await loadWords(); T = { … at(VO, 'phrase', fallback) … } }
export function draw(ctx, t, env) { … }   // pure function of t
export function cues() { const { cue, list } = cueSheet(); cue(T.x, 'pop', { gain: -10 }); return list; }
```
Imports use absolute engine paths: `import { … } from '/engine/lib/cast.js'`. Project assets are served from `/p/…`.

## Layout (1080×1920)
- Safe area: x 72–930, y 220–1540. Instagram's UI covers the rest. Check with `--guides`.
- Zones: headline y 290–700 · stage (feet on y ≈ 1310) · captions y ≈ 1430 · chrome footer y ≈ 1525.
- Headline: Newsreader 120–150 px, left aligned at x 72 (or centred for logo moments).
- Characters: `s` 1.6–2.6 (a 1.8 character is ~420 px tall). Three across at x 235/540/845.

## API cheat sheet
```js
// cast
const c = makeCharacter(31, { hair: 'messy', glasses: true, face: 'sarcastic', pose: 'down', tie: true });
drawCharacter(ctx, c, { x, y: 1310, s: 2, t,
  reveal: seg(t, 1, 0.9),             // draw on, stroke by stroke
  pop: seg(t, 1, 0.45),               // or squash in
  pose: 'wave', from: 'down', poseK: seg(t, 2, 0.3),  // blend poses
  face: 'open' | 'smile' | 'sarcastic' | 'deadpan' | 'surprised', talk: true, look: -2, walk: true, tilt: 0.05 });
// hairs: messy pony bun short bald spiky cap long · poses: down wave point think shrug pen crossed cheer hold pointL facepalm
// accessories: headphones beret bowtie scarf mustache earring · costume pieces: shades chefHat apron asleep

// type
const L = layout(ctx, ['Reels, but', 'civilised.'], { x: 72, y: 440, size: 150 });
words(ctx, L, t, { start: 1, stagger: 0.1, mode: 'rise' | 'ink' | 'pop' | 'type' });
const w = find(L, 'civilised.');   // → {x,y,w,h}
S.circle(ctx, { cx: w.x + w.w / 2, cy: w.y + w.h * 0.58, rx: w.w * 0.6, ry: w.h * 0.6, p: seg(t, 2, 0.6), t });
captions(ctx, wordsWithOffset, t, { y: 1430, size: 46 });

// scribbles (p = 0..1 stroke-on; sw = stroke width)
S.underline({x,y,len}) · S.arrow({from,to,bend}) · S.burst({cx,cy,r}) · S.scratch({x,y,len,h})
S.bubble({x,y,w,h,tail}) · S.frame({x,y,w,h}) · S.hatch({x,y,w,h}) · S.spiral({cx,cy,r,spin})
S.check · S.heart · S.sparkle · S.splat · S.inkWipe({W,H,p,color})

// brand
logo(ctx, { x, y, h, tile, draw, word, dark }) · mark(...) · chrome(ctx, { kicker, p, dark })
card(ctx, { x, y, w, h, p }) · button(ctx, { x, y, text, kind, p, press, arrow }) · toast(ctx, { y, text, p })
```

## The scene kit (`kit.js`) — start here for anything custom
Bind once per frame, then build from blocks instead of raw canvas calls:
```js
import * as K from '/engine/lib/kit.js';
import { voiceTrack, loadWords } from '/engine/lib/timeline.js';
let V = voiceTrack([]);
export async function init() { V = voiceTrack(await loadWords(), sound.voiceAt); }   // V.W(i), V.at('phrase', fb), V.talking(t), V.from(i)
export function draw(ctx, t) { K.use(ctx, t); … }
```
| Block | Use |
|---|---|
| `ln(pts, id, o)` · `box(x,y,w,h,fill,o)` · `circ(cx,cy,r,fill,id,o)` · `room(wall, floor)` | Boiling ink line, flat outlined box, hand-drawn circle, a flat room |
| `txt(s,x,y,size,o)` · `measure` · `words([[s, at, color]…], cx, y, size)` · `kicker` | Text; a line whose words rise on their spoken times; spaced capitals |
| `hook(lines, {y, size, circleAt, underlineAt})` | Frame-0 poster: settles from 1.08×, last line olive italic, circle + underline |
| `stamp(word, x, y, p)` · `sticky(x, y, top, big)` · `pill(cx, cy, s, {p})` | Joke props and labels |
| `terminal(x,y,w,h,'> command', {at, dur})` + `typingCues` | One typed command, caret, key cues |
| `rows([[label, value, at, hot]…])` | Cost/time rows that tick in on their words |
| `checklist([[label, at, icon]…], {who})` + `checklistCues` · `icon(kind)` | Features ticked on their words (quote cast wave note play clock spark) |
| `facecam({rect, who, z, pose, talk, wall, front})` | Talking-head window with back wall, punch-in, REC badge |
| `captionStrip(words, {x,y,w})` | White strip captions, centred, no underline |
| `portrait(x,y,w,h,{eyes, grin, shades})` | Satirical framed portrait that reacts |
| `commentCTA('KEYWORD', {at, linkAt})` + `commentCTACues` | The comment-for-the-link end beat |
| `fadeIn(t, at)` · `pop(t, at)` · `outBounce(p)` | Easing shorthands |
Camera for talking heads: `const z = steps(t, [[0, 1.08], [T.b, 1], …]); punch(ctx, z, 540, 1620)`; `handheld(t)` adds a small drift.
Find word indices with `node <skill>/scripts/words.mjs <proj> --offset <voiceAt>` (or `--find "phrase"`).

## Recipes
- **Cast shuffle:** swap the spec at times `[t1, t2]`. Around each swap, pop out in 0.09 s, pop in over 0.3 s, plus a small `burst`. Add a `pop` cue per character with rising `rate` (1.0, 1.1, 1.2).
- **Scratch-out:** two `scratch` passes 0.2 s apart over the thing, fading it to 0 underneath, with a `scratch` cue.
- **Typing a brief:** slice the string by `ease.inOutQuad(seg(…))`, an olive caret blinking at 2.4 Hz, and a `key` cue every 2 characters.
- **Dark end card:** `paper(ctx, W, H, C.olive)` + `logo({dark:true})` + a paper `card` holding characters + `button({kind:'paper'})`.
- **Ink wipe transition:** `S.inkWipe` at the cut, centred on the cut time, 0.55–0.65 s, with a `wipe` cue at its start.
- **Overlay for other editors:** render with `--alpha` to `.mov` (ProRes 4444) or `.webm` (VP9 alpha). `paper()` skips itself automatically.
