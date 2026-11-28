// Split the frame budget: time the game's own JS (frame()) versus the browser's rAF cadence.
import { chromium } from 'playwright';
const root = new URL('../', import.meta.url);
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
for (const shot of ['play1', 'play2']) {
  await page.goto(new URL('game/index.html?shot=' + shot, root).href);
  await page.waitForFunction(() => window.gameReady);
  const stats = await page.evaluate(async () => {
    const game = window.game;
    const orig = game.frame;
    let jsTotal = 0, jsCount = 0, jsMax = 0;
    game.frame = function (now) {
      const t0 = performance.now();
      const r = orig.call(this, now);
      const dt = performance.now() - t0;
      jsTotal += dt;
      jsCount++;
      if (dt > jsMax)
        jsMax = dt;
      return r;
    };
    const stamps = [];
    const start = performance.now();
    await new Promise(resolve => {
      const tick = now => {
        stamps.push(now);
        if (now - start < 8000)
          requestAnimationFrame(tick);
        else
          resolve();
      };
      requestAnimationFrame(tick);
    });
    const deltas = [];
    for (let i = 1; i < stamps.length; i++)
      deltas.push(stamps[i] - stamps[i - 1]);
    deltas.sort((a, b) => a - b);
    const avg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
    return {
      scene: 'JS',
      jsAvgMs: +(jsTotal / jsCount).toFixed(2), jsMaxMs: +jsMax.toFixed(2), jsCalls: jsCount,
      rafAvgMs: +avg.toFixed(2), rafFps: +(1000 / avg).toFixed(1),
      rafP95Ms: +deltas[Math.floor(deltas.length * .95)].toFixed(2)
    };
  });
  console.log(JSON.stringify({ scene: shot, ...stats }));
}
await browser.close();
if (errors.length)
  throw new Error(JSON.stringify(errors));
