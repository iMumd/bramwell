#!/usr/bin/env node
// Bramwell Motion — deterministic renderer (Playwright + Chromium + FFmpeg).
//
//   node render.mjs <project> --stills 0,1.5,3 [--guides] [--sheet]
//   node render.mjs <project> --out renders/preview-v1.mp4 --scale 0.5 [--audio audio/mix.wav]
//   node render.mjs <project> --out renders/final-v1.mp4 --audio audio/mix.wav        (1080x1920)
//   node render.mjs <project> --out renders/overlay.mov --alpha                         (ProRes 4444)
//   node render.mjs <project> --out renders/overlay.webm --alpha                        (VP9 + alpha)
//   node render.mjs <project> --cues        (writes cache/cues.json for scripts/sound.mjs)
//
// <project> holds scene.js (and its assets). Every frame is a pure function
// of t, so any range can be re-rendered identically.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ENGINE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(ENGINE);
const argv = process.argv.slice(2);
const flag = (k) => argv.includes('--' + k);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const project = path.resolve(argv[0] && !argv[0].startsWith('--') ? argv[0] : '.');
if (!existsSync(path.join(project, 'scene.js'))) throw Error(`No scene.js in ${project}`);

function loadPlaywright() {
  const cands = [process.env.BRAMWELL_TOOLKIT, path.join(os.homedir(), '.cache/bramwell-motion/toolkit'), project, SKILL].filter(Boolean);
  for (const c of cands) { try { return createRequire(path.join(c, 'package.json'))('playwright'); } catch { /* next */ } }
  throw Error('Playwright not found. Run: node scripts/setup.mjs  (installs it into ~/.cache/bramwell-motion/toolkit)');
}
const FFMPEG = process.env.BRAMWELL_FFMPEG || 'ffmpeg';

// ---- tiny static server: /engine → engine, /brand → brand, /p → project
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2' };
const ROOTS = { engine: ENGINE, brand: path.join(SKILL, 'brand'), p: project };
const server = http.createServer(async (req, res) => {
  try {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname).split('/').filter(Boolean);
    const root = ROOTS[u.shift()];
    if (!root || u.some(s => s.startsWith('.')) || !MIME[path.extname(u.at(-1) || '')]) throw 0;
    const f = path.resolve(root, ...u);
    if (!f.startsWith(root + path.sep) || (await stat(f)).isDirectory()) throw 0;
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)], 'Cache-Control': 'no-store' }); res.end(await readFile(f));
  } catch { res.writeHead(404); res.end('not found'); }
});

