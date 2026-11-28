// Variable jump, one midair flap, sliding hitboxes and fair collision/near-miss rules.
'use strict';
GB.Physics = {
  /** Buffer jumps just before landing and allow ground jumps briefly after leaving a ledge. */
  player(s, dt, controls) {
    const p = s.player;
    p.coyote = p.grounded ? GB.C.COYOTE_TIME : Math.max(0, p.coyote - dt);
    p.jumpBuffer = controls.jump ? GB.C.JUMP_BUFFER : Math.max(0, p.jumpBuffer - dt);
    p.duck = controls.duck && p.grounded;
    if (p.duck)
      p.squash = Math.max(p.squash, GB.Motion.SLIDE_SQUASH);
    const groundJump = () => {
      p.vy = GB.C.JUMP;
      p.grounded = false;
      p.flapped = false;
      p.gliding = false;
      p.stretch = GB.Motion.JUMP_STRETCH;
      p.duck = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      s.audio.sfx('jump');
      GB.Particles.burst(s, GB.C.PLAYER_X, p.y, GB.Effects.JUMP_DUST, 'dust');
    };
    // Predict touchdown using the current descent so an early jump does not spend the flap.
    const descentGravity = GB.C.GRAVITY * (controls.hold && p.flapped ? GB.Motion.GLIDE_GRAVITY : 1) +
      (controls.duck ? GB.Motion.DIVE_ACCELERATION : 0);
    const landingSoon = p.vy >= 0 &&
      GB.C.GROUND - p.y <= p.vy * GB.C.JUMP_BUFFER + .5 * descentGravity * GB.C.JUMP_BUFFER ** 2;
    if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0)) {
      groundJump();
    }
    else if (controls.jump && !landingSoon && !p.flapped) {
      p.vy = Math.min(p.vy, GB.C.FLAP);
      p.flapped = true;
      p.gliding = true;
      p.stretch = GB.Motion.FLAP_STRETCH;
      p.jumpBuffer = 0;
      s.audio.sfx('flap');
      GB.Particles.burst(s, GB.C.PLAYER_X, p.y - GB.Layout.FLAP_BURST_Y, GB.Effects.FLAP_FEATHERS, 'feather');
    }
    const hold = controls.hold;
    let gravity = GB.C.GRAVITY;
    if (hold && p.vy < 0)
      gravity *= GB.Motion.HOLD_GRAVITY;
    if (hold && p.flapped && p.vy > 0) {
      gravity *= GB.Motion.GLIDE_GRAVITY;
      p.vy = Math.min(p.vy, GB.Motion.GLIDE_MAX_FALL);
    }
    if (controls.duck && !p.grounded)
      p.vy += dt * GB.Motion.DIVE_ACCELERATION;
    p.vy += gravity * dt;
    p.y += p.vy * dt;
    if (p.y >= GB.C.GROUND) {
      if (!p.grounded) {
        p.squash = GB.Motion.LAND_SQUASH;
        GB.Particles.burst(s, GB.C.PLAYER_X, GB.C.GROUND, GB.Effects.LAND_DUST, 'dust');
      }
      p.y = GB.C.GROUND;
      p.vy = 0;
      p.grounded = true;
      p.flapped = false;
      p.gliding = false;
      if (p.jumpBuffer > 0)
        groundJump();
    }
    for (const key of ['invuln', 'shield', 'boost', 'squash', 'stretch'])
      p[key] = Math.max(0, p[key] - dt);
    p.magnet = Math.max(0, p.magnet - dt);
  },
  /** Resolve shared collision geometry, retaining the blade's wider near-miss padding. */
  hazardBox(s, h, near = false) {
    const dimensions = GB.Hitboxes;
    // A diving crow is a flying hazard: its box follows its live height (cy),
    // so a slide passes underneath while a standing turkey is struck.
    if (h.type === 'crow') {
      const shape = dimensions.shapes.crow;
      const playerWidth = s.player.duck ? dimensions.SLIDE_HALF_WIDTH : dimensions.STAND_HALF_WIDTH;
      return {
        width: playerWidth + shape.width,
        low: h.cy - shape.height / 2,
        high: h.cy + shape.height / 2,
        top: s.player.y - (s.player.duck ? dimensions.SLIDE_HEIGHT : dimensions.STAND_HEIGHT),
        enabled: h.state !== 'perch' && h.state !== 'gone',
        blade: false
      };
    }
    const blade = h.type === 'knife' || h.type === 'swing';
    const shape = dimensions.shapes[blade ? 'blade' : h.type] ||
      dimensions.shapes[GB.Level.hazardRules[h.type]?.hitbox] || dimensions.shapes.fallback;
    const playerWidth = s.player.duck ? dimensions.SLIDE_HALF_WIDTH : dimensions.STAND_HALF_WIDTH;
    return {
      width: shape.absoluteWidth ? shape.width : playerWidth + shape.width,
      low: blade ? h.y - (near ? dimensions.KNIFE_NEAR_TOP : dimensions.KNIFE_TOP) :
        GB.C.GROUND - (h.active && shape.activeHeight ? shape.activeHeight : shape.height),
      high: blade ? h.y + (near ? dimensions.KNIFE_NEAR_BOTTOM : dimensions.KNIFE_BOTTOM) : GB.C.GROUND,
      top: s.player.y - (s.player.duck ? dimensions.SLIDE_HEIGHT : dimensions.STAND_HEIGHT),
      enabled: !shape.activeOnly || h.active,
      blade
    };
  },
  /** Hazard boxes are intentionally smaller than their illustrated silhouettes. */
  collide(s, h) {
    const box = this.hazardBox(s, h);
    // The top check matters for flying hazards: a ducking turkey passes under
    // a diving crow, whose box bottom sits above the ducked hitbox top. For
    // ground hazards box.high is the ground, so the check is always true there.
    return box.enabled && Math.abs(h.x - s.distance) < box.width && s.player.y > box.low &&
      box.top < box.high;
  },
  /** Measure the remaining gap between the player silhouette and a hazard hitbox. */
  proximity(s, h) {
    const box = this.hazardBox(s, h, true);
    return Math.hypot(Math.max(0, Math.abs(h.x - s.distance) - box.width),
      Math.max(0, box.low - s.player.y, box.top - box.high));
  },
  /** Shield, invulnerability and recovery prevent chain damage from one obstacle. */
  hit(s, h) {
    if (s.player.invuln > 0 || h.hit)
      return;
    h.hit = true;
    s.addFrenzy(GB.C.FRENZY_HIT);
    s.combo = 1;
    s.comboCount = 0;
    s.shake = GB.C.FLASH_HIT * GB.Motion.HIT_SHAKE_FACTOR;
    s.hitstop = GB.Motion.HITSTOP;
    s.player.invuln = GB.Motion.INVULNERABILITY;
    if (s.player.shield > 0) {
      s.player.shield = 0;
      s.screenFlash = GB.C.FLASH_SHIELD;
      s.flashColor = '#fff5c8';
      s.shake = GB.Motion.SHIELD_SHAKE;
      s.audio.sfx('corn');
      GB.Particles.popup(s, GB.C.PLAYER_X, s.player.y - GB.Layout.SHIELD_POPUP_Y,
        'PUMPKIN PROTECTION!', '#b9e6ae', 24);
    }
    else {
      s.lives--;
      s.livesLost++;
      s.farmer.gap -= GB.Motion.HIT_GAP_LOSS;
      s.audio.sfx('hit');
      s.screenFlash = s.lives === 1 ? GB.C.FLASH_LAST_FEATHER : GB.C.FLASH_HIT;
      s.flashColor = s.lives === 1 ? '#fff3d0' : '#ed6b5c';
      if (s.lives === 1)
        s.slowMo = Math.max(s.slowMo, GB.C.LAST_FEATHER_SLOWMO);
      GB.Particles.burst(s, GB.C.PLAYER_X, s.player.y - GB.Layout.HIT_BURST_Y, GB.Effects.HIT_FEATHERS, 'feather');
      GB.Particles.popup(s, GB.C.PLAYER_X, s.player.y - GB.Layout.HIT_POPUP_Y,
        ['STILL NOT A NUGGET!', 'MY GOOD FEATHERS!',
        'A LITTLE OVERDONE!'][Math.floor(s.rand() * 3)], '#ffd3a1', 23);
    }
    if (s.lives <= 0)
      s.finish(false);
  }
};
