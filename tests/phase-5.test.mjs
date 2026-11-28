// Phase 5: Gobble Frenzy, the kitchen storm, the diving crow and medal hats.
// Layout checks run against the real game in the inert host.
import assert from 'node:assert/strict';
import { loadGame } from '../tools/simulation-qa.mjs';

const { game, world } = loadGame();
const { C, Layout, Level, Entities, Physics, Rewards } = world.GB;
const UI = world.GB.UI;
const noInput = Object.freeze({ jump: false, hold: false, duck: false, decoy: false, frenzy: false });
game.audio.ctx = {};
game.audio.tone = () => {};
game.audio.noise = () => {};

// --- 1. Frenzy meter: fills from clean play, penalised on a hit, capped at 100. ---
game.startRun();
assert.equal(game.frenzy, 0, 'meter starts empty');
game.addFrenzy(C.FRENZY_CORN);
assert.equal(game.frenzy, 2, 'corn feeds 2');
game.addFrenzy(C.FRENZY_GOLDEN);
assert.equal(game.frenzy, 12, 'golden corn feeds 10');
game.addFrenzy(C.FRENZY_CLEAN);
assert.equal(game.frenzy, 19, 'clean escape feeds 7');
game.addFrenzy(C.FRENZY_SHAVE);
assert.equal(game.frenzy, 31, 'close shave feeds 12');
game.addFrenzy(C.FRENZY_SLIDE);
assert.equal(game.frenzy, 43, 'perfect slide feeds 12');
game.addFrenzy(C.FRENZY_STUN);
assert.equal(game.frenzy, 58, 'decoy stun feeds 15');
game.addFrenzy(C.FRENZY_HIT);
assert.equal(game.frenzy, 23, 'a hit costs 35');
game.addFrenzy(500);
assert.equal(game.frenzy, C.FRENZY_MAX, 'meter caps at 100');
assert.ok(game.frenzyReady, 'a full meter chimes ready once');
// The meter never fills while Frenzy is active.
game.frenzyTime = 3;
game.frenzy = 100;
game.addFrenzy(20);
assert.equal(game.frenzy, 100, 'meter does not fill during frenzy');
console.log('frenzy: meter fills 2/10/7/12/12/15, hit -35, capped at 100');

// --- 2. Activation: needs a full meter, cannot re-trigger, empties when it ends. ---
game.startRun();
game.frenzy = 50;
assert.equal(game.tryFrenzy(), false, 'a half-full meter cannot trigger frenzy');
game.frenzy = C.FRENZY_MAX;
game.frenzyReady = true;
assert.equal(game.tryFrenzy(), true, 'a full meter triggers frenzy');
assert.equal(game.frenzyTime, C.FRENZY_DURATION, 'frenzy lasts seven seconds');
assert.equal(game.tryFrenzy(), false, 'frenzy cannot re-trigger while active');
game.player.invuln = 999;
for (let i = 0; i < Math.ceil(C.FRENZY_DURATION / C.FIXED); i++)
  game.step(C.FIXED, noInput);
assert.equal(game.frenzyTime, 0, 'frenzy timer runs out');
assert.equal(game.frenzy, 0, 'meter empties when frenzy ends');
assert.equal(game.frenzyReady, false, 'ready flag clears when frenzy ends');
console.log('frenzy: activation needs a full meter, no re-trigger, meter empties after 7s');

// --- 3. Smash: hazards touched during Frenzy are destroyed for a combo-doubled bonus. ---
game.startRun();
game.frenzy = C.FRENZY_MAX;
game.tryFrenzy();
const before = game.score;
const pumpkin = Entities.hazard('pumpkin', game.distance + 10);
game.smashHazard(pumpkin);
assert.ok(pumpkin.smashed && pumpkin.passed && pumpkin.hit, 'smashed hazard is gone for good');
assert.equal(game.smashes, 1, 'smash counter counts the smash');
assert.equal(game.score, before + C.FRENZY_SMASH * 1 * 2, 'smash pays 150 x combo x2');
game.combo = 2;
game.smashHazard(Entities.hazard('cart', game.distance + 20));
assert.equal(game.score, before + C.FRENZY_SMASH * 1 * 2 + C.FRENZY_SMASH * 2 * 2,
  'smash bonus doubles with the combo');
// A gap is never smashed: it still hurts during Frenzy.
game.startRun();
game.frenzy = C.FRENZY_MAX;
game.tryFrenzy();
game.player.invuln = 0;
game.hazards = [Entities.hazard('gap', game.distance)];
const livesBefore = game.lives;
game.step(C.FIXED, noInput);
assert.ok(!game.hazards[0].smashed, 'a gap is never smashed');
assert.equal(game.lives, livesBefore - 1, 'a gap still hurts during frenzy');
// A pumpkin in the path is smashed by the same step instead of hurting.
game.startRun();
game.frenzy = C.FRENZY_MAX;
game.tryFrenzy();
game.player.invuln = 0;
game.hazards = [Entities.hazard('pumpkin', game.distance + 5)];
game.step(C.FIXED, noInput);
assert.ok(game.hazards[0].smashed, 'a pumpkin in the path is smashed during frenzy');
assert.equal(game.lives, C.MAX_LIVES, 'a smashed pumpkin costs no feather');
assert.equal(game.smashes, 1, 'the step smash counts');
console.log('frenzy: smash pays 150 x combo x2, gaps are never smashed');

