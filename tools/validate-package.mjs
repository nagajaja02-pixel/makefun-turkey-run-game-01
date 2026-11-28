// Check local asset containment, syntax, screenshot limits and reproducible dossier bytes.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { buildDossier } from '../vendor/makefun-game.ts';
const root = fileURLToPath(new URL('../', import.meta.url));
const game = path.join(root, 'game');
const files = [];
let entries = 0;
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name), stat = fs.lstatSync(full);
    assert.ok(!stat.isSymbolicLink(), 'No symlinks allowed');
    assert.ok(Buffer.byteLength(path.relative(game, full)) <= 1000);
    entries++;
    if (stat.isDirectory()) walk(full);
    else { assert.ok(stat.isFile()); files.push({ path: full, bytes: stat.size }); }
  }
}
walk(game);
const bytes = files.reduce((sum, f) => sum + f.bytes, 0);
assert.ok(entries <= 993 && bytes <= 50331648);
const html = fs.readFileSync(path.join(game, 'index.html'), 'utf8');
assert.ok(Buffer.byteLength(html) <= 1048576);
assert.ok(!/type=["']module/.test(html), 'Use classic scripts');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m => m[1]);
assert.equal(scripts.length, 12);
for (const src of scripts) {
  const file = path.resolve(game, src);
  assert.ok(file.startsWith(game + path.sep) && fs.statSync(file).isFile());
  const code = fs.readFileSync(file, 'utf8');
  new vm.Script(code, { filename: file });
  assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket|EventSource|localStorage|sessionStorage)\b/.test(code));
  assert.ok(!/https?:\/\//.test(code));
}
const screenshots = fs.readdirSync(path.join(root, 'screenshots')).map(name => {
  const data = fs.readFileSync(path.join(root, 'screenshots', name));
  assert.ok(/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name));
  assert.ok(data.length <= 262144);
  assert.equal(data.readUInt16BE(0), 0xffd8);
  let width, height;
  for (let i = 2; i < data.length;) {
    if (data[i++] !== 255) continue;
    const marker = data[i++];
    if (marker === 216 || marker === 217) continue;
    const length = data.readUInt16BE(i);
    if ([192, 193, 194].includes(marker)) { height = data.readUInt16BE(i + 3); width = data.readUInt16BE(i + 5); break; }
    i += length;
  }
  assert.equal(width, 1280); assert.equal(height, 720);
  return { name, bytes: data.length, width, height };
});
assert.equal(screenshots.length, 4);
const options = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 };
const out = path.join(root, 'out');
const rebuilt = buildDossier(out, options);
assert.ok(fs.readFileSync(path.join(out, 'dossier.json')).equals(Buffer.from(rebuilt)), 'Dossier must match rebuilt canonical bytes');
assert.ok(Buffer.byteLength(rebuilt) <= 1572864);
for (const file of files) assert.ok(fs.readFileSync(file.path).equals(fs.readFileSync(path.join(out, 'game', path.relative(game, file.path)))));
const report = { status: 'pass', gameFiles: files.length, gameEntries: entries, gameBytes: bytes, classicScripts: scripts.length, syntax: 'pass', references: 'All static script references are inside game/', networkSourceAudit: 'No external URLs, networking APIs or storage APIs; browser request audit blocked', screenshots, dossierBytes: Buffer.byteLength(rebuilt), dossierRebuildMatches: true };
fs.writeFileSync(path.join(root, 'package-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
