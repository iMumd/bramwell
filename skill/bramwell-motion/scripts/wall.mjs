#!/usr/bin/env node
// Bramwell Motion — the proof wall: up to nine finished reels tiled 3×3 on a dark or
// paper ground, starting zoomed in on the centre tile and pulling out to the whole wall.
// Use it as the "and all of these" beat of a promo, then lay a transparent text layer
// (render.mjs --alpha) on top.
//   node wall.mjs --out cache/wall.mp4 --dur 8 a.mp4@12 b.mp4@5 c.mp4 … [--bg 0x141510] [--from 2.41] [--pull 1.3]
// Each input may carry @start (seconds into that reel). The 5th input is the centre tile.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const flags = new Set(['--out', '--dur', '--bg', '--from', '--pull']);
const inputs = args.filter((a, i) => !a.startsWith('--') && !flags.has(args[i - 1]));
const out = opt('--out'), dur = Number(opt('--dur', 8)), bg = opt('--bg', '0x141510');
const from = Number(opt('--from', 2.41)), pull = Number(opt('--pull', 1.3));
if (!out || inputs.length < 1 || inputs.length > 9) { console.error('usage: wall.mjs --out cache/wall.mp4 --dur 8 a.mp4@12 … (1–9 reels)'); process.exit(1); }

const list = inputs.map(s => { const [f, at] = s.split('@'); return { f, at: Number(at ?? 0) }; });
for (const { f } of list) if (!existsSync(f)) { console.error(`✗ ${f} not found`); process.exit(1); }
while (list.length < 9) list.push(list[list.length % inputs.length]);   // repeat to fill the grid

// built at 2× (2160×3840) so the pull-out stays sharp; tiles 680×1208 with 30 px gutters
const TW = 680, TH = 1208, GX = [30, 740, 1450], GY = [54, 1316, 2578];
const fps = 30, frames = Math.round(pull * fps);
const tiles = list.map((x, i) => `[${i}:v]trim=${x.at}:${x.at + dur},setpts=PTS-STARTPTS,scale=${TW}:${TH},setsar=1[t${i}]`).join(';');
const layout = GY.flatMap(y => GX.map(x => `${x}_${y}`)).join('|');
const zoom = `zoompan=z='${from}-${from - 1}*(1-pow(1-min(1\\,on/${frames})\\,3))':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=1080x1920:fps=${fps}`;
const graph = `${tiles};color=c=${bg}:s=2160x3840:r=${fps}:d=${dur}[bg];` +
  `${list.map((_, i) => `[t${i}]`).join('')}xstack=inputs=9:layout=${layout}:fill=${bg}[m];[bg][m]overlay=0:0:shortest=1,${zoom}[v]`;
mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
execFileSync('ffmpeg', ['-v', 'error', '-y', ...list.flatMap(x => ['-i', x.f]), '-filter_complex', graph, '-map', '[v]', '-t', String(dur),
  '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', out], { stdio: 'inherit' });
console.log(`✓ ${out} · 1080×1920 · ${dur} s · ${inputs.length} reel(s), pull-out ${from}× → 1× over ${pull} s`);
