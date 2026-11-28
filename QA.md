# Verification record

The game implementation and local package checks are complete. The browser capture/integration checks and Git commit remain blocked by the execution sandbox. This entry should not be represented as fully browser-verified or committed.

## Passing checks

- All 12 classic game scripts parse successfully. `game/` contains 13 files, 14 total entries and 66,928 bytes.
- Every static script reference is contained in `game/`. Source inspection found no external URLs, networking APIs, storage APIs, remote assets, or module loading.
- The actual fixed-step simulation completes seeds 271128, 1, 42, 123 and 2026 in 141.09–141.54 seconds, with five feathers remaining. An idle run reaches the caught state.
- Rules-host tests cover jump, midair flap, slide, decoys, keyboard/pointer input, pause/resume, restart and mute. These use the real game code with an inert presentation host; they are not browser integration tests.
- `?shot=title|play1|play2|end` stages are reached by the real course pilot. The end state is genuinely escaped.
- Four JPEGs decode as 1280×720, quality 85, all below 262,144 bytes. The images are unedited renders of the real game drawing code through the fallback Canvas-command recorder and librsvg/Cairo, **not Chromium screenshots**.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` succeeds and writes `out/game/`, `out/screenshots/` and `out/dossier.json`.
- `node tools/validate-package.mjs` passes. The 674,856-byte dossier matches an independent fresh `buildDossier` call byte for byte, and output game files match the source.
- `vendor/makefun-game.ts` is byte-identical to the kit starter's library.

## Blocked checks

1. `npm i -D playwright` cannot reach the npm registry: `EPERM`. The preinstalled cached Playwright 1.49.1 and Chromium were used to attempt capture and QA. The committed package manifest/lock describe that standard public version; cached packages are only in ignored `tools/node_modules/`.
2. Both `node tools/capture-shots.mjs` and `node tools/qa.mjs` fail before navigation because Chromium startup is denied: `FATAL:sandbox_host_linux.cc(41) ... shutdown: Operation not permitted (1)`. The fallback images remain provisional until replaced by `capture-shots.mjs` in an environment that permits Chromium.
3. `node serve.ts` cannot bind to localhost: `listen EPERM ... 127.0.0.1:8080`. Browser console, real request monitoring, WebAudio playback, HiDPI and live browser input checks therefore remain unverified. No claim of zero runtime non-local requests is made; only the static source audit passed.
4. From the kit directory, after reading `check --help`, `MAKEFUN_OFFLINE=1 node cli/makefun.mjs check --repo /home/hatch/workspace/makefun/turkey-run-game-01/repo --worktree --json` exits 1 with `makefun check: git -C: spawnSync git EPERM`. The kit publishes no local grading scorer, so the independent package checks are not an official grade.
5. The repository's `.git` directory is mounted read-only. `git add -A` fails with `Unable to create .../.git/index.lock: Read-only file system`. A commit cannot be created, and there is no commit SHA. No push was attempted.

## Resume verification in a permitted environment

```sh
node serve.ts
# In another terminal:
cd tools
npm ci
npx playwright install chromium
node capture-shots.mjs
node qa.mjs
cd ..
MAKEFUN_OUTPUT_DIR=out node main.ts
node tools/validate-package.mjs
# Run the kit's check against this worktree/commit and the session transcript bundle.
git add -A
git commit -m "Build Gobbleston's Great Barnyard Breakout v1"
```

Reports: `simulation-report.json`, `source-render-report.json`, `package-report.json`, and `qa-report.json`.
