#!/usr/bin/env node
// Bramwell Motion — finish a rendered reel for posting.
//   node finish.mjs <proj> --in renders/x-v3.mp4 [--out final/x.mp4] [--speed 1.1] [--cover 0] [--caption plan/caption.txt]
// 1. optional speed-up (picture + voice together, pitch kept): 1.05–1.1 tightens pacing
//    without sounding fast; Reels rewards shorter watch-through.
// 2. cover.jpg from a frame (default 0 = the hook poster, which is what the grid shows).
// 3. copies the post caption next to the video if given.
// 4. checks: 1080×1920, 30 fps, duration, integrated loudness / true peak.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const proj = args[0];
const input = opt('--in');
if (!proj || !input) { console.error('usage: finish.mjs <proj> --in renders/x.mp4 [--out final/x.mp4] [--speed 1.1] [--cover 0] [--caption plan/caption.txt]'); process.exit(1); }
const inP = path.resolve(proj, input);
if (!existsSync(inP)) { console.error(`✗ ${inP} not found`); process.exit(1); }
const name = path.basename(input).replace(/-v\d+(?=\.mp4$)/, '');
const outP = path.resolve(proj, opt('--out', path.join('final', name)));
const speed = Number(opt('--speed', 1));
const coverAt = Number(opt('--cover', 0));
mkdirSync(path.dirname(outP), { recursive: true });
const ff = (a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });

// 1 · speed (or a clean copy)
if (speed !== 1) {
  if (speed < 0.5 || speed > 2) { console.error('✗ --speed must be 0.5–2'); process.exit(1); }
  ff(['-i', inP, '-filter_complex', `[0:v]setpts=PTS/${speed},fps=30[v];[0:a]atempo=${speed}[a]`, '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', outP]);
} else if (inP !== outP) copyFileSync(inP, outP);

// 2 · cover
const cover = path.join(path.dirname(outP), 'cover.jpg');
ff(['-ss', String(coverAt), '-i', outP, '-frames:v', '1', '-q:v', '2', cover]);

// 3 · caption
const cap = opt('--caption');
if (cap && existsSync(path.resolve(proj, cap))) copyFileSync(path.resolve(proj, cap), path.join(path.dirname(outP), 'caption.txt'));

// 4 · checks
const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', outP]).toString());
const v = probe.streams.find(s => s.codec_type === 'video'), dur = Number(probe.format.duration);
const [n, d] = (v.r_frame_rate || '30/1').split('/').map(Number);
let lufs = null, tp = null;
try {
  const r = execFileSync('sh', ['-c', 'ffmpeg -hide_banner -nostats -i "$0" -af ebur128=peak=true -f null - 2>&1 | tail -14', outP]).toString();
  lufs = Number((r.match(/I:\s+(-?[\d.]+) LUFS/) || [])[1]); tp = Number((r.match(/Peak:\s+(-?[\d.]+) dBFS/) || [])[1]);
} catch { /* loudness optional */ }
const ok = (b) => (b ? '✓' : '✗');
const sizeOk = v.width === 1080 && v.height === 1920, fpsOk = Math.abs(n / d - 30) < 0.01;
console.log(`${ok(sizeOk)} ${v.width}×${v.height}   ${ok(fpsOk)} ${(n / d).toFixed(2)} fps   ${dur.toFixed(2)} s${speed !== 1 ? ` (×${speed})` : ''}`);
if (Number.isFinite(lufs)) console.log(`${ok(lufs > -16 && lufs < -12)} ${lufs} LUFS integrated (target −14)   ${ok(tp <= -1)} ${tp} dBTP peak (≤ −1)`);
console.log(`${ok(dur <= 60)} under 60 s${dur > 35 ? '  · note: over 35 s, cut harder if the middle sags' : ''}`);
console.log(`→ ${path.relative(process.cwd(), outP)}\n→ ${path.relative(process.cwd(), cover)}${cap ? '\n→ caption.txt' : ''}`);
if (!sizeOk || !fpsOk) process.exit(2);