const scale = Number(opt('scale', flag('stills') || opt('stills') ? 0.5 : 1));
const alpha = flag('alpha');
let browser, enc;
try {
  await new Promise((ok, no) => { server.once('error', no); server.listen(0, '127.0.0.1', ok); });
  const { chromium } = loadPlaywright();
  browser = await chromium.launch({ headless: true, ...(process.env.BRAMWELL_CHROMIUM ? { executablePath: process.env.BRAMWELL_CHROMIUM } : {}) });
  const page = await browser.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); }); // optional files (e.g. vo.words.json) may 404
  const qs = new URLSearchParams({ scene: '/p/scene.js', scale: String(scale), guides: flag('guides') ? '1' : '0', alpha: alpha ? '1' : '0' });
  await page.goto(`http://127.0.0.1:${server.address().port}/engine/stage.html?${qs}`);
  await page.waitForFunction(() => window.__ready === true || window.__error, {}, { timeout: 60000 });
  const err = await page.evaluate(() => window.__error);
  if (err) throw Error('Scene failed to load:\n' + err);
  const meta = await page.evaluate(() => window.__meta);
  // House rule: Bramwell always delivers Instagram Reel size — 1080×1920, 9:16.
  const REEL = { W: 1080, H: 1920 };
  if (((meta.W ?? 1080) !== REEL.W || (meta.H ?? 1920) !== REEL.H) && !flag('any-size'))
    throw Error(`Scene is ${meta.W}×${meta.H}. Bramwell reels are always 1080×1920 (9:16). Fix meta.W/H, or pass --any-size for a deliberate exception.`);
  const fps = Number(opt('fps', meta.fps || 30)), from = Number(opt('from', 0)), to = Number(opt('to', meta.duration));
  const frame = async (t, type) => {
    await page.evaluate(x => window.renderFrame(x), t);
    if (errors.length) throw Error(errors.join('\n'));
    const d = await page.evaluate(ty => window.grab(ty), type);
    return Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
  };

  if (flag('cues')) {
    const data = { meta, sound: await page.evaluate(() => window.__sound), cues: await page.evaluate(() => window.__cues()) };
    const f = path.resolve(project, 'cache/cues.json');
    await mkdir(path.dirname(f), { recursive: true });
    await writeFile(f, JSON.stringify(data, null, 1));
    console.log(`cues: ${data.cues.length} → ${path.relative(process.cwd(), f)}`);
  } else if (opt('stills')) {
    const ts = opt('stills') === 'auto' ? Array.from({ length: 12 }, (_, i) => +(from + ((to - from) * (i + 0.5)) / 12).toFixed(2)) : opt('stills').split(',').map(Number);
    const dir = path.resolve(project, opt('dir', 'cache/stills'));
    await mkdir(dir, { recursive: true });
    const files = [];
    for (const t of ts) { const f = path.join(dir, `t${t.toFixed(2).padStart(6, '0')}.png`); await writeFile(f, await frame(t, 'image/png')); files.push([t, f]); }
    console.log(`stills: ${files.length} → ${path.relative(process.cwd(), dir)}`);
    if (flag('sheet')) {
      // Compose the contact sheet in the page: 4 columns, timestamp under each frame.
      const cols = 4, cw = 360;
      await page.evaluate(({ ts, cols, cw }) => {
        const src = document.getElementById('c'), ch = Math.round(cw * src.height / src.width), lab = 44, pad = 12;
        const rows = Math.ceil(ts.length / cols), sh = document.createElement('canvas');
        sh.width = cols * (cw + pad) + pad; sh.height = rows * (ch + lab + pad) + pad;
        const g = sh.getContext('2d'); g.fillStyle = '#E2E5D3'; g.fillRect(0, 0, sh.width, sh.height);
        ts.forEach((t, i) => {
          window.renderFrame(t);
          const x = pad + (i % cols) * (cw + pad), y = pad + Math.floor(i / cols) * (ch + lab + pad);
          g.drawImage(src, x, y, cw, ch);
          g.fillStyle = '#2B2F25'; g.font = '600 20px Inter'; g.fillText(t.toFixed(2) + 's', x + 4, y + ch + 28);
        });
        window.__sheet = sh.toDataURL('image/png');
      }, { ts, cols, cw });
      const d = await page.evaluate(() => window.__sheet);
      const f = path.join(dir, 'sheet.png');
      await writeFile(f, Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'));
      console.log('sheet: ' + path.relative(process.cwd(), f));
    }
  } else {
    const out = path.resolve(project, opt('out', 'renders/preview.mp4'));
    if (existsSync(out) && !flag('overwrite')) throw Error(`${path.relative(process.cwd(), out)} exists — bump the version or pass --overwrite`);
    await mkdir(path.dirname(out), { recursive: true });
    const audio = opt('audio') ? path.resolve(project, opt('audio')) : null;
    if (audio && !existsSync(audio)) throw Error('audio not found: ' + audio);
    const n = Math.ceil((to - from) * fps - 1e-9);
    const a = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', 'pipe:0'];
    if (audio) a.push('-ss', String(from), '-t', String(to - from), '-i', audio);
    a.push('-map', '0:v:0');
    // Previews render faster at --scale < 1 but are still delivered at full reel size.
    if (scale !== 1 && !flag('any-size')) a.push('-vf', 'scale=1080:1920:flags=lanczos');
    if (audio) a.push('-map', '1:a:0', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-af', 'apad');
    const ext = path.extname(out);
    if (alpha && ext === '.mov') a.push('-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le');
    else if (alpha && ext === '.webm') a.push('-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '24');
    else a.push('-c:v', 'libx264', '-preset', scale < 1 ? 'veryfast' : 'slow', '-crf', scale < 1 ? '22' : '16', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart');
    a.push('-frames:v', String(n), '-shortest', out);
    enc = spawn(FFMPEG, a, { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((ok, no) => { enc.once('error', no); enc.once('close', c => (c === 0 ? ok() : no(Error('ffmpeg exited ' + c)))); });
    done.catch(() => {}); enc.stdin.on('error', () => {});
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const buf = await frame(from + i / fps, 'image/png');
      if (!enc.stdin.write(buf)) await Promise.race([once(enc.stdin, 'drain'), done]);
      if (i % Math.max(1, Math.round(fps * 2)) === 0) process.stdout.write(`\r  frame ${i + 1}/${n}`);
    }
    enc.stdin.end(); await done;
    console.log(`\r✓ ${path.relative(process.cwd(), out)} — ${n} frames @ ${fps}fps, scale ${scale}${audio ? ', with audio' : ', silent'} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
} finally {
  if (enc && enc.exitCode === null) enc.kill();
  if (browser) await browser.close();
  server.close();
}
