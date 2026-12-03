#!/usr/bin/env node
// Bramwell Motion — list the narration words with their index and time, so a
// scene can anchor beats with voiceTrack().W(i) instead of guessing.
//   node words.mjs <proj> [--offset 0.2] [--find "here's the fix"] [--json]
// Times include the offset (use the scene's sound.voiceAt) so they match t.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const proj = args.find(a => !a.startsWith('--') && !/^-?\d/.test(a) && args[args.indexOf(a) - 1] !== '--find');
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
if (!proj) { console.error('usage: words.mjs <proj> [--offset 0.2] [--find "phrase"] [--json]'); process.exit(1); }

const file = path.join(proj, 'audio', 'vo.words.json');
let words;
try { words = JSON.parse(await readFile(file, 'utf8')); }
catch { console.error(`✗ ${file} not found: run eleven.mjs tts first.`); process.exit(1); }

const off = Number(opt('--offset', 0));
const norm = s => s.toLowerCase().replace(/[^a-z0-9'’]+/g, '').replace(/’/g, "'");
const rows = words.map((w, i) => ({ i, start: +(w.start + off).toFixed(2), end: +(w.end + off).toFixed(2), w: w.w }));

const q = opt('--find');
if (q) {
  const target = q.split(/\s+/).map(norm);
  const hits = rows.filter((r, i) => target.every((tk, k) => norm(rows[i + k]?.w ?? '') === tk));
  if (!hits.length) { console.error(`✗ "${q}" not found`); process.exit(1); }
  hits.forEach(h => console.log(`W(${h.i})  ${h.start.toFixed(2)} s  "${q}"`));
  process.exit(0);
}
if (args.includes('--json')) { console.log(JSON.stringify(rows)); process.exit(0); }

// sentences on their own lines: "i:time word" … makes beats easy to read
let line = [];
const flush = () => { if (line.length) console.log(line.join('  ')); line = []; };
rows.forEach(r => { line.push(`${r.i}:${r.start.toFixed(2)} ${r.w}`); if (/[.?!]$/.test(r.w)) flush(); });
flush();
console.log(`\n${rows.length} words · ends ${rows.at(-1)?.end.toFixed(2)} s · offset ${off}`);
