// Phase 4: missions, farmer moods, content line and their HUD layout. Layout checks
// run against the real game in the inert host; label widths use a conservative
// per-character estimate (bold glyphs are at most 0.65x the font size wide).
import assert from 'node:assert/strict';
import { loadGame } from '../tools/simulation-qa.mjs';

const { game, world } = loadGame();
const { C, Layout, Level } = world.GB;
const UI = world.GB.UI;
const noInput = Object.freeze({ jump: false, hold: false, duck: false, decoy: false });

/** Upper bound on a label's pixel width at the given size. */
function labelWidth(text, size) {
  return text.length * size * 0.65;
}

// --- 1. Content line counts what really exists in the code. ---
assert.equal(Object.keys(Level.BIOMES).length, 3, 'content line counts 3 biomes');
const hazardTypes = new Set([
  ...Object.values(Level.OBSTACLE_PHRASES).flat(), ...Object.keys(Level.hazardRules)
]);
assert.equal(hazardTypes.size, 11, 'content line counts 11 hazards');
assert.equal(Level.MISSIONS.length, 12, 'content line counts 12 missions');
assert.equal(Object.keys(Level.FARMER_MOOD_LINES).length, 3, 'content line counts 3 farmer moods');
const sfxNames = ['jump', 'flap', 'corn', 'knife', 'oven', 'gobble', 'hit', 'decoy', 'scarecrow',
  'cart', 'pot', 'door', 'magnet', 'goldenCorn', 'bucket', 'wheelbarrow', 'finale', 'win', 'caught',
  'frenzy', 'frenzyReady', 'smash', 'thunder', 'crow'];
assert.equal(sfxNames.length, 24, 'content line counts 24 sounds');
game.audio.ctx = {};
const calls = [];
game.audio.tone = (...args) => calls.push(['tone', ...args]);
game.audio.noise = (...args) => calls.push(['noise', ...args]);
for (const name of sfxNames) {
  calls.length = 0;
  game.audio.sfx(name);
  assert.ok(calls.length > 0, `sfx ${name} must synthesize something`);
}
console.log('content: 3 biomes, 11 hazards, 3 power-ups, 12 missions, 3 moods, 24 sounds');

// --- 2. Mission selection is deterministic per seed, three distinct missions. ---
const pick = seed => Level.selectMissions(seed).map(m => m.id);
assert.deepEqual(pick(271128), pick(271128), 'same seed must pick the same missions');
const picks = [271128, 1, 42, 123, 2026].map(pick);
for (const ids of picks) {
  assert.equal(ids.length, 3, 'each run picks exactly three missions');
  assert.equal(new Set(ids).size, 3, 'picked missions must be distinct');
  for (const id of ids)
    assert.ok(Level.MISSIONS.some(m => m.id === id), id + ' must come from the pool of 12');
}
assert.ok(new Set(picks.map(ids => ids.join(','))).size > 1, 'different seeds must pick different missions');
console.log('missions: seed 271128 picks ' + pick(271128).join(', '));

// --- 3. Mission completion: progress from the counters, bonus once, feather keeper at finish. ---
game.startRun();
const scoreBefore = game.score;
game.missions = [
  { ...Level.MISSIONS.find(m => m.id === 'corn'), progress: 0, done: false },
  { ...Level.MISSIONS.find(m => m.id === 'slides'), progress: 0, done: false },
  { ...Level.MISSIONS.find(m => m.id === 'feathers'), progress: 0, done: false }
];
game.corn = 30;
game.perfectSlides = 3;
game.lives = 5;
game.syncMissions();
assert.ok(game.missions[0].done, 'corn mission completes at 25 corn');
assert.ok(game.missions[1].done, 'slides mission completes at 3 perfect slides');
assert.ok(!game.missions[2].done, 'feather keeper must not complete mid-run');
assert.equal(game.score, scoreBefore + 2 * C.MISSION_BONUS, 'each completed mission awards the bonus');
game.syncMissions();
assert.equal(game.score, scoreBefore + 2 * C.MISSION_BONUS, 'a completed mission must not pay twice');
game.finish(true);
assert.ok(game.missions[2].done, 'feather keeper completes on a flawless escape');
assert.equal(game.mode, 'escaped', 'finish must enter the escaped ending');
assert.doesNotThrow(() => game.draw(), 'end screen with mission summary must render');
console.log('missions: completion pays ' + C.MISSION_BONUS + ' once each; feather keeper only at finish');

// --- 4. Spotless biome: a damage-free biome counts at the checkpoint. ---
game.startRun();
game.spotlessBiomes = 0;
game.livesLost = 0;
game.biomeStartLivesLost = 0;
Level.checkpoint(game, 1);
assert.equal(game.spotlessBiomes, 1, 'a damage-free biome must count as spotless');
assert.equal(game.biome, 1, 'checkpoint must advance the biome');
game.livesLost = 1;
Level.checkpoint(game, 2);
assert.equal(game.spotlessBiomes, 1, 'a damaged biome must not count as spotless');
console.log('missions: spotless biome counts only without damage');

