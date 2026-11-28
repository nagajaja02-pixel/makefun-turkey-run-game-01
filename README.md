# Gobbleston’s Great Barnyard Breakout

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/nagajaja02-pixel/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/nagajaja02-pixel/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

The make.fun entry `turkey-run-game-01` is an original, fully offline turkey escape game. Run from Gobblebrook Farm through the pumpkin patch and the farmhouse kitchen-yard to a sunrise freedom gate. Artwork is procedural Canvas 2D; effects and barn-folk music are synthesized with WebAudio. The game uses classic scripts, no external assets, no network requests, no storage and no build step.

## Run

Use Node 22+ for the local server and packaging tools, or open `game/index.html` directly.

```sh
node serve.ts
# Open http://127.0.0.1:8080
```

## Play

A run takes about 2½ minutes. Keep five feathers intact, collect corn, build a clean-escape combo and use decoys to keep Farmer Bramble at a comfortable distance. Biome checkpoints restore one feather. The course uses seed 271128; change it with `?seed=123`.

| Input | Action |
| --- | --- |
| Space / Up | Jump; hold for height; press again for one midair flap, then hold to glide |
| Down | Slide under knives; dive faster while airborne |
| X / mouse click | Throw a corn decoy; six-second cooldown |
| P / Escape | Pause / resume |
| R | Restart immediately, including during an ending |
| M | Toggle synthesized audio |
| Enter / Space / click | Start from the title; restart after an ending’s first 0.8 seconds |

Jump presses have a 0.12-second landing buffer and 0.08 seconds of coyote time after leaving the ground. Rolling pumpkins, fence gaps, ovens and vents call for a jump; flying and swinging knives call for a slide. A pumpkin shield absorbs one hit and pie grants four seconds of speed. Hazards touched during damage invulnerability do not earn clean escapes or increase the combo. Audio starts on the first input; switching windows pauses play.

Winning with all five lives kept earns LEGENDARY. A flawless win with at least 95,000 points in at most 140 seconds earns MYTHIC GOBBLER. Wins with any lives lost earn FREE-RANGE HERO, even if checkpoints restore the missing feathers. A loss earns DINNER DODGER.

## Architecture

The twelve classic scripts load in dependency order under `window.GB`.

- `game/index.html`: responsive HiDPI canvas and accessible status announcements.
- `game/src/config.js`, `rng.js`: tuning constants, palette and deterministic random streams.
- `game/src/input.js`, `audio.js`: input edges, held controls, synthesized effects and music.
- `game/src/art.js`: original characters, hazards, architecture, lighting and parallax scenery.
- `game/src/entities.js`, `level.js`: state factories, seeded course and biome checkpoints.
- `game/src/physics.js`: buffered variable jumps, coyote time, flap-gliding and collision rules.
- `game/src/particles.js`: dust, feathers, confetti and score feedback.
- `game/src/ui.js`: title, HUD, pause menu, ending ranks and comic endings.
- `game/src/game.js`: fixed 120 Hz simulation, chase state machine and course pilot.
- `game/src/main.js`: boot and fixed-seed `?shot=title|play1|play2|end` support.
- `main.ts`: packaging with the kit’s unchanged `vendor/makefun-game.ts` library.
- `serve.ts`: local static development server.

## Screenshots and verification

The four images in `screenshots/` are real Chromium captures produced by `tools/capture-shots.mjs`. The pilot plays the actual course and freezes the resulting states, using the same entities, physics, hazards, HUD and renderer as live play. Images are captured directly without editing or compositing. Both capture and browser QA read the four-shot manifest at `tools/shots.json`.

`qa-report.json` records passing browser QA: all four shot states, keyboard and pointer controls, a full escaped run, a natural caught state, no browser errors and zero nonlocal requests. See `QA.md` for coverage and reproduction commands. The coordinator refreshes Chromium captures and browser QA after upgrade changes.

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
