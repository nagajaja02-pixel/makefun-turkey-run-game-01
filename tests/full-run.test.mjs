// Perfect and delayed pilots must escape five real seeded courses within a bounded run.
import assert from 'node:assert/strict';
import { loadGame } from '../tools/simulation-qa.mjs';

const seeds = [271128, 1, 42, 123, 2026];
const { game, world } = loadGame();
const { C, State } = world.GB;
const maximumTicks = Math.ceil(250 / C.FIXED);

/** Add a late clearance flap where the demonstration pilot would land on an oven. */
function perfectPilot() {
  const controls = game.pilot();
  const turkey = game.player;
  if (turkey.grounded || turkey.flapped || turkey.vy < 0) {
    return controls;
  }
  // Reference dimensions stay independent of tuning: 24px turkey + 57px oven, with 8px reaction room.
  const needsClearance = game.hazards.some(hazard => {
    if (hazard.passed || hazard.type !== 'oven' || Math.abs(hazard.x - game.distance) >= 81) {
      return false;
    }
    const roof = C.GROUND - (hazard.active ? 148 : 105);
    return turkey.y > roof - 8;
  });
  return { ...controls, jump: controls.jump || needsClearance };
}

for (const lag of [0, 80]) {
  for (const seed of seeds) {
    game.seed = seed;
    game.startRun();
    let ticks = 0;
    while (game.mode === State.PLAYING && ticks < maximumTicks) {
      game.step(C.FIXED, lag === 0 ? perfectPilot() : game.pilot(null, lag));
      ticks++;
      if (lag === 0) {
        assert.equal(game.livesLost, 0, `Perfect pilot lost a life: seed ${seed}, tick ${ticks}`);
      }
    }
    const label = `seed ${seed}, lag ${lag}px`;
    assert.equal(game.mode, State.ESCAPED, `${label}: pilot must reach freedom`);
    assert.ok(game.distance >= C.FINISH, `${label}: escape must follow the full course`);
    assert.ok(game.elapsed >= 120 && game.elapsed <= 180, `${label}: preserve the 2–3 minute run`);
    if (lag === 0) {
      assert.equal(game.lives, C.MAX_LIVES, `${label}: all feathers kept`);
    }
    console.log(`${label}: escaped in ${game.elapsed.toFixed(2)}s with ${game.lives} lives`);
  }
}
