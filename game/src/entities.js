// State factories for the turkey, pursuer, hazards, collectibles and decoy projectiles.
'use strict';
GB.Entities = {
  /** Create a fresh player; y is the turkey's feet, not its centre. */
  turkey() {
    return {
      y: GB.C.GROUND,
      vy: 0,
      grounded: true,
      coyote: 0,
      jumpBuffer: 0,
      duck: false,
      flapped: false,
      gliding: false,
      invuln: 0,
      shield: 0,
      boost: 0,
      magnet: 0,
      squash: 0,
      stretch: 0
    };
  },
  /** Initialize the pursuer gap, stun and trip state. */
  farmer() {
    return {
      gap: 240,
      stun: 0,
      lunge: 0,
      trip: 0
    };
  },
  /** Create a readable, independently tracked obstacle. */
  hazard(type, x, phase = 0) {
    return {
      type,
      x,
      phase,
      y: type === 'knife' || type === 'swing' ? 505 : GB.C.GROUND,
      active: true,
      passed: false,
      hit: false,
      announced: false,
      near: Infinity,
      ducked: false
    };
  },
  /** Create an untaken collectible at a world coordinate. */
  pickup(type, x, y) {
    return {
      type,
      x,
      y,
      taken: false
    };
  },
  /** A corn decoy travels backward toward the farmer and stuns on arrival. */
  decoy(s) {
    if (s.cooldown > 0)
      return false;
    s.cooldown = GB.C.DECOY_CD;
    s.decoys.push({
      x: GB.C.PLAYER_X + 20,
      y: s.player.y - 65,
      vx: -430,
      vy: -180,
      life: 1
    });
    s.audio.sfx('decoy');
    return true;
  }
};
