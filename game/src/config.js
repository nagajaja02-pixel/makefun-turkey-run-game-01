// Shared tuning values and autumn art direction; logical units are canvas pixels.
'use strict';
window.GB = {};
GB.C = Object.freeze({ W: 1280, H: 720, GROUND: 583, PLAYER_X: 360, GRAVITY: 1650, JUMP: -620, FLAP: -255, BASE_SPEED: 380, FINISH: 60000, BIOME: 20000, MAX_LIVES: 5, DECOY_CD: 6, FIXED: 1 / 120, SEED: 271128 });
GB.P = Object.freeze({ ink: '#193039', deep: '#10242d', cream: '#fff0c4', gold: '#ffd269', orange: '#ef8b35', rust: '#bd4b32', mint: '#9ee0bd', red: '#df5b43' });
/** Restrict a numeric value to a closed interval. */
GB.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Interpolate between two numeric values. */
GB.lerp = (a, b, t) => a + (b - a) * t;
