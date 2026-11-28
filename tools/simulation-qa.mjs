// Sandbox-compatible deterministic rules checks; this does not replace Chromium integration QA.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../game/src/', import.meta.url));
/** Load the real classic scripts with an inert presentation host for rules-only testing. */
export function loadGame(context) {
    const events = {}, canvasEvents = {}, gradient = { addColorStop() { } };
    const ctx = context || new Proxy({}, { get(o, p) { if (p === 'createLinearGradient' || p === 'createRadialGradient')
            return () => gradient; return o[p] || (() => { }); }, set(o, p, v) { o[p] = v; return true; } });
    const canvas = { getContext: () => ctx, addEventListener: (k, f) => canvasEvents[k] = f, focus() { } };
    const world = { console, Math, Set, Object, Number, Array, String, Infinity, URLSearchParams, document: { getElementById: () => ({ textContent: '' }) }, devicePixelRatio: 1, addEventListener: (k, f) => events[k] = f };
    world.window = world;
    vm.createContext(world);
    for (const name of ['config', 'rng', 'input', 'audio', 'art', 'entities', 'level', 'physics', 'particles', 'ui', 'game'])
        vm.runInContext(fs.readFileSync(root + name + '.js', 'utf8'), world, { filename: name + '.js' });
    const game = new world.GB.Game(canvas);
    game.audio.start = () => { };
    return { world, game, events, canvasEvents };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const { game, world, events, canvasEvents } = loadGame();
    const report = { type: 'Rules simulation, not browser QA', shots: [], runs: [], lagRuns: [] };
    for (const shot of ['title', 'play1', 'play2', 'end']) {
        const r = game.stageShot(shot);
        report.shots.push({ shot, ...r });
        console.log(shot, r);
    }
    for (const seed of [271128, 1, 42, 123, 2026]) {
        game.seed = seed;
        game.reset('play');
        let n = 0, hits = [];
        while (game.mode === 'play' && n++ < 30000) {
            let lives = game.lives;
            game.step(world.GB.C.FIXED, game.pilot());
            if (lives > game.lives)
                hits.push({ x: Math.round(game.distance), type: game.hazards.find(h => h.hit && Math.abs(h.x - game.distance) < 200)?.type });
        }
        const result = { seed, mode: game.mode, seconds: game.elapsed, lives: game.lives, distance: game.distance, score: game.score, hits };
        report.runs.push(result);
        console.log(result);
    }
    for (const seed of [271128, 1, 42, 123, 2026]) {
        game.seed = seed;
        game.reset('play');
        let n = 0;
        while (game.mode === 'play' && n++ < 30000)
            game.step(world.GB.C.FIXED, game.pilot(null, 80));
        const result = { seed, mode: game.mode, seconds: game.elapsed, lives: game.lives, distance: game.distance };
        report.lagRuns.push(result);
        console.log('lag-80px', result);
    }
    fs.writeFileSync(new URL('../simulation-report.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
    assert.ok(report.runs.every(r => r.mode === 'escaped'), 'Pilot must finish every tested seed');
    assert.ok(report.runs.every(r => r.seconds >= 120 && r.seconds <= 180), 'Run should take 2–3 minutes');
    assert.ok(report.lagRuns.every(r => r.mode === 'escaped'), 'Lag-80px pilot must finish every tested seed');
    assert.ok(report.lagRuns.every(r => r.seconds >= 120 && r.seconds <= 180), 'Lagged run should take 2–3 minutes');
    assert.equal(report.shots[3].mode, 'escaped');
    game.reset('play');
    let n = 0;
    while (game.mode === 'play' && n++ < 30000)
        game.step(world.GB.C.FIXED, { jump: false, hold: false, duck: false, decoy: false });
    assert.equal(game.mode, 'caught');
    game.reset('play');
    game.step(.05, { jump: true, hold: true, duck: false, decoy: false });
    assert.ok(game.player.y < world.GB.C.GROUND);
    game.step(.05, { jump: true, hold: true, duck: false, decoy: false });
    assert.ok(game.player.flapped);
    game.reset('play');
    game.step(.05, { jump: false, hold: false, duck: true, decoy: false });
    assert.ok(game.player.duck);
    game.step(.05, { jump: false, hold: false, duck: false, decoy: true });
    assert.ok(game.cooldown > 5);
    assert.equal(game.decoys.length, 1);
    events.keydown({ code: 'KeyP', preventDefault() { } });
    game.shot = null;
    game.update(.01);
    assert.equal(game.mode, 'paused');
    let distance = game.distance;
    game.update(.1);
    assert.equal(game.distance, distance);
    events.keyup({ code: 'KeyP' });
    events.keydown({ code: 'Escape', preventDefault() { } });
    game.update(.01);
    assert.equal(game.mode, 'play');
    events.keydown({ code: 'KeyR', preventDefault() { } });
    game.update(.01);
    assert.equal(game.distance, 0);
    events.keyup({ code: 'KeyR' });
    canvasEvents.pointerdown({ preventDefault() { } });
    game.update(.05);
    assert.ok(game.cooldown > 5);
    events.keydown({ code: 'KeyM', preventDefault() { } });
    game.update(.01);
    assert.ok(game.audio.muted);
    report.controls = 'Jump, flap, slide, decoy, pointer, pause, resume, restart, mute passed in inert host';
    report.idleCaught = true;
    fs.writeFileSync(new URL('../simulation-report.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
    console.log('SIMULATION PASS');
}