// --- 4. Score x2: corn pays double while Frenzy is active. ---
game.startRun();
assert.equal(game.scoreMult(), 1, 'score multiplier is 1 outside frenzy');
game.frenzyTime = 3;
assert.equal(game.scoreMult(), 2, 'score multiplier is 2 during frenzy');
game.frenzyTime = 0;
function cornDelta(frenzy) {
  game.startRun();
  if (frenzy) {
    game.frenzy = C.FRENZY_MAX;
    game.tryFrenzy();
  }
  game.pickups = [Entities.pickup('corn', game.distance + 10, game.player.y - 60)];
  const scoreBefore = game.score;
  game.step(C.FIXED, noInput);
  return game.score - scoreBefore;
}
const plain = cornDelta(false);
const doubled = cornDelta(true);
assert.ok(Math.abs(doubled - plain - Rewards.CORN) < 0.001,
  'corn pays one extra base reward during frenzy');
assert.equal(game.corn, 1, 'the doubled corn still counts once');
console.log('frenzy: corn pays x2 during frenzy (delta ' + plain + ' -> ' + doubled + ')');

// --- 5. Farmer push: Frenzy shoves Bramble back instead of letting him close in. ---
game.startRun();
game.player.invuln = 999;
game.farmer.gap = 150;
const gapBefore = game.farmer.gap;
for (let i = 0; i < 30; i++)
  game.step(C.FIXED, noInput);
assert.ok(game.farmer.gap < gapBefore, 'farmer closes in without frenzy');
game.startRun();
game.player.invuln = 999;
game.farmer.gap = 150;
game.frenzy = C.FRENZY_MAX;
game.tryFrenzy();
const gapBeforeFrenzy = game.farmer.gap;
for (let i = 0; i < 30; i++)
  game.step(C.FIXED, noInput);
assert.ok(game.farmer.gap > gapBeforeFrenzy, 'frenzy pushes the farmer back');
console.log('frenzy: farmer gap ' + gapBefore.toFixed(1) + ' -> ' + game.farmer.gap.toFixed(1) +
  ' over 30 steps of frenzy');

// --- 6. Storm: strikes are deterministic per seed and at least 6 seconds apart. ---
const scheduleA = Level.stormSchedule(271128);
const scheduleB = Level.stormSchedule(271128);
assert.deepEqual(scheduleA, scheduleB, 'same seed must schedule the same storm');
const scheduleC = Level.stormSchedule(1);
assert.notEqual(scheduleA[0].time, scheduleC[0].time, 'a different seed must schedule a different storm');
for (let i = 1; i < scheduleA.length; i++)
  assert.ok(scheduleA[i].time - scheduleA[i - 1].time >= C.STORM_MIN_GAP,
    'strikes must stay at least 6 seconds apart');
for (const strike of scheduleA) {
  assert.ok(strike.time < 175, 'last strike lands before the run ends');
  assert.ok(strike.x >= 150 && strike.x <= 1130, 'strike lands inside the screen');
  assert.ok(strike.points.length >= 6, 'bolt has at least six segments');
  assert.equal(strike.branch.length, 3, 'bolt carries one three-point branch');
  assert.ok(strike.branchAt >= 2 && strike.branchAt <= 4, 'branch leaves the main bolt mid-way');
}
// The storm only fires once the run reaches biome 3.
game.startRun();
game.time = 200;
game.biome = 0;
game.step(C.FIXED, noInput);
assert.equal(game.stormIndex, 0, 'no strike fires before biome 3');
assert.equal(game.lightning, null, 'no bolt shows before biome 3');
game.distance = 2 * C.BIOME + 100;
game.biome = 2;
game.step(C.FIXED, noInput);
assert.ok(game.stormIndex > 0, 'a strike fires in biome 3');
assert.ok(game.lightning, 'the bolt is drawn');
assert.ok(game.flash > 0, 'the flash lights the kitchen');
console.log('storm: ' + scheduleA.length + ' strikes for seed 271128, first at ' +
  scheduleA[0].time.toFixed(1) + 's, all 6s+ apart');