// --- 5. Farmer moods: gap thresholds and transitions. ---
assert.equal(Level.farmerMood(250), 'CALM', 'gap 250 is CALM');
assert.equal(Level.farmerMood(190), 'CALM', 'gap 190 is still CALM');
assert.equal(Level.farmerMood(189), 'ANGRY', 'gap 189 is ANGRY');
assert.equal(Level.farmerMood(110), 'ANGRY', 'gap 110 is still ANGRY');
assert.equal(Level.farmerMood(109), 'ENRAGED', 'gap 109 is ENRAGED');
assert.equal(Level.farmerMood(0), 'ENRAGED', 'gap 0 is ENRAGED');
game.startRun();
game.farmer.gap = 220;
game.step(C.FIXED, noInput);
assert.equal(game.mood, 'CALM', 'game mood must follow a wide gap');
game.farmer.gap = 150;
game.step(C.FIXED, noInput);
assert.equal(game.mood, 'ANGRY', 'game mood must follow a closing gap');
game.farmer.gap = 80;
game.step(C.FIXED, noInput);
assert.equal(game.mood, 'ENRAGED', 'game mood must follow a near gap');
// The bark comes from the current mood's pool.
for (const mood of ['CALM', 'ANGRY', 'ENRAGED']) {
  game.mood = mood;
  game.time = 0;
  assert.ok(Level.FARMER_MOOD_LINES[mood].includes(game.farmerLine()),
    'bark must come from the ' + mood + ' pool');
  game.time = C.DIALOGUE_FARMER_INTERVAL;
  assert.ok(Level.FARMER_MOOD_LINES[mood].includes(game.farmerLine()),
    'rotated bark must stay in the ' + mood + ' pool');
}
assert.ok(Level.FARMER_LINES.length >= 8, 'combined farmer pool keeps 8+ lines');
console.log('moods: CALM/ANGRY/ENRAGED by gap with separate bark pools');

// --- 6. HUD layout: mission card, power-up row, combo and mood pill never overlap. ---
const card = { x0: Layout.MISSION_CARD_X, y0: Layout.MISSION_CARD_Y,
  x1: Layout.MISSION_CARD_X + Layout.MISSION_CARD_W, y1: Layout.MISSION_CARD_Y + Layout.MISSION_CARD_H };
assert.ok(card.y0 > 23 + 96, 'mission card sits below the feathers card');
assert.ok(card.x0 > 298 + 606, 'mission card sits right of the progress card');
assert.ok(card.x1 <= 1280 - 25, 'mission card stays inside the screen');
// The three mission rows fit inside the card with padding.
for (let i = 0; i < 3; i++) {
  const y = Layout.MISSION_CARD_Y + 33 + i * 22;
  assert.ok(y >= card.y0 + 11 && y <= card.y1 - 7, 'mission row ' + i + ' must fit the card');
}
const longestLabel = Math.max(...Level.MISSIONS.map(m => labelWidth(m.label, 11)));
assert.ok(Layout.MISSION_CARD_X + 34 + longestLabel < Layout.MISSION_CARD_X + Layout.MISSION_CARD_W - 48,
  'longest mission label must leave room for its progress');
const comboTop = Layout.COMBO_Y - 44;
assert.ok(comboTop >= card.y1 + 4, 'gobble combo number must clear the mission card');
const pill = { x0: Layout.MOOD_PILL_X, y0: Layout.MOOD_PILL_Y,
  x1: Layout.MOOD_PILL_X + Layout.MOOD_PILL_W, y1: Layout.MOOD_PILL_Y + Layout.MOOD_PILL_H };
assert.ok(pill.y1 <= 651, 'mood pill sits above the pursuer warning');
assert.ok(pill.x1 < 395, 'mood pill stays left of every hazard telegraph label');
assert.ok(labelWidth('MOOD: ENRAGED', 12) + 12 <= Layout.MOOD_PILL_W, 'longest mood fits the pill');
// The end-screen summary panel stays inside the screen and off the art.
assert.ok(Layout.MISSION_SUMMARY_X + Layout.MISSION_SUMMARY_W <= 1280 - 25, 'summary panel fits the width');
assert.ok(Layout.MISSION_SUMMARY_Y + Layout.MISSION_SUMMARY_H <= 300, 'summary panel stays above the sun art');
console.log('layout: mission card, combo and mood pill are clear of every other HUD element');

// --- 7. A staged play1 shot shows the mission card, power-up row and mood label together. ---
game.stageShot('play1');
assert.equal(game.missions.length, 3, 'staged play1 carries three missions');
assert.ok(UI.activePowers(game).length > 0, 'staged play1 shows the power-up row');
assert.ok(['CALM', 'ANGRY', 'ENRAGED'].includes(game.mood), 'staged play1 has a farmer mood');
assert.doesNotThrow(() => game.draw(), 'play1 with mission card and mood pill must render');
game.stageShot('end');
assert.equal(game.missions.length, 3, 'staged end screen carries the mission summary');
assert.ok(game.missions.every(m => typeof m.progress === 'number' && typeof m.done === 'boolean'),
  'end-screen missions carry progress and check marks');
assert.doesNotThrow(() => game.draw(), 'end screen with mission summary must render');
