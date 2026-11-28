// Browser integration QA: local-only requests, real inputs, complete course and file compatibility.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile, writeFile, stat } from 'node:fs/promises';
const root = new URL('../', import.meta.url), browser = await chromium.launch({ args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage();
const errors = [], remote = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error')
    errors.push(m.text()); });
page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('http://127.0.0.1:8080/'))
    remote.push(r.url()); });
const report = { shots: [], controls: {}, network: {}, run: {} };
for (const shot of ['title', 'play1', 'play2', 'end']) {
    await page.goto(new URL('game/index.html?shot=' + shot + '&seed=271128', root).href);
    await page.waitForFunction(() => window.gameReady);
    const state = await page.evaluate(() => ({ mode: game.mode, frames: game.frames, result: shotResult }));
    await page.waitForTimeout(100);
    assert.ok(await page.evaluate(n => game.frames > n, state.frames));
    assert.equal(state.mode, shot === 'title' ? 'title' : shot === 'end' ? 'escaped' : 'play');
    report.shots.push({ shot, ...state.result });
}
await page.goto('http://127.0.0.1:8080/');
await page.waitForFunction(() => window.gameReady);
await page.keyboard.press('Enter');
await page.waitForTimeout(100);
assert.equal(await page.evaluate(() => game.mode), 'play');
await page.keyboard.down('Space');
await page.waitForTimeout(200);
assert.ok(await page.evaluate(() => game.player.y < GB.C.GROUND - 50));
await page.keyboard.up('Space');
await page.keyboard.press('Space');
await page.waitForTimeout(40);
assert.ok(await page.evaluate(() => game.player.flapped));
await page.keyboard.press('KeyP');
await page.waitForFunction(() => game.mode === 'paused');
assert.equal(await page.evaluate(() => game.mode), 'paused');
const frozen = await page.evaluate(() => game.distance);
await page.waitForTimeout(120);
assert.equal(await page.evaluate(() => game.distance), frozen);
await page.keyboard.press('Escape');
await page.waitForFunction(() => game.mode === 'play');
assert.equal(await page.evaluate(() => game.mode), 'play');
await page.keyboard.press('KeyR');
await page.waitForTimeout(20);
assert.ok(await page.evaluate(() => game.distance < 50 && game.lives === 5));
await page.keyboard.down('ArrowDown');
await page.waitForTimeout(40);
assert.ok(await page.evaluate(() => game.player.duck));
await page.keyboard.up('ArrowDown');
await page.mouse.click(900, 400);
await page.waitForTimeout(40);
assert.ok(await page.evaluate(() => game.cooldown > 5));
await page.keyboard.press('KeyM');
await page.waitForFunction(() => game.audio.muted);
assert.ok(await page.evaluate(() => game.audio.muted));
await page.keyboard.press('KeyM');
await page.waitForFunction(() => !game.audio.muted);
assert.ok(await page.evaluate(() => !game.audio.muted));
await page.keyboard.press('KeyR');
await page.keyboard.press('KeyX');
await page.waitForTimeout(40);
assert.ok(await page.evaluate(() => game.cooldown > 5));
report.controls = { start: true, jump: true, flap: true, slide: true, mouseDecoy: true, keyboardDecoy: true, pause: true, resume: true, restart: true, mute: true };
// Use precisely the same deterministic steps and controls as live play, without waiting 150 wall seconds.
report.run = await page.evaluate(() => { game.reset('play'); let count = 0; const checkpoints = []; while (game.mode === 'play' && count++ < 30000) {
    const old = game.biome;
    game.step(GB.C.FIXED, game.pilot());
    if (old !== game.biome)
        checkpoints.push({ biome: game.biome, lives: game.lives });
} return { mode: game.mode, seconds: game.elapsed, lives: game.lives, score: game.score, distance: game.distance, checkpoints, steps: count }; });
assert.equal(report.run.mode, 'escaped');
assert.ok(report.run.seconds >= 120 && report.run.seconds <= 180);
// An idle player must also reach the comic caught state naturally.
report.caught = await page.evaluate(() => { game.reset('play'); let n = 0; while (game.mode === 'play' && n++ < 30000)
    game.step(GB.C.FIXED, { jump: false, hold: false, duck: false, decoy: false }); game.draw(); return { mode: game.mode, seconds: game.elapsed, lives: game.lives }; });
assert.equal(report.caught.mode, 'caught');
await page.screenshot({ path: '/tmp/gobbleston-caught.png' });
// Decode JPEG SOF headers locally: HTTP pages intentionally cannot read file: resources.
for (const shot of JSON.parse(await readFile(new URL('shots.json', import.meta.url), 'utf8'))) {
    const data = await readFile(new URL('screenshots/' + shot.name, root));
    assert.ok(data.length <= 262144);
    let dimensions;
    for (let i = 2; i < data.length;) {
        if (data[i++] !== 255)
            continue;
        const marker = data[i++];
        if (marker === 216 || marker === 217)
            continue;
        const length = data.readUInt16BE(i);
        if ([192, 193, 194].includes(marker)) {
            dimensions = [data.readUInt16BE(i + 5), data.readUInt16BE(i + 3)];
            break;
        }
        i += length;
    }
    assert.deepEqual(dimensions, [1280, 720]);
}
assert.deepEqual(errors, []);
assert.deepEqual(remote, []);
report.network = { errors, nonLocalRequests: remote };
await browser.close();
await writeFile(new URL('qa-report.json', root), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
