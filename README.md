# makefun-turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/nagajaja02-pixel/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/nagajaja02-pixel/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobbleston’s Great Barnyard Breakout** — an original, fully offline turkey escape game. Run from dawn at Gobblebrook Farm through the pumpkin patch and the farmhouse kitchen-yard to a sunrise freedom gate. All artwork is procedural Canvas 2D; every sound and the barn-folk music track are synthesized with WebAudio. No external assets, engine, storage, build step, or network calls.

## Run it

```sh
node serve.ts
# Open http://127.0.0.1:8080 (or open game/index.html directly)
```

## Play

A run takes about 2½ minutes. Keep five feathers intact, collect corn, build a clean-dodge combo, and use decoys to keep Farmer Bramble at a comfortable distance. The progress bar shows the route to the gate. Biome checkpoints return one feather. The course uses seed 271128; change it with `?seed=123`.

| Input | Action |
| --- | --- |
| Space / Up | Jump; hold for height; press again for a single flap, then hold to glide |
| Down | Slide under knives; dive faster while airborne |
| X / mouse click | Throw corn behind you to stun the farmer; six-second cooldown |
| P / Escape | Pause / resume |
| R | Restart the run |
| M | Toggle synthesized audio |
| Enter / Space / click | Start from the title or restart after an ending |

Rolling pumpkins, fence gaps, ovens, and vents call for a jump. Flying and swinging knives call for a slide. A pumpkin shield absorbs one hit, a pie gives four seconds of speed, and consecutive clean escapes increase the score multiplier. Warnings and generous spacing give time to react. Audio starts on the first input. Switching windows pauses play.

## Architecture

Classic scripts load in dependency order; each file owns a small subsystem under `window.GB`.

- `game/index.html`: responsive, HiDPI-ready canvas and accessible status announcements.
- `config.js`, `rng.js`: named tuning constants, color palette, deterministic random streams.
- `input.js`, `audio.js`: input edges, held controls, synthesized effects and folk sequencer.
- `art.js`: original vector characters, hazards, architecture, lighting, and parallax scenery.
- `entities.js`: player, farmer, hazard, pickup and corn-decoy state factories.
- `level.js`: seeded obstacle phrases, three biomes, checkpoint set-pieces.
- `physics.js`: variable jumps, flap-gliding, sliding and forgiving hitboxes.
- `particles.js`: dust, feathers, confetti, and floating score feedback.
- `ui.js`: animated title, chase HUD, pause and comic caught/escaped endings.
- `game.js`: fixed 120 Hz simulation, chase state machine, real-course screenshot pilot.
- `main.js`: boot and fixed-seed `?shot=title|play1|play2|end` support.
- `main.ts`: Node 22+ packaging with the kit’s unchanged dossier library.
- `serve.ts`: local static development server.

Screenshots replay the actual course with a look-ahead pilot and freeze the resulting state. They use the same entities, obstacles, physics, HUD and rendering as normal gameplay. The two signature oven/knife phrases are also present in every live run. No screenshot is edited or composited.

## Verification status in this workspace

The five-seed rules simulation and byte-for-byte packaging checks pass. Browser launch, localhost binding, the kit CLI's Git subprocess, and writes to `.git` are denied by this sandbox. Consequently the four included images are provisional source renders through the local Canvas-command recorder and Cairo, **not Chromium captures**; browser integration/network/audio checks and the requested commit remain incomplete. See [QA.md](QA.md) for exact commands, errors and the completion steps. The canonical Playwright capture and QA scripts are included.

## Reproduce screenshots and QA

```sh
cd tools
npm ci
npx playwright install chromium
node capture-shots.mjs
# In another terminal at the repository root: node serve.ts
node qa.mjs
cd ..
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The capture script uses `file://`, 1280×720 viewports and JPEG quality 85, reducing quality only if required to stay under 256 KiB. QA checks each shot, live controls, local-only requests, loop progression, a full winnable run, the caught state, and image dimensions. Successful browser results are recorded in `qa-report.json`; the current file records the environment blockers instead. Rules-only checks can be reproduced with `node tools/simulation-qa.mjs`, and package checks with `node tools/validate-package.mjs` after packaging. The fallback renderer is `node tools/render-source.mjs` and requires local librsvg, Cairo and Python Pillow.

## License

MIT. `vendor/makefun-game.ts` is copied unchanged from the competition kit; all game code, vector art and synthesized audio were created for this entry.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pe1by0d4&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
