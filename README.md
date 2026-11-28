# Gobbleston’s Great Barnyard Breakout

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/nagajaja02-pixel/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/nagajaja02-pixel/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

The make.fun entry `turkey-run-game-01` is an original, fully offline turkey escape game. Run from Gobblebrook Farm through the pumpkin patch and the farmhouse kitchen-yard to a sunrise freedom gate. Artwork is procedural Canvas 2D; effects and barn-folk music are synthesized with WebAudio. The game uses classic scripts, no external assets, no network requests, no storage and no build step.

**New in Phase 5 — Gobble Frenzy and the kitchen storm.** Clean play fills a rainbow Frenzy meter (corn, golden corn, clean escapes, close shaves, perfect slides, decoy stuns); a hit drains it. When it is full, press C or Shift for seven seconds of double score, a corn magnet, +70 speed, a farmer shoved backwards and every hazard touched smashed for a combo-doubled bonus. The kitchen finale now runs under a deterministic storm — slanted rain, branching lightning and soft thunder — and four diving crows perch along the course, cawing and diving at head height; only a slide passes underneath. The turkey wears the medal it earned: a straw boater for bronze, a chef's toque for silver, a golden crown for gold.

**3 biomes · 11 hazards · 3 power-ups · 12 missions · 3 farmer moods · 24 sounds.**

## How to run

From the repository root, start the local server with Node 22+:

```sh
node serve.ts
# Open http://127.0.0.1:8080
```

You can also open `game/index.html` directly in a browser to play offline. No build or dependency install is required.

Run the rules simulation and browser QA from the repository root:

```sh
node tools/simulation-qa.mjs
node tools/qa.mjs
```

Browser QA needs local Playwright and Chromium, plus the running server. The simulation needs only Node.

Run every regression test together, or run any test file on its own:

```sh
node tests/run.mjs
node tests/hitbox.test.mjs
node tests/full-run.test.mjs
node tests/idle-loses.test.mjs
```

Each test command exits nonzero on failure. The combined runner reports PASS or FAIL for each file.

## Play

A run takes about 2½ minutes. Keep five feathers intact, collect corn, build a clean-escape combo and use decoys to keep Farmer Bramble at a comfortable distance. Biome checkpoints restore one feather. The course uses seed 271128; change it with `?seed=123`.

Each run draws three missions from a pool of twelve (collect corn, perfect slides, close shaves, decoy stuns, a golden corn, a damage-free biome, shield, magnet, pie, a ×4 combo, a clean streak, and a flawless escape). The HUD mission card tracks them with progress ticks; finishing one pays a 500-point bonus and the end screen lists them with check marks. Farmer Bramble's mood follows the chase — CALM when he trails, ANGRY as he closes in, ENRAGED when he is on your tail — with a flushed face, a faster net swing, steam from his ears and a different taunt pool for each mood.

| Input | Action |
| --- | --- |
| Space / Up | Jump; hold for height; press again for one midair flap, then hold to glide |
| Down | Slide under knives; dive faster while airborne |
| X / mouse click | Throw a corn decoy; six-second cooldown |
| C / Shift | Gobble Frenzy, once the rainbow meter is full (7 seconds) |
| P / Escape | Pause / resume |
| R | Restart immediately, including during an ending |
| M | Toggle synthesized audio |
| Enter / Space / click | Start from the title; restart after an ending’s first 0.8 seconds |

Jump presses have a 0.12-second landing buffer and 0.08 seconds of coyote time after leaving the ground. Rolling pumpkins, fence gaps, ovens and vents call for a jump; flying and swinging knives call for a slide. A pumpkin shield absorbs one hit and pie grants four seconds of speed. Hazards touched during damage invulnerability do not earn clean escapes or increase the combo. Audio starts on the first input; switching windows pauses play.

Winning with all five lives kept earns LEGENDARY. A flawless win with at least 95,000 points in at most 140 seconds earns MYTHIC GOBBLER. Wins with any lives lost earn FREE-RANGE HERO, even if checkpoints restore the missing feathers. A loss earns DINNER DODGER. Every escape also earns a medal from the final score: GOLD at 90,000, SILVER at 70,000 and BRONZE at 50,000. The turkey wears the medal it earned — a straw boater, a chef's toque or a golden crown — on the title hero and the end screen, and the best medal is kept in memory across runs. The end screen reports corn collected, close shaves, perfect slides, smashes and total time, plus a mission summary with check marks, and the best score is kept in memory across runs and shown on the title and end screens.

