// Bramwell Motion — auto-direction. Reads the script (and the voice timings,
// if narration exists), decides opener, set, poses, scribbles, transitions and
// sound cues, and writes plan/direction.json for scene.js to follow.
//   node direct.mjs <project> [--script audio/script.txt] [--tone dry] [--json]
// Free and offline. Re-run after every script change or new narration.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { direct } from '../engine/lib/director.js';
import { readTone } from '../audio/cast-voice.mjs';

const argv = process.argv.slice(2), proj = argv[0];
const flag = (k, d) => { const i = argv.indexOf(`--${k}`); return i > -1 ? argv[i + 1] : d; };
if (!proj) { console.error('usage: node direct.mjs <project> [--script audio/script.txt] [--tone dry] [--json]'); process.exit(1); }
const read = (f) => (existsSync(path.join(proj, f)) ? readFileSync(path.join(proj, f), 'utf8') : null);

const script = read(flag('script', 'audio/script.txt'));
if (!script) { console.error(`no script at ${path.join(proj, flag('script', 'audio/script.txt'))}`); process.exit(1); }
const words = JSON.parse(read('audio/vo.words.json') || 'null');
const cfg = JSON.parse(read('bramwell.config.json') || '{}');
const tone = flag('tone') || JSON.parse(read('audio/request.json') || '{}').cast?.tone || readTone(script)[0].tone;
const plan = direct(script, { words: Array.isArray(words) ? words : words?.words, tone, force: cfg.direction });

mkdirSync(path.join(proj, 'plan'), { recursive: true });
writeFileSync(path.join(proj, 'plan', 'direction.json'), JSON.stringify(plan, null, 2));
if (argv.includes('--json')) { console.log(JSON.stringify(plan, null, 2)); process.exit(0); }

const pad = (s, n) => String(s).padEnd(n).slice(0, n);
console.log(`hook     ${plan.hook.family} — ${plan.hook.why}`);
console.log(`opener   ${plan.opener.name} — ${plan.opener.why}`);
console.log(`set      ${plan.set.set} — ${plan.set.why}`);
console.log(`tone     ${tone} (energy ×${plan.energy}) · ${plan.duration}s · timing from ${words ? 'the voice' : 'an estimate (2.5 words/s)'}\n`);
console.log(`${pad('#', 3)}${pad('time', 13)}${pad('kind', 10)}${pad('pose', 9)}${pad('scribble', 22)}transition in`);
for (const b of plan.beats) console.log(`${pad(b.i + 1, 3)}${pad(`${b.start.toFixed(1)}–${b.end.toFixed(1)}s`, 13)}${pad(b.kind, 10)}${pad(b.pose, 9)}${pad(`${b.scribble.kind} "${b.stress.word}"`, 22)}${b.transitionIn ? `${b.transitionIn.name} @${b.transitionIn.at}s — ${b.transitionIn.why}` : '—'}`);
console.log(`\n${plan.cues.length} sound cues · written to ${path.join(proj, 'plan', 'direction.json')}`);
plan.notes.forEach(n => console.log(`note: ${n}`));
