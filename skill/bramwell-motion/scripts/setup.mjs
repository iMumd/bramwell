#!/usr/bin/env node
// Bramwell Motion — preflight. Read-only unless you pass --install.
//   node setup.mjs            check node, ffmpeg, playwright, chromium, ElevenLabs key, sibling skills
//   node setup.mjs --install  install playwright@1.61.0 + chromium into ~/.cache/bramwell-motion/toolkit
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const TK = process.env.BRAMWELL_TOOLKIT || path.join(os.homedir(), '.cache/bramwell-motion/toolkit');
const ok = (b, label, hint = '') => console.log(`${b ? '✓' : '✗'} ${label}${!b && hint ? `\n    → ${hint}` : ''}`);
const has = (cmd, args = ['-version']) => spawnSync(cmd, args, { encoding: 'utf8' }).status === 0;

if (process.argv.includes('--install')) {
  mkdirSync(TK, { recursive: true });
  if (!existsSync(path.join(TK, 'package.json'))) writeFileSync(path.join(TK, 'package.json'), '{"name":"bramwell-toolkit","private":true}');
  spawnSync('npm', ['i', '--silent', 'playwright@1.61.0'], { cwd: TK, stdio: 'inherit' });
  spawnSync('npx', ['playwright', 'install', 'chromium'], { cwd: TK, stdio: 'inherit' });
}

const [maj] = process.versions.node.split('.').map(Number);
ok(maj >= 18, `node ${process.versions.node}`, 'Node 18+ required');
ok(has(process.env.BRAMWELL_FFMPEG || 'ffmpeg'), 'ffmpeg', 'install ffmpeg (apt install ffmpeg / brew install ffmpeg)');
let pw = null;
try { pw = createRequire(path.join(TK, 'package.json'))('playwright'); } catch { /* none */ }
ok(!!pw, `playwright in ${TK}`, 'node setup.mjs --install');
if (pw) {
  let exe = process.env.BRAMWELL_CHROMIUM; try { exe = exe || pw.chromium.executablePath(); } catch { /* */ }
  ok(exe && existsSync(exe), 'chromium for playwright', 'node setup.mjs --install   (or set BRAMWELL_CHROMIUM)');
}
ok(!!process.env.ELEVENLABS_API_KEY, 'ELEVENLABS_API_KEY set (value hidden)', 'optional: voice/SFX/music via ElevenLabs. Without it the procedural kit still covers SFX + music bed.');
const skills = path.join(os.homedir(), '.claude/skills');
ok(existsSync(path.join(skills, 'khaam-motion')), 'sibling: khaam-motion (Arabic kinetic type)', 'optional');
console.log('ℹ hyperframes: available when the HyperFrames plugin is installed in Claude Code (HTML→video, block registry).');
