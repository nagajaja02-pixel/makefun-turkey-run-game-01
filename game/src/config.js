// Shared tuning values and autumn art direction; logical units are canvas pixels.
'use strict';
window.GB = {};
GB.C = Object.freeze({
  W: 1280,
  H: 720,
  GROUND: 583,
  PLAYER_X: 360,
  GRAVITY: 1650,
  JUMP: -620,
  FLAP: -255,
  JUMP_BUFFER: .12,
  COYOTE_TIME: .08,
  END_RESTART_DELAY: .8,
  MYTHIC_SCORE: 95000,
  MYTHIC_TIME: 140,
  BASE_SPEED: 380,
  FINISH: 60000,
  BIOME: 20000,
  MAX_LIVES: 5,
  DECOY_CD: 6,
  MAGNET_DURATION: 7,
  MAGNET_RADIUS: 330,
  MAGNET_PULL_SPEED: 620,
  GOLDEN_CORN_BONUS: 5,
  GOLDEN_CORN_CHANCE: .07,
  BUCKET_SETPIECE_TIME: 3.5,
  WHEELBARROW_CHASE_TIME: 5.2,
  WHEELBARROW_BREAK_TIME: 1.6,
  WHEELBARROW_SPEED_SURGE: 105,
  FINALE_SPEED_SURGE: 32,
  NEAR_MISS_DISTANCE: 33,
  NEAR_MISS_SLOWMO: .14,
  LAST_FEATHER_SLOWMO: .24,
  FLASH_SHIELD: .16,
  FLASH_HIT: .38,
  FLASH_LAST_FEATHER: .52,
  HARDER_SPEED: 24,
  FIXED: 1 / 120,
  SEED: 271128
});
GB.P = Object.freeze({
  ink: '#193039',
  deep: '#10242d',
  cream: '#fff0c4',
  gold: '#ffd269',
  orange: '#ef8b35',
  rust: '#bd4b32',
  mint: '#9ee0bd',
  red: '#df5b43'
});
/** Restrict a numeric value to a closed interval. */
GB.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Interpolate between two numeric values. */
GB.lerp = (a, b, t) => a + (b - a) * t;
