// Measure real Chromium frame time for the title screen, both staged play scenes and a live run.
import { chromium } from 'playwright';
const root = new URL('../', import.meta.url);
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));

/** Record requestAnimationFrame timestamps for `seconds`, then return frame-time stats. */
async function measure(name, seconds) {
  const stamps = await page.evaluate(async secs => {
    const stamps = [];
    const start = performance.now();
    await new Promise(resolve => {
      const tick = now => {
        stamps.push(now);
        if (now - start < secs * 1000)
          requestAnimationFrame(tick);
        else
          resolve();
      };
      requestAnimationFrame(tick);
    });
    return stamps;
  }, seconds);
  const deltas = [];
  for (let i = 1; i < stamps.length; i++)
    deltas.push(stamps[i] - stamps[i - 1]);
  deltas.sort((a, b) => a - b);
  const avg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
  const p95 = deltas[Math.floor(deltas.length * .95)];
  const max = deltas[deltas.length - 1];
  const over = deltas.filter(d => d > 16.7).length;
  console.log(JSON.stringify({
    scene: name, frames: deltas.length, avgMs: +avg.toFixed(2), fps: +(1000 / avg).toFixed(1),
    p95Ms: +p95.toFixed(2), maxMs: +max.toFixed(2), overBudget: over,
    overPct: +(100 * over / deltas.length).toFixed(1)
  }));
}

for (const shot of ['title', 'play1', 'play2']) {
  await page.goto(new URL('game/index.html?shot=' + shot, root).href);
  await page.waitForFunction(() => window.gameReady);
  await measure(shot, 8);
}
// Live run: start with Space, let the turkey run unassisted until it is caught.
await page.goto(new URL('game/index.html', root).href);
await page.waitForFunction(() => window.gameReady);
await page.keyboard.press('Space');
await measure('live-run', 20);
await browser.close();
if (errors.length)
  throw new Error(JSON.stringify(errors));
console.log('frame-time: done, zero page errors');
