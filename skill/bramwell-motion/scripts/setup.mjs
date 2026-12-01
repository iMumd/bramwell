#!/usr/bin/env node
// Bramwell Motion — setup.
//
//   node setup.mjs                 check everything; on a terminal, offer to fix what's missing
//   node setup.mjs --install       install playwright@1.61.0 + chromium into ~/.cache/bramwell-motion/toolkit
//   node setup.mjs --key           (re)enter your ElevenLabs API key (hidden input, verified, saved 600)
//   node setup.mjs --voice auto|<voice id>   set the default narrator ('auto' casts per script)
//   node setup.mjs --check         read-only, never prompts (CI / Claude)
//
// Your key is stored in ~/.config/bramwell-motion/credentials.json (chmod 600) unless
// ELEVENLABS_API_KEY is already set in the environment. It is never printed.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { elevenKey, saveElevenKey, userConfig, saveUserConfig, CREDENTIALS, USER_CONFIG } from './lib/config.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TK = process.env.BRAMWELL_TOOLKIT || path.join(os.homedir(), '.cache/bramwell-motion/toolkit');
const argv = process.argv.slice(2), flag = (k) => argv.includes('--' + k);
const opt = (k) => { const i = argv.indexOf('--' + k); return i < 0 ? undefined : argv[i + 1]; };
const interactive = process.stdin.isTTY && process.stdout.isTTY && !flag('check');
const ok = (b, label, hint = '') => { console.log(`${b ? '✓' : '✗'} ${label}${!b && hint ? `\n    → ${hint}` : ''}`); return b; };
const has = (cmd, args = ['-version']) => spawnSync(cmd, args, { encoding: 'utf8' }).status === 0;

function ask(q, { hidden = false } = {}) {
  return new Promise((resolve) => {
    process.stdout.write(q);
    const stdin = process.stdin; let buf = '';
    stdin.setRawMode?.(true); stdin.resume(); stdin.setEncoding('utf8');
    const onData = (ch) => {
      for (const c of ch) {
        if (c === '\r' || c === '\n') { stdin.setRawMode?.(false); stdin.pause(); stdin.off('data', onData); process.stdout.write('\n'); return resolve(buf.trim()); }
        if (c === '\u0003') { process.stdout.write('\n'); process.exit(130); }
        if (c === '\u007f' || c === '\b') { if (buf) { buf = buf.slice(0, -1); if (!hidden) process.stdout.write('\b \b'); } continue; }
        buf += c; process.stdout.write(hidden ? '•' : c);
      }
    };
    stdin.on('data', onData);
  });
}

async function verifyKey(key) {
  try {
    const r = await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: { 'xi-api-key': key } });
    if (!r.ok) return { ok: false, why: `HTTP ${r.status}` };
    const d = await r.json();
    return { ok: true, tier: d.tier, left: d.character_limit - d.character_count };
  } catch (e) { return { ok: false, why: 'network error' }; }
}

async function enterKey() {
  console.log('\nElevenLabs powers narration, sound effects and music.');
  console.log('Create a key at https://elevenlabs.io/app/settings/api-keys (needs Text to Speech, Sound Effects, Music, Voices read, User read).');
  const key = await ask('Paste your API key (hidden, Enter to skip): ', { hidden: true });
  if (!key) { console.log('  skipped. The offline procedural kit still covers effects and a music bed.'); return false; }
  const v = await verifyKey(key);
  if (!v.ok) { console.log(`  ✗ ElevenLabs refused that key (${v.why}). Nothing was saved.`); return false; }
  saveElevenKey(key);
  console.log(`  ✓ verified (${v.tier} plan, ${v.left.toLocaleString()} characters left) and saved to ${CREDENTIALS.replace(os.homedir(), '~')} (600)`);
  return true;
}

async function chooseVoice() {
  const voices = JSON.parse(readFileSync(path.join(HERE, '../audio/voices.json'), 'utf8')).voices;
  console.log('\nDefault narrator:\n  0) auto — Bramwell casts the voice per script (recommended)');
  voices.forEach((v, i) => console.log(`  ${i + 1}) ${v.name} — ${v.accent}, ${v.description}`));
  const a = await ask(`Choose 0-${voices.length} [0]: `);
  const n = Number(a || 0), voice = n > 0 && voices[n - 1] ? voices[n - 1].id : 'auto';
  saveUserConfig({ voice });
  console.log(`  ✓ default voice: ${voice === 'auto' ? 'auto (cast per script)' : voices[n - 1].name}`);
}

// ---------------------------------------------------------------- run
if (flag('install')) {
  mkdirSync(TK, { recursive: true });
  if (!existsSync(path.join(TK, 'package.json'))) writeFileSync(path.join(TK, 'package.json'), '{"name":"bramwell-toolkit","private":true}');
  spawnSync('npm', ['i', '--silent', 'playwright@1.61.0'], { cwd: TK, stdio: 'inherit' });
  spawnSync('npx', ['playwright', 'install', 'chromium'], { cwd: TK, stdio: 'inherit' });
}
if (opt('voice')) { saveUserConfig({ voice: opt('voice') }); console.log(`✓ default voice → ${opt('voice')}`); }

console.log('Bramwell Motion — setup\n');
const [maj] = process.versions.node.split('.').map(Number);
ok(maj >= 18, `node ${process.versions.node}`, 'Node 18+ required');
ok(has(process.env.BRAMWELL_FFMPEG || 'ffmpeg'), 'ffmpeg', 'install ffmpeg (apt install ffmpeg / brew install ffmpeg)');
let pw = null;
try { pw = createRequire(path.join(TK, 'package.json'))('playwright'); } catch { /* none */ }
const pwOk = ok(!!pw, `playwright in ${TK.replace(os.homedir(), '~')}`, 'node setup.mjs --install');
if (pw) {
  let exe = process.env.BRAMWELL_CHROMIUM; try { exe = exe || pw.chromium.executablePath(); } catch { /* */ }
  ok(exe && existsSync(exe), 'chromium for playwright', 'node setup.mjs --install   (or set BRAMWELL_CHROMIUM)');
}
let { key, source } = elevenKey();
ok(!!key, `ElevenLabs key ${key ? `(${source === 'env' ? 'from ELEVENLABS_API_KEY' : 'from ' + CREDENTIALS.replace(os.homedir(), '~')}, hidden)` : 'not set'}`, 'node setup.mjs --key');
const cfg = userConfig();
console.log(`• default voice: ${cfg.voice === 'auto' ? 'auto (cast per script)' : cfg.voice}   · model ${cfg.model}   · music ${cfg.music}`);

if (interactive) {
  if (!pwOk) { const a = await ask('\nInstall Playwright + Chromium now? [Y/n] '); if (!/^n/i.test(a)) spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--install', '--check'], { stdio: 'inherit' }); }
  if (flag('key') || (!key && source !== 'env')) { if (await enterKey()) key = 'set'; }
  if (key && (flag('key') || !existsSync(USER_CONFIG))) await chooseVoice();
  console.log('\nReady. Ask Claude: "Make a Bramwell reel about …"');
} else if (flag('key')) {
  console.log('\n--key needs an interactive terminal. In Claude Code, type:  ! node <skill>/scripts/setup.mjs --key');
}
