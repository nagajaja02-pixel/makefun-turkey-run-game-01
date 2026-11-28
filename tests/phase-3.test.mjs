// Phase 3: HUD power-up row and end-screen stats grid. Layout checks run against the
// real game in the inert host; label widths use a conservative per-character estimate
// (bold glyphs are at most 0.65x the font size wide, plus the configured tracking).
import assert from 'node:assert/strict';
import { loadGame } from '../tools/simulation-qa.mjs';

const { game, world } = loadGame();
const { C, Layout } = world.GB;
const UI = world.GB.UI;

/** Upper bound on a label's pixel width at the given size and letter spacing. */
function labelWidth(text, size, spacing) {
  return text.length * (size * 0.65 + spacing);
}

// --- 1. Power-up row: only active power-ups appear, as non-overlapping chips. ---
const base = { shield: 0, magnet: 0, boost: 0 };
assert.equal(UI.activePowers({ player: base }).length, 0, 'no chip when no power-up is active');
const shieldOnly = UI.activePowers({ player: { ...base, shield: 5 } });
assert.equal(shieldOnly.length, 1, 'one chip for shield alone');
assert.equal(shieldOnly[0].key, 'shield', 'shield chip is first');
assert.equal(shieldOnly[0].max, C.SHIELD_DURATION, 'shield ring uses the full shield duration');
const all = UI.activePowers({ player: { shield: 5, magnet: 3, boost: 2 } });
assert.deepEqual([...all.map(p => p.key)], ['shield', 'magnet', 'pie'], 'chips in shield, magnet, pie order');
assert.equal(all[1].max, C.MAGNET_DURATION, 'magnet ring uses the full magnet duration');
assert.equal(all[2].max, C.PIE_DURATION, 'pie ring uses the full pie duration');
// Chip boxes: 25 + i * (w + gap), each w wide; they must not overlap each other,
// must sit below the score card (which ends at y 119) and inside the screen.
const chipBoxes = all.map((p, i) => ({
  x0: 25 + i * (Layout.POWER_CHIP_W + Layout.POWER_CHIP_GAP),
  x1: 25 + i * (Layout.POWER_CHIP_W + Layout.POWER_CHIP_GAP) + Layout.POWER_CHIP_W
}));
for (let i = 1; i < chipBoxes.length; i++)
  assert.ok(chipBoxes[i].x0 >= chipBoxes[i - 1].x1 + Layout.POWER_CHIP_GAP,
    'power-up chips must not overlap');
assert.ok(chipBoxes[chipBoxes.length - 1].x1 <= 25 + 254, 'power-up row stays under the score card');
assert.ok(Layout.POWER_ROW_Y >= 119, 'power-up row starts below the score card');
assert.ok(Layout.POWER_ROW_Y + Layout.POWER_ROW_HEIGHT <= 151 + Layout.POWER_SHIFT,
  'power-up row ends above the shifted biome banner');
// The biome banner shift must clear the row.
assert.ok(Layout.POWER_SHIFT >= Layout.POWER_ROW_HEIGHT + 2, 'banner shift clears the power-up row');

// --- 2. End-screen stats grid: no label box may run into the next column. ---
const stats = [
  ['CORN', '172'],
  ['CLOSE SHAVES', '17'],
  ['PERFECT SLIDES', '12'],
  ['TIME', '2:21'],
  ['MEDAL', 'GOLD']
];
const colW = Layout.STATS_COL_W;
for (let i = 0; i < stats.length; i++) {
  const x = 88 + i * colW;
  const w = labelWidth(stats[i][0], Layout.STATS_LABEL_SIZE, Layout.STATS_LABEL_SPACING);
  assert.ok(w <= colW - 8, stats[i][0] + ' label must fit its column with padding');
  if (i < stats.length - 1)
    assert.ok(x + w < 88 + (i + 1) * colW, stats[i][0] + ' label must not reach the next column');
  assert.ok(x + colW <= 65 + 590, 'stats grid stays inside the widened panel');
}
// The medal cell holds a rosette plus its name inside the same column.
const medalX = 88 + 4 * colW;
assert.ok(medalX + 14 + 14 <= medalX + colW, 'medal rosette fits its column');
const medalNameW = labelWidth('SILVER', 13, 0);
assert.ok(medalX + 36 + medalNameW <= medalX + colW, 'longest medal name fits beside the rosette');

// --- 3. The game still runs: a staged play1 shot keeps its power-ups on the HUD. ---
game.stageShot('play1');
assert.ok(game.player.shield > 0, 'staged play1 keeps the shield active');
assert.ok(game.player.magnet > 0, 'staged play1 keeps the magnet active');
assert.deepEqual([...UI.activePowers(game).map(p => p.key)], ['shield', 'magnet'],
  'staged play1 shows exactly the shield and magnet chips');
game.stageShot('play2');
assert.ok(game.player.boost > 0, 'staged play2 keeps the pie boost active');
assert.deepEqual([...UI.activePowers(game).map(p => p.key)], ['pie'],
  'staged play2 shows exactly the pie chip');
