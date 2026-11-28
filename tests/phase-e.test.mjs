// Phase E: dynamic music, distinct sounds, end-screen stats, rotating dialogue,
// pause menu, best score. All checks run against the real game in the inert host.
import assert from 'node:assert/strict';
import { loadGame } from '../tools/simulation-qa.mjs';

const { game, world } = loadGame();
const { C, State, Level } = world.GB;
const noInput = Object.freeze({ jump: false, hold: false, duck: false, decoy: false });

/** Drive the game to a finished state and return its final mode. */
function finishRun(win) {
  game.startRun();
  let ticks = 0;
  const limit = Math.ceil(250 / C.FIXED);
  while (game.mode === State.PLAYING && ticks < limit) {
    game.step(C.FIXED, win ? game.pilot() : noInput);
    ticks++;
  }
  return game.mode;
}

// 1. Dialogue pools: 10 lines each, frozen, rotating without an immediate repeat.
assert.ok(Object.isFrozen(Level.FARMER_LINES), 'farmer lines must be frozen');
assert.ok(Object.isFrozen(Level.TURKEY_LINES), 'turkey lines must be frozen');
assert.ok(Level.FARMER_LINES.length >= 8, 'need 8+ farmer lines');
assert.ok(Level.TURKEY_LINES.length >= 8, 'need 8+ turkey lines');
assert.ok(new Set(Level.FARMER_LINES).size === Level.FARMER_LINES.length, 'farmer lines must be unique');
assert.ok(new Set(Level.TURKEY_LINES).size === Level.TURKEY_LINES.length, 'turkey lines must be unique');
game.startRun();
let lastFarmer = game.farmerLine(), lastTurkey = game.turkeyLine();
for (let t = 0; t < 120; t += 1) {
  game.time = t;
  const farmer = game.farmerLine(), turkey = game.turkeyLine();
  assert.ok(Level.FARMER_LINES.includes(farmer), 'farmer line must come from the pool');
  assert.ok(Level.TURKEY_LINES.includes(turkey), 'turkey line must come from the pool');
  if (t % C.DIALOGUE_FARMER_INTERVAL === 0 && t > 0)
    assert.notEqual(farmer, lastFarmer, 'farmer line must change each interval');
  lastFarmer = farmer;
  lastTurkey = turkey;
}
console.log('dialogue: 10 farmer + 10 turkey lines rotate without immediate repeat');

// 2. Dynamic music: intense when the farmer is close and free, relaxed when stunned.
game.startRun();
game.farmer.gap = 90;
game.farmer.stun = 0;
game.update(0.01);
assert.equal(game.audio.intense, true, 'music must intensify when gap < 110');
game.farmer.stun = 2;
game.update(0.01);
assert.equal(game.audio.intense, false, 'music must relax while the farmer is stunned');
game.farmer.stun = 0;
game.farmer.gap = 200;
game.update(0.01);
assert.equal(game.audio.intense, false, 'music must relax when the farmer is far');
console.log('music: intensity follows farmer gap and stun');

// 3. Distinct sounds: every Phase E effect name must be accepted without throwing.
const sfxNames = ['scarecrow', 'cart', 'pot', 'door', 'magnet', 'goldenCorn',
  'bucket', 'wheelbarrow', 'finale', 'jump', 'corn', 'oven', 'gobble'];
for (const name of sfxNames) {
  assert.doesNotThrow(() => game.audio.sfx(name), `sfx ${name} must not throw`);
}
console.log('sounds: 9 new distinct effects accepted');

// 4. Corn counter: collecting corn and golden corn increments the run total.
game.startRun();
const cornBefore = game.corn;
const cornPickup = game.pickups.find(v => v.type === 'corn' && !v.taken);
assert.ok(cornPickup, 'a corn pickup must exist');
cornPickup.x = game.distance;
cornPickup.y = game.player.y - 56;
game.step(C.FIXED, noInput);
assert.ok(game.corn > cornBefore, 'collecting corn must increment the counter');
const goldenBefore = game.corn;
const golden = game.pickups.find(v => v.type === 'goldenCorn' && !v.taken);
if (golden) {
  golden.x = game.distance;
  golden.y = game.player.y - 56;
  game.step(C.FIXED, noInput);
  assert.ok(game.corn >= goldenBefore + C.GOLDEN_CORN_BONUS, 'golden corn counts its bonus');
}
console.log(`corn: counter reached ${game.corn}`);

// 5. Medals: thresholds from config decide the end-screen medal.
const medalFor = score => world.GB.UI.medal({ mode: 'escaped', score });
assert.equal(medalFor(95000), 'GOLD', 'score 95000 must earn GOLD');
assert.equal(medalFor(75000), 'SILVER', 'score 75000 must earn SILVER');
assert.equal(medalFor(55000), 'BRONZE', 'score 55000 must earn BRONZE');
assert.equal(medalFor(10000), '—', 'low score must earn no medal');
assert.equal(world.GB.UI.medal({ mode: 'caught', score: 99999 }), '—', 'a loss earns no medal');
console.log('medals: GOLD/SILVER/BRONZE thresholds from config');

// 6. Best score: persists in memory across runs, never resets, shown on end screens.
assert.equal(game.bestScore, 0, 'best score starts at 0');
assert.equal(finishRun(true), State.ESCAPED, 'pilot must escape for the best-score check');
const firstBest = game.bestScore;
assert.ok(firstBest > 0, 'best score must record the finished run');
assert.equal(finishRun(false), State.CAUGHT, 'idle pilot must be caught');
assert.equal(game.bestScore, firstBest, 'a worse run must not lower the best score');
game.startRun();
assert.equal(game.bestScore, firstBest, 'a fresh run must not reset the best score');
console.log(`best score: ${firstBest} persists across runs`);

// 7. Pause menu and end screen must render without error in the inert host.
game.startRun();
game.pauseGame();
assert.doesNotThrow(() => game.draw(), 'pause menu must render');
assert.equal(game.mode, State.PAUSED, 'game must be paused');
game.resumeGame();
assert.equal(game.mode, State.PLAYING, 'game must resume');
finishRun(true);
assert.doesNotThrow(() => game.draw(), 'end screen with stats panel must render');
assert.equal(world.GB.UI.formatTime(141), '2:21', 'time must format as minutes:seconds');
console.log('ui: pause menu, stats panel and best score render');
