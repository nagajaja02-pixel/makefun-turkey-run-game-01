// No-input runs must end in capture rather than reaching the freedom gate.
import assert from 'node:assert/strict';
import { loadGame } from '../tools/simulation-qa.mjs';

const { game, world } = loadGame();
const { State, C } = world.GB;
const noInput = Object.freeze({ jump: false, hold: false, duck: false, decoy: false });
const limit = Math.ceil(250 / C.FIXED);

for (const seed of [271128, 1, 42, 123, 2026]) {
  game.seed = seed;
  game.startRun();
  for (let tick = 0; tick < limit && game.mode === State.PLAYING; tick++) {
    game.step(C.FIXED, noInput);
    assert.notEqual(game.mode, State.ESCAPED, `Idle pilot escaped seed ${seed}`);
  }
  assert.equal(game.mode, State.CAUGHT, `Idle pilot must be caught on seed ${seed}`);
  assert.ok(game.distance < C.FINISH, 'Capture must happen before the gate');
  const caughtDistance = game.distance;
  game.step(C.FIXED, noInput);
  assert.equal(game.mode, State.CAUGHT, 'A completed loss cannot turn into an escape');
  assert.equal(game.distance, caughtDistance, 'Caught simulation remains frozen');
  console.log(`seed ${seed}: idle pilot caught after ${game.elapsed.toFixed(2)}s`);
}
