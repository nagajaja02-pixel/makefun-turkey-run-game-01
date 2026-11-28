// Capture deterministic states directly from the real offline game, without editing the renders.
import { chromium } from 'playwright';
import { readFile, mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const shots = JSON.parse(await readFile(new URL('shots.json', import.meta.url), 'utf8'));
await mkdir(new URL('screenshots/', root), { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [], remote = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:'))
    remote.push(r.url()); });
for (const shot of shots) {
    await page.goto(new URL('game/index.html' + shot.query, root).href);
    await page.waitForFunction(() => window.gameReady);
    const path = fileURLToPath(new URL('screenshots/' + shot.name, root));
    let bytes;
    for (const quality of [85, 78, 70, 60]) {
        await page.screenshot({ path, type: 'jpeg', quality });
        bytes = (await stat(path)).size;
        if (bytes <= 256 * 1024)
            break;
    }
    if (bytes > 256 * 1024)
        throw new Error('Screenshot over cap: ' + path);
    console.log(JSON.stringify({ name: shot.name, bytes, dimensions: '1280x720', state: await page.evaluate(() => window.shotResult) }));
}
await browser.close();
if (errors.length || remote.length)
    throw new Error(JSON.stringify({ errors, remote }));
