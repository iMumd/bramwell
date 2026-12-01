# Auto-direction — let the skill decide, then check it

`scripts/direct.mjs <proj>` reads `audio/script.txt` (and `audio/vo.words.json` once narration exists) and writes `plan/direction.json`. It decides what a good editor would, with a reason for each choice:

| Decision | How it decides |
|---|---|
| Hook family | Keywords and shape of the first beat: roast ("still…"), list (a number + "ways/mistakes"), how-to, launch, story, question, contrarian, team, else pattern-break |
| Opener | `OPENER_FOR[family]`: roast → scratchReveal, list → countdown, question/how-to → penTitle, story → walkIn, launch → logoSting, team → castCall, bold claim → inkSplat |
| Set | Place words in the whole script (office, podcast, studio, park, city, livingRoom). Two hits or nothing; the blank page is the default |
| Beat kind | hook · point · list · contrast ("but…", "actually…") · reveal ("meet…", "this is…") · time ("later…") · proof · cta |
| Pose | Words first (? → think, meet → wave, look → point, done → cheer, apparently → shrug, draw → pen, no → crossed), then the beat kind |
| Scribble | On the stressed word, at the moment it's said: bad things get `scratch`, new things `sparkle`, love `heart`, list items `check`, reveals and contrasts `circle`, else `underline` |
| Transition | Into the CTA: `inkWipe`. Between list items: `blink` (or `cut` when energetic). Contrast: `scribbleOut`. First reveal: `inkIris` on the subject. Time jump: `paperSlide`. Calm tone: `hatchWipe`. Else `inkWipe`. Never the same big move twice in a row; one iris per reel |
| Timing | Beats are matched to the voice's word timings; the cut sits in the breath between beats, never mid-word. Energetic voices get shorter transitions |
| Sound | One cue per visible event: transition sound, a pop per pose change, a pen/circle/scratch/tick on each scribble |
| Notes | Warns on > 7 beats, a hook longer than 3.5 s, no CTA, or > 40 s |

## Use it in a scene
```js
import { direct } from '/engine/lib/director.js';
import { playPlan, transition } from '/engine/lib/transitions.js';
let PLAN;
export async function init() { PLAN = await fetch('/p/plan/direction.json').then(r => r.json()); }
export function draw(ctx, t, env) {
  const b = beatAt(PLAN, t);                       // which beat is on screen (swaps under each transition)
  /* draw beat b: b.pose, b.scribble.kind on b.stress.word at b.scribble.at, PLAN.set.set … */
  playPlan(ctx, t, PLAN, env);                      // every transition, last, on top
}
export function cues() { return PLAN.cues; }
```

## Overrule it
- The plan is a suggestion with reasons. Read it at Gate A, and change what your taste disagrees with.
- Force choices per project in `bramwell.config.json`: `"direction": { "opener": "walkIn", "set": "park", "transitions": { "3": "paperSlide" } }`.
- Re-run `direct.mjs` after the narration exists: timings snap from estimates to the real voice.
