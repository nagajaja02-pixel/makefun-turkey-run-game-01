// Exercise real collision boundaries and damage bookkeeping without a browser.
import assert from 'node:assert/strict';
import { loadGame } from '../tools/simulation-qa.mjs';

const { game, world } = loadGame();
const { Entities, Physics, C, State } = world.GB;
const idle = Object.freeze({ jump: false, hold: false, duck: false, decoy: false });

// Independent reference dimensions keep the refactor honest at strict collision edges.
const profiles = [
  { type: 'pumpkin', width: 23, height: 52 },
  { type: 'gap', width: 48, height: 15, fixedWidth: true },
  { type: 'oven', width: 57, height: 105, hotHeight: 148 },
  { type: 'scarecrow', width: 36, height: 46 },
  { type: 'cart', width: 55, height: 63 },
  { type: 'pot', width: 39, height: 80, needsHeat: true },
  { type: 'door', width: 49, height: 92, needsHeat: true },
  { type: 'vent', width: 34, height: 83, needsHeat: true }
];

game.startRun();
for (const profile of profiles) {
  for (const duck of [false, true]) {
    game.player.duck = duck;
    for (const active of [false, true]) {
      const hazard = Entities.hazard(profile.type, game.distance);
      hazard.active = active;
      const width = profile.fixedWidth ? profile.width : profile.width + (duck ? 31 : 24);
      const floor = C.GROUND - (active && profile.hotHeight ? profile.hotHeight : profile.height);
      for (const dx of [0, width - .01, width, width + .01, 1000]) {
        hazard.x = game.distance + dx;
        for (const feet of [floor, floor + .01, C.GROUND]) {
          game.player.y = feet;
          const overlaps = dx < width && feet > floor && (!profile.needsHeat || active);
          const label = `${profile.type}: duck=${duck}, active=${active}, dx=${dx}, feet=${feet}`;
          assert.equal(Physics.collide(game, hazard), overlaps, label);
          assert.equal(Physics.proximity(game, hazard), Math.hypot(Math.max(0, dx - width),
            Math.max(0, floor - feet, feet - (duck ? 31 : 100) - C.GROUND)), label);
        }
      }
    }
  }
}

for (const type of ['knife', 'swing']) {
  const blade = Entities.hazard(type, game.distance);
  for (const duck of [false, true]) {
    game.player.duck = duck;
    const width = (duck ? 31 : 24) + 49;
    for (const dx of [-width, -width + .01, 0, width - .01, width, 1000]) {
      blade.x = game.distance + dx;
      for (const feet of [blade.y - 8, blade.y, blade.y + 12 + (duck ? 31 : 100), C.GROUND]) {
        game.player.y = feet;
        assert.equal(Physics.collide(game, blade), Math.abs(dx) < width && feet > blade.y - 8 &&
          feet - (duck ? 31 : 100) < blade.y + 12, `${type}: strict blade boundary`);
        assert.equal(Physics.proximity(game, blade), Math.hypot(Math.max(0, Math.abs(dx) - width),
          Math.max(0, blade.y - 10 - feet, feet - (duck ? 31 : 100) - blade.y - 14)));
      }
    }
  }
}

game.startRun();
const shieldedHazard = Entities.hazard('pumpkin', game.distance);
assert.equal(Physics.collide(game, shieldedHazard), true, 'Overlapping pumpkin must collide');
assert.equal(Physics.collide(game, Entities.hazard('pumpkin', game.distance + 1000)), false);
game.player.shield = 10;
Physics.hit(game, shieldedHazard);
assert.equal(game.player.shield, 0, 'One hit consumes the shield');
assert.equal(game.lives, C.MAX_LIVES, 'Shield preserves feathers');
assert.equal(game.livesLost, 0, 'Absorption is not recorded as damage');
assert.equal(shieldedHazard.hit, true);
assert.ok(game.player.invuln > 0, 'Absorption grants recovery time');
game.player.invuln = 0;
Physics.hit(game, Entities.hazard('pumpkin', game.distance));
assert.equal(game.lives, C.MAX_LIVES - 1, 'Next unshielded hit costs a feather');
assert.equal(game.livesLost, 1);

game.startRun();
const invulnerableHazard = Entities.hazard('pumpkin', game.distance);
game.hazards = [invulnerableHazard];
game.pickups = [];
game.player.invuln = 2;
game.combo = 2;
game.comboCount = 3;
game.bestCombo = 2;
game.step(C.FIXED, idle);
assert.equal(invulnerableHazard.hit, true, 'An invulnerable overlap still marks the hazard as touched');
for (let ticks = 0; !invulnerableHazard.passed && ticks < 120; ticks++) {
  game.step(C.FIXED, idle);
}
assert.equal(invulnerableHazard.passed, true, 'Test must advance past the touched obstacle');
assert.equal(game.mode, State.PLAYING);
assert.equal(game.lives, C.MAX_LIVES);
assert.equal(game.comboCount, 3, 'Invulnerability cannot earn a clean escape');
assert.equal(game.combo, 2, 'Invulnerability cannot grow the combo');
assert.equal(game.nearMisses, 0);
assert.ok(game.score < 10, 'Only survival points accrue, without an escape bonus');
assert.ok(!game.particles.some(particle => particle.label?.includes('CLEAN ESCAPE')));

console.log('Hitbox boundaries, shield absorption and invulnerable pass rules passed.');
