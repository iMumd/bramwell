#!/usr/bin/env node
// Bramwell Motion — scaffold a new reel project.
//   node new.mjs <dir> [--title "Opening reel"] [--format reel|talking-head]
// Formats live in templates/<format>/ (see reference/formats.md).
import { cp, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [dir] = process.argv.slice(2);
const i = process.argv.indexOf('--title'), title = i > 0 ? process.argv[i + 1] : 'Untitled reel';
const fi = process.argv.indexOf('--format'), format = fi > 0 ? process.argv[fi + 1] : 'reel';
if (!dir || dir.startsWith('--')) { console.log('usage: node new.mjs <dir> [--title "…"] [--format reel|talking-head]'); process.exit(1); }
if (!existsSync(path.join(SKILL, 'templates', format))) { console.error(`unknown format "${format}"; see ${path.join(SKILL, 'templates')}`); process.exit(1); }
const dest = path.resolve(dir);
if (existsSync(path.join(dest, 'scene.js'))) { console.error('refusing: a scene.js already exists in ' + dest); process.exit(1); }
await cp(path.join(SKILL, 'templates', format), dest, { recursive: true, errorOnExist: true, force: false });
for (const f of ['plan/brief.md', 'scene.js']) {
  const p = path.join(dest, f); if (!existsSync(p)) continue;
  await writeFile(p, (await readFile(p, 'utf8')).replaceAll('{{TITLE}}', title).replaceAll('{{DATE}}', new Date().toISOString().slice(0, 10)));
}
console.log(`✓ ${path.relative(process.cwd(), dest) || '.'} — next: fill plan/brief.md, write audio/script.txt, edit scene.js`);