The barn-folk music follows the chase: it quickens and thickens when Farmer Bramble closes within 11 metres and relaxes when he is stunned, and it turns intense while Gobble Frenzy is active. Scarecrows rustle, pumpkin carts rumble, boiling pots bubble, oven doors slam, the corn magnet hums, golden corn chimes, buckets clatter, the wheelbarrow rattles, the sunrise dash plays a fanfare, a full Frenzy meter chimes ready, Frenzy itself plays a rising fanfare, smashed hazards crunch, kitchen thunder rumbles and diving crows caw. Farmer Bramble and Gobbleston trade rotating taunts and quips while you run; the pause menu lists every control and the current sound state.

Gobble Frenzy fills from clean play: corn +2, golden corn +10, clean escape +7, close shave +12, perfect slide +12, decoy stun +15; a hit costs 35. While active the meter does not fill and cannot be re-triggered; when it ends the meter is empty. Frenzy doubles the score of corn, clean escapes, close shaves, slides and decoys, pulls corn in like a magnet, adds 70 speed, shoves the farmer back and destroys every hazard touched (gaps excepted) for 150 × combo × 2 points with a "SMASH!" popup. The kitchen storm is purely atmospheric: slanted rain, branching lightning with a fixed shape per strike, a soft white flash and thunder, with strikes at least six seconds apart on a deterministic per-seed schedule. Four diving crows perch at fixed distances (23,000, 32,000, 41,000 and 50,000, nudged only to clear a seeded hazard); each caws and dives at a standing turkey's head height once the turkey is close, and only a slide passes underneath.

## Architecture

The twelve classic scripts load in dependency order under `window.GB`.

- `game/index.html`: responsive HiDPI canvas and accessible status announcements.
- `game/src/config.js`: frozen tuning groups, scene names, palette and clamp/interpolation helpers.
- `game/src/rng.js`: independent reproducible random streams for course generation and effects.
- `game/src/input.js`: keyboard and pointer listeners, held keys and consumable input edges.
- `game/src/audio.js`: WebAudio sound synthesis and the barn-folk music sequencer. Music intensity follows the farmer gap and stun state and turns intense during Frenzy; scarecrow, cart, pot, door, magnet, golden corn, bucket, wheelbarrow, finale, frenzy, frenzyReady, smash, thunder and crow each have a distinct synthesized effect.
- `game/src/art.js`: Canvas primitives, procedural scenery, actors, hazards and collectibles. The farmer renders his mood: a flushed face, a faster net swing and steam from the ears when angry or enraged. The turkey renders a rainbow Frenzy aura and a medal hat (boater, toque or crown); `storm` draws slanted rain and the branching lightning bolt, `frenzyTrail` the rainbow ribbon and speed lines, and `crow` the perched and diving crow.
- `game/src/entities.js`: factories for player, farmer, hazards, pickups and corn decoys. Crow hazards carry a perch height, a live dive height and a dive state.
- `game/src/level.js`: seeded obstacle selection, course generation and checkpoint set-pieces. MISSIONS is the twelve-mission pool with deterministic per-seed selection and progress evaluation; `farmerMood` maps the pursuit gap to CALM, ANGRY or ENRAGED and FARMER_MOOD_LINES holds one taunt pool per mood; TURKEY_LINES is the rotating turkey quip pool; SET_PIECES names each set-piece sound. `stormSchedule` returns the deterministic per-seed lightning strikes for biome 3; four diving crows are placed at fixed distances after the seeded course, so the course itself never changes; the crow rule in `hazardRules` carries biome -1 so it is never randomly selected.
- `game/src/physics.js`: jump/flap/slide motion, shared hitbox geometry, proximity and damage rules. A diving crow's box follows its live height, and the collision check applies the player's top against every hazard's bottom, so a slide passes under a crow while a standing turkey is struck.
- `game/src/particles.js`: bounded weather, action fragments, boost trails and popup lifetimes. Frenzy streams rainbow ribbon motes off the turkey.
- `game/src/ui.js`: title, chase HUD, pause overlay, ranks, medals, end-screen stats panel and both comic endings. The HUD shows the mission card with progress ticks, the farmer mood pill, the active power-up row (including a FRENZY chip) and the bottom-centre rainbow Frenzy meter; the title carries the content line and the C key; the end screen adds a mission summary with check marks and a SMASHES stat; `hatFor` maps a medal to its hat.
- `game/src/game.js`: scene transitions, fixed-step chase simulation, pilot and showcase composition. Tracks corn collected, mission counters, smashes and the in-memory best score and best medal; `syncMissions` awards each finished mission once; drives music intensity, farmer mood and rotating dialogue from the run clock. `addFrenzy`, `tryFrenzy` and `smashHazard` run the Frenzy meter, activation and smashing; `triggerLightning` fires a scheduled storm strike; the step updates the crow dives, pushes the farmer back during Frenzy and doubles award scores; the pilot fills and uses Frenzy and rams straight through hazards while it is active.
- `game/src/main.js`: classic-script boot, optional seed and `?shot=title|play1|play2|end` staging.
- `tools/`: rules simulation, browser QA, shot capture/manifest and package validation utilities.
- `tests/`: collision/damage, five-seed pilot, idle-capture and Phase E, Phase 3, Phase 4 and Phase 5 regression suites with a combined runner.
- `screenshots/`: four Chromium captures used by the entry dossier.
- `main.ts`: reproducible entry packaging through the competition kit.
- `serve.ts`: static local server for development and browser QA.
- `vendor/`: the unchanged `makefun-game.ts` competition packaging library.

