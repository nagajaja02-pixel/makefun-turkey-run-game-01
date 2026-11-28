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
      p.squash = Math.max(p.squash, .1);
    const groundJump = () => {
      p.vy = GB.C.JUMP;
      p.grounded = false;
      p.flapped = false;
      p.gliding = false;
      p.stretch = .25;
      p.duck = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      s.audio.sfx('jump');
      GB.Particles.burst(s, GB.C.PLAYER_X, p.y, 8, 'dust');
    };
    // Predict touchdown using the current descent so an early jump does not spend the flap.
    const descentGravity = GB.C.GRAVITY * (controls.hold && p.flapped ? .28 : 1) + (controls.duck ? 2600 : 0);
    const landingSoon = p.vy >= 0 &&
      GB.C.GROUND - p.y <= p.vy * GB.C.JUMP_BUFFER + .5 * descentGravity * GB.C.JUMP_BUFFER ** 2;
    if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0)) {
      groundJump();
    }
    else if (controls.jump && !landingSoon && !p.flapped) {
      p.vy = Math.min(p.vy, GB.C.FLAP);
      p.flapped = true;
      p.gliding = true;
      p.stretch = .2;
      p.jumpBuffer = 0;
      s.audio.sfx('flap');
      GB.Particles.burst(s, GB.C.PLAYER_X, p.y - 50, 8, 'feather');
    }
    const hold = controls.hold;
    let gravity = GB.C.GRAVITY;
    if (hold && p.vy < 0)
      gravity *= .58;
    if (hold && p.flapped && p.vy > 0) {
      gravity *= .28;
      p.vy = Math.min(p.vy, 130);
    }
    if (controls.duck && !p.grounded)
      p.vy += dt * 2600;
    p.vy += gravity * dt;
    p.y += p.vy * dt;
    if (p.y >= GB.C.GROUND) {
      if (!p.grounded) {
        p.squash = .2;
        GB.Particles.burst(s, GB.C.PLAYER_X, GB.C.GROUND, 7, 'dust');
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
  /** Hazard boxes are intentionally smaller than their illustrated silhouettes. */
  collide(s, h) {
    const p = s.player, dx = h.x - s.distance, feet = p.y, top = feet - (p.duck ? 31 : 100), half = p.duck ? 31 : 24;
    if (h.type === 'knife' || h.type === 'swing')
      return Math.abs(dx) < half + 49 && feet > h.y - 8 && top < h.y + 12;
    if (h.type === 'gap')
      return Math.abs(dx) < 48 && feet > GB.C.GROUND - 15;
    if (h.type === 'pumpkin')
      return Math.abs(dx) < half + 23 && feet > GB.C.GROUND - 52;
    if (h.type === 'oven')
      return Math.abs(dx) < half + 57 && feet > GB.C.GROUND - (h.active ? 148 : 105);
    const rule = GB.Level.hazardRules[h.type];
    if (rule?.hitbox === 'straw')
      return Math.abs(dx) < half + 36 && feet > GB.C.GROUND - 46;
    if (rule?.hitbox === 'cart')
      return Math.abs(dx) < half + 55 && feet > GB.C.GROUND - 63;
    if (rule?.hitbox === 'steam')
      return h.active && Math.abs(dx) < half + 39 && feet > GB.C.GROUND - 80;
    if (rule?.hitbox === 'door')
      return h.active && Math.abs(dx) < half + 49 && feet > GB.C.GROUND - 92;
    return h.active && Math.abs(dx) < half + 34 && feet > GB.C.GROUND - 83;
  },
  /** Measure the remaining gap between the player silhouette and a hazard hitbox. */
  proximity(s, h) {
    const p = s.player, dx = Math.abs(h.x - s.distance);
    const half = p.duck ? 31 : 24;
    let width = half + 34, low = GB.C.GROUND - 83, high = GB.C.GROUND;
    if (h.type === 'knife' || h.type === 'swing') {
      width = half + 49;
      low = h.y - 10;
      high = h.y + 14;
    }
    else if (h.type === 'gap') {
      width = 48;
      low = GB.C.GROUND - 15;
    }
    else if (h.type === 'pumpkin') {
      width = half + 23;
      low = GB.C.GROUND - 52;
    }
    else if (h.type === 'oven') {
      width = half + 57;
      low = GB.C.GROUND - (h.active ? 148 : 105);
    }
    else {
      const rule = GB.Level.hazardRules[h.type];
      if (rule?.hitbox === 'straw')
        width = half + 36, low = GB.C.GROUND - 46;
      if (rule?.hitbox === 'cart')
        width = half + 55, low = GB.C.GROUND - 63;
      if (rule?.hitbox === 'steam')
        width = half + 39, low = GB.C.GROUND - 80;
      if (rule?.hitbox === 'door')
        width = half + 49, low = GB.C.GROUND - 92;
    }
    const top = p.y - (p.duck ? 31 : 100);
    const horizontal = Math.max(0, dx - width);
    const vertical = Math.max(0, low - p.y, top - high);
    return Math.hypot(horizontal, vertical);
  },
  /** Shield, invulnerability and recovery prevent chain damage from one obstacle. */
  hit(s, h) {
    if (s.player.invuln > 0 || h.hit)
      return;
    h.hit = true;
    s.combo = 1;
    s.comboCount = 0;
    s.shake = GB.C.FLASH_HIT * 32;
    s.hitstop = .075;
    s.player.invuln = 2.2;
    if (s.player.shield > 0) {
      s.player.shield = 0;
      s.screenFlash = GB.C.FLASH_SHIELD;
      s.flashColor = '#fff5c8';
      s.shake = 5;
      s.audio.sfx('corn');
      GB.Particles.popup(s, 360, s.player.y - 130, 'PUMPKIN PROTECTION!', '#b9e6ae', 24);
    }
    else {
      s.lives--;
      s.livesLost++;
      s.farmer.gap -= 48;
      s.audio.sfx('hit');
      s.screenFlash = s.lives === 1 ? GB.C.FLASH_LAST_FEATHER : GB.C.FLASH_HIT;
      s.flashColor = s.lives === 1 ? '#fff3d0' : '#ed6b5c';
      if (s.lives === 1)
        s.slowMo = Math.max(s.slowMo, GB.C.LAST_FEATHER_SLOWMO);
      GB.Particles.burst(s, 360, s.player.y - 70, 17, 'feather');
      GB.Particles.popup(s, 360, s.player.y - 145, ['STILL NOT A NUGGET!', 'MY GOOD FEATHERS!',
        'A LITTLE OVERDONE!'][Math.floor(s.rand() * 3)], '#ffd3a1', 23);
    }
    if (s.lives <= 0)
      s.finish(false);
  }
};
