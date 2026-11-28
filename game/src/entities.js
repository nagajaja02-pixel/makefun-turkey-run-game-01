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
      gap: GB.Motion.FARMER_START_GAP,
      stun: 0,
      lunge: 0,
      trip: 0
    };
  },
  /** Create a readable, independently tracked obstacle. */
  hazard(type, x, phase = 0) {
    const h = {
      type,
      x,
      phase,
      y: type === 'knife' || type === 'swing' ? GB.Hitboxes.KNIFE_Y : GB.C.GROUND,
      active: true,
      passed: false,
      hit: false,
      smashed: false,
      announced: false,
      near: Infinity,
      ducked: false
    };
    if (type === 'crow') {
      // A crow perches high, then dives at the turkey's head height; its live
      // height (cy) and dive state are tracked separately from its ground y.
      h.y = GB.C.CROW_PERCH_Y;
      h.cy = GB.C.CROW_PERCH_Y;
      h.state = 'perch';
      h.targetY = GB.C.GROUND;
    }
    return h;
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
      x: GB.C.PLAYER_X + GB.Motion.DECOY_OFFSET_X,
      y: s.player.y - GB.Motion.DECOY_OFFSET_Y,
      vx: GB.Motion.DECOY_VX,
      vy: GB.Motion.DECOY_VY,
      life: GB.Motion.DECOY_LIFE
    });
    s.audio.sfx('decoy');
    return true;
  }
};