`GB.State` names the five scenes: TITLE, PLAYING, PAUSED, CAUGHT and ESCAPED
(stored as `title`, `play`, `paused`, `caught` and `escaped`). `toTitle` and `startRun` prepare scenes;
`pauseGame` and `resumeGame` freeze/continue a run; `finish` enters CAUGHT or ESCAPED once.

Level data stays in `GB.Level`: BIOMES supplies names, moods and phrase/set-piece selections;
OBSTACLE_PHRASES lists the base obstacle pools; SET_PIECES defines checkpoint and finale events;
hazardRules supplies weighted additions, telegraphs, hitbox categories, lookahead and timed cycles.

## Screenshots and verification

The four images in `screenshots/` are real Chromium captures produced by `tools/capture-shots.mjs`. The pilot plays the actual course and freezes the resulting states, using the same entities, physics, hazards, HUD and renderer as live play. Images are captured directly without editing or compositing. Both capture and browser QA read the four-shot manifest at `tools/shots.json`.

The shots show the breadth of the game: (1) the storybook title with the power-up icons and the content line, (2) the golden-hour pumpkin patch with Gobble Frenzy active — rainbow aura, rainbow ribbon, the FRENZY chip, the half-full rainbow meter, the "SMASH! +900" popup and a diving crow — plus the mission card, the power-up row and the farmer mood label together, (3) the kitchen storm with a lightning bolt striking the oven, slanted rain and a half-full Frenzy meter, plus the boiling pot, the flaming oven, the flying knife and the decoy hitting the farmer, and (4) the escaped ending with the crowned turkey, the stats panel with SMASHES, the medal rosette and the mission summary.

`qa-report.json` records passing browser QA: all four shot states, keyboard and pointer controls, a full escaped run, a natural caught state, no browser errors and zero nonlocal requests. See `QA.md` for coverage and reproduction commands. Chromium captures and browser QA are refreshed after upgrade changes.

The tooling requires an already available local Playwright 1.49.1 installation and Chromium. No dependency downloads are needed to run the game. With those tools installed locally, run these commands from the repository root:

```sh
# Terminal 1: leave the local server running for browser QA.
node serve.ts
```

```sh
# Terminal 2:
node tools/capture-shots.mjs
node tools/qa.mjs
node tools/simulation-qa.mjs
MAKEFUN_OUTPUT_DIR=out node main.ts
node tools/validate-package.mjs
```

Capture uses `file://`, a 1280×720 viewport and JPEG quality 85, reducing quality only when needed to stay below 256 KiB per image. Browser QA also exercises the localhost server. Simulation QA runs the real rules in an inert presentation host across five seeds. `main.ts` copies the game and screenshots into the output directory and builds the dossier; `validate-package.mjs` checks containment, classic-script syntax, screenshot limits and reproducible package bytes against `out/`.

## License

MIT. `vendor/makefun-game.ts` is copied unchanged from the competition kit. Game code, vector art and synthesized audio were created for this entry.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pe1by0d4&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
