# Verification record

The four JPEGs in `screenshots/` are real Chromium captures from `tools/capture-shots.mjs`. They show deterministic states reached by the game’s real course pilot and are captured directly without editing or compositing. The shared manifest is `tools/shots.json`.

`qa-report.json` records a passing browser QA run:

- All four screenshot states load and continue animation frames: title, two gameplay scenes and escaped ending.
- Live controls pass for start, jump, flap, slide, keyboard and mouse decoys, pause, resume, restart and mute.
- A full pilot run escapes after 134.53 seconds with five feathers, crosses both biome checkpoints and earns 98,535 points, including three 500-point mission bonuses and 12 Frenzy smashes. The Frenzy speed boost shortens the run from the earlier 141.44 seconds; it stays inside the 120–180 second window.
- An idle player naturally reaches the caught ending.
- Browser console/page errors and nonlocal request lists are empty.
- All four JPEGs pass the 1280×720 dimension and 262,144-byte size checks.

Chromium capture and browser QA are rerun after upgrades. The checked-in browser report describes its recorded run; deterministic rules checks are also available independently through `tools/simulation-qa.mjs`.

## Rules and source checks

`node tools/simulation-qa.mjs` loads the real classic scripts with an inert canvas/audio host. It exercises the four shot stages, full runs for seeds 271128, 1, 42, 123 and 2026, a natural caught run, jumping, flapping, sliding, decoys, pointer input, pause/resume, restart and mute. Its assertions require every pilot run to escape in 120–180 seconds. It prints `SIMULATION PASS` on success.

The upgrade adds a 0.12-second landing jump buffer, 0.08-second coyote window and a 0.8-second ending restart delay, while R restarts immediately. Invulnerable hazard overlaps cannot earn clean-escape credit. End ranks distinguish flawless wins from wins with restored feathers: MYTHIC GOBBLER requires five lives kept, at least 95,000 points and at most 140 seconds; other flawless wins are LEGENDARY; damaged wins are FREE-RANGE HERO; losses are DINNER DODGER.

Each run draws three missions from a pool of twelve, selected deterministically from the seed; the HUD mission card shows progress ticks, each finished mission pays a 500-point bonus once, and the end screen lists them with check marks. Farmer Bramble's mood is CALM at a gap of 190 or more, ANGRY from 110 to 189 and ENRAGED below 110, with a flushed face, a faster net swing, steam from the ears and a separate taunt pool per mood. Moods are purely presentational and never change collision or speed, so the lag-80px pilot still escapes all five seeds.

Phase 5 adds Gobble Frenzy, the kitchen storm, four diving crows and medal hats, all covered by `tests/phase-5.test.mjs` (7/7 suites pass). The Frenzy meter fills 2/10/7/12/12/15 from corn, golden corn, clean escapes, close shaves, perfect slides and decoy stuns, costs 35 on a hit, caps at 100 and empties after the seven-second Frenzy; smashing pays 150 × combo × 2 and gaps are never smashed; corn pays double during Frenzy; Frenzy pushes the farmer back. Lightning strikes are deterministic per seed and at least six seconds apart, and fire only in biome 3. Four crows perch at fixed distances (nudged only to clear a seeded hazard), dive at a standing turkey's head height and are cleared by a slide. The turkey wears a straw boater, a chef's toque or a golden crown for bronze, silver and gold. The pilot fills and uses Frenzy, rams straight through hazards while it is active and still escapes all five seeds with five feathers; the lag-80px pilot escapes all five seeds as well.

The game remains fully offline with twelve local classic scripts, procedural Canvas 2D art, synthesized WebAudio, no storage and no remote assets. `vendor/makefun-game.ts` remains byte-identical to the kit library. `tools/validate-package.mjs` checks local containment, syntax, absence of networking/storage APIs, JPEG dimensions and size limits, and reproducible dossier bytes.

## Reproduce

Use Node 22+ with Playwright 1.49.1 and Chromium already available locally. Run from the repository root. Keep the server running in one terminal:

```sh
node serve.ts
```

In another terminal:

```sh
node tools/capture-shots.mjs
node tools/qa.mjs
node tools/simulation-qa.mjs
MAKEFUN_OUTPUT_DIR=out node main.ts
node tools/validate-package.mjs
```

Browser QA writes `qa-report.json`. Simulation and package validators may generate local reports; the historical root package, simulation and source-render reports are removed from the entry. Screenshots use `file://`; interactive browser checks use only `http://127.0.0.1:8080/`. The game can also be played directly from `game/index.html` without a server.