// --- 7. Crow: fixed positions, a fair slide counter, and the seeded course untouched. ---
const course = Level.generate(271128);
const crows = course.hazards.filter(h => h.type === 'crow');
assert.equal(crows.length, 4, 'four crows perch along the course');
for (const crow of crows) {
  // Each crow sits on a fixed perch, nudged forward in 150px steps only to clear
  // a seeded hazard, so the seeded course itself never changes.
  const base = [23000, 32000, 41000, 50000].find(b => crow.x >= b && crow.x < b + 2000 &&
    (crow.x - b) % 150 === 0);
  assert.ok(base !== undefined, 'crow at ' + crow.x + ' sits on a fixed perch');
  assert.equal(crow.state, 'perch', 'crow starts perched');
  assert.equal(crow.cy, C.CROW_PERCH_Y, 'crow starts at perch height');
  assert.ok(course.hazards.filter(h => h !== crow).every(h => Math.abs(h.x - crow.x) >= 350),
    'crow at ' + crow.x + ' must clear every other hazard');
}
const courseAgain = Level.generate(271128);
assert.deepEqual(course.hazards.map(h => h.x), courseAgain.hazards.map(h => h.x),
  'same seed must generate the same course');
// The dive targets a standing turkey's head height and clears a slide.
game.startRun();
const crow = Entities.hazard('crow', game.distance + 400);
game.hazards = [crow];
game.step(C.FIXED, noInput);
assert.equal(crow.state, 'diving', 'crow dives once the turkey is close');
assert.equal(crow.targetY, C.GROUND - C.CROW_TARGET_DROP, 'dive targets head height');
crow.x = game.distance;
crow.cy = crow.targetY;
game.player.duck = false;
assert.ok(Physics.collide(game, crow), 'a standing turkey is struck by the diving crow');
game.player.duck = true;
assert.ok(!Physics.collide(game, crow), 'a sliding turkey passes under the diving crow');
game.player.duck = false;
crow.state = 'perch';
assert.ok(!Physics.collide(game, crow), 'a perched crow cannot hit');
console.log('crow: 4 fixed perches, dive to head height, slide clears it');

// --- 8. Medal hats: the turkey wears the medal it earned, on the title and the end screen. ---
assert.equal(UI.hatFor('GOLD'), 'gold', 'gold wears the crown');
assert.equal(UI.hatFor('SILVER'), 'silver', 'silver wears the toque');
assert.equal(UI.hatFor('BRONZE'), 'bronze', 'bronze wears the boater');
assert.equal(UI.hatFor('—'), 'none', 'no medal wears no hat');
assert.equal(UI.hatFor(''), 'none', 'an empty medal wears no hat');
game.startRun();
game.score = 95000;
game.finish(true);
assert.equal(UI.medal(game), 'GOLD', 'a 95k escape earns gold');
assert.doesNotThrow(() => game.draw(), 'end screen with the gold crown must render');
game.bestMedal = 'GOLD';
assert.doesNotThrow(() => game.draw(), 'title hero with the gold crown must render');
console.log('hats: gold crown, silver toque, bronze boater, none without a medal');

// --- 9. Layout: the Frenzy meter clears the farmer and decoy cards and the hint line. ---
assert.ok(Layout.FRENZY_METER_X >= 27 + 282, 'meter starts right of the farmer card');
assert.ok(Layout.FRENZY_METER_X + Layout.FRENZY_METER_W <= Layout.DECOY_CARD_X,
  'meter ends left of the decoy card');
assert.ok(Layout.FRENZY_METER_Y + Layout.FRENZY_METER_H <= 693 - 8,
  'meter sits above the bottom hint line');
assert.ok(Layout.FRENZY_METER_Y >= 119, 'meter sits below the score card');
console.log('layout: frenzy meter clears every HUD card');

// --- 10. Staged shots: play1 shows Frenzy, play2 shows the storm, end shows smashes. ---
game.stageShot('play1');
assert.equal(game.frenzy, C.FRENZY_MAX, 'staged play1 fills the meter');
assert.ok(game.frenzyTime > 0, 'staged play1 keeps frenzy active');
assert.equal(game.smashes, 3, 'staged play1 counts three smashes');
assert.ok(game.hazards.some(h => h.type === 'crow' && h.state === 'diving'),
  'staged play1 shows a diving crow');
assert.doesNotThrow(() => game.draw(), 'play1 with frenzy must render');
game.stageShot('play2');
assert.equal(game.frenzy, 55, 'staged play2 fills the meter halfway');
assert.equal(game.frenzyTime, 0, 'staged play2 does not activate frenzy');
assert.ok(game.lightning, 'staged play2 shows a lightning bolt');
assert.equal(game.flash, .12, 'staged play2 carries a soft flash');
assert.equal(game.biome, 2, 'staged play2 is the kitchen storm');
assert.doesNotThrow(() => game.draw(), 'play2 with storm must render');
game.stageShot('end');
assert.ok(typeof game.smashes === 'number', 'end screen carries a smashes count');
assert.doesNotThrow(() => game.draw(), 'end screen with smashes must render');
console.log('shots: play1 frenzy, play2 storm, end smashes ' + game.smashes);
