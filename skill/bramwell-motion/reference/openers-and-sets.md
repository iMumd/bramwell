# Openers and sets

## Openers: the first 2 seconds
The opener earns the hook. Frame 0 already has ink moving, the title lands on a beat, and the opener hands over to the scene with no hard cut (each one has an `overlap`).

| Opener | Feels like | Best for (hook family) | Length |
|---|---|---|---|
| `inkSplat` | An olive splat hits the page, the title knocks out in paper, an ink wipe clears it | pattern-break, bold claims | 2.2 s |
| `penTitle` | The title is written word by word with a nib, underlined, then lifts away | questions, how-to | 2.0 s |
| `walkIn` | A character walks in, stops, looks at camera, waves; the title pops | stories, "hello, it's us" | 2.4 s |
| `countdown` | A 3-2-1 film leader in ink circles, then the title snaps in | lists, reveals, launches | 2.1 s |
| `castCall` | The cast pops in one by one with bursts | series intros, "meet the team" | 2.3 s |
| `logoSting` | The logo tile pops, the scribble draws itself, the wordmark slides out | brand posts, series, end of a teaser | 2.0 s |
| `scratchReveal` | Hatching covers the frame, then it's scratched away to reveal the title | roasts, "look closer", myths | 2.0 s |

```js
import { OPENERS } from '/engine/lib/openers.js';
const OP = OPENERS.penTitle;
export function draw(ctx, t, env) {
  paper(ctx, env.W, env.H);
  if (t >= OP.dur - OP.overlap) scene(ctx, t - (OP.dur - OP.overlap), env); // the scene starts under the opener
  if (t < OP.dur) OP.draw(ctx, t, { ...env, title: 'Your reels are\ntoo polite.' });
}
export function cues() { const { cue, list } = cueSheet(); OP.cues(0).forEach(c => cue(c.t, c.sfx, c)); /* … */ return list; }
```
Rules:
- The opener's title **is** the hook's on-screen text, never a separate slogan. If the voice starts at 0.15 s, the title must land by 0.6 s.
- An opener plus a hook is still at most 3.5 s before the first new information.
- Don't use `logoSting` at the start of a non-brand reel. Logos at the start lose viewers; put it on the end card instead.
- Add your own with `defineOpener(name, { dur, overlap, draw, cues })`.

## Sets: give the cast a place
A set is a background drawn in **soft ink** (muted lines, moss for olive) so the characters, drawn in full ink, stay the focus. It builds itself in with `p` and boils like everything else.

| Set | Contents | Good for |
|---|---|---|
| `office` | window, shelf, plant, desk, laptop, steaming mug | work, productivity, B2B |
| `studio` | whiteboard, lamp, plant | teaching, explainers |
| `podcast` | shelf, window, wide desk, two mics | interviews, two-voice reels |
| `park` | sun, drifting clouds, two trees, bench, bush | lifestyle, wellbeing, stories |
| `city` | skyline, sun, cloud | launches, local business, "out there" |
| `livingRoom` | window, sofa, lamp, plant | home, family, cosy products |
| `blank` | just the floor line | default; most reels need no more |

```js
import { set, prop } from '/engine/lib/env.js';
set(ctx, 'office', { W, H, ground: 1420, p: seg(t, 0, 1.2), t });                 // soft by default
prop(ctx, 'laptop', { x: 700, y: 1420 - 96 * 1.8, s: 1.8, t, tone: 'ink' });         // one prop in full ink = a story object
drawCharacter(ctx, hero, { x: 420, y: 1420, s: 2.1, t });
```
Props (22): `desk chair laptop mug plant lamp window door shelf tree bush cloud sun skyline bench mic easel whiteboard phone coffeeTable sofa`. Origin = the point where the prop touches the floor, or the wall for `window`, `shelf` and `door`. They share the characters' unit space, so pass the same `s`.

### Staging
- Ground the characters on the set's `ground` line. Scale props with `s ≈ W / 600` (1.8 on a reel).
- Keep the stage between y ≈ 700 and the ground line, and the headline above y 700.
- One prop in full ink (`tone: 'ink'`) becomes the story object: the laptop in a productivity reel, the mic in a podcast teaser.
- Build the set **under** the hook, not before it. `p` should finish by ~1.2 s while the title is landing.
- Never stack a set behind captions; the caption line (y ≈ 1430) sits on the floor, not in the room.
