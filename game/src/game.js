// Deterministic chase simulation, cosmetic atmosphere, layered composition and screenshot tableaux.
'use strict';
const PLAY1_SHOWCASE_OVEN_X = 6000;
const PLAY1_OVEN_JUMP_LOOKAHEAD = .85;
const PLAY1_OVEN_FLAP_WINDOW = 450;
const PLAY1_SHOT_DISTANCE = 6015;
GB.Game = class BarnyardBreakout {
  /** Connect canvas, input and audio, then prepare the title. */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = new GB.Audio();
    this.input = new GB.Input(canvas, this.audio);
    this.seed = GB.C.SEED;
    this.frames = 0;
    this.last = 0;
    this.acc = 0;
    this.shot = null;
    this.pendingJump = false;
    this.pendingDecoy = false;
    this.reset('title');
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.frame = this.frame.bind(this);
  }
  /** Scale backing pixels for HiDPI while keeping all gameplay in 1280 × 720. */
  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = GB.C.W * dpr;
    this.canvas.height = GB.C.H * dpr;
    this.dpr = dpr;
  }
  /** Create a fresh deterministic course and clear transient state. */
  reset(mode = 'play') {
    const level = GB.Level.generate(this.seed);
    Object.assign(this, {
      mode,
      time: 0,
      elapsed: 0,
      endTime: 0,
      distance: 0,
      biome: 0,
      score: 0,
      lives: GB.C.MAX_LIVES,
      livesLost: 0,
      combo: 1,
      comboCount: 0,
      bestCombo: 1,
      player: GB.Entities.turkey(),
      farmer: GB.Entities.farmer(),
      hazards: level.hazards,
      pickups: level.pickups,
      particles: [],
      decoys: [],
      cooldown: 0,
      shake: 0,
      hitstop: 0,
      banner: 0,
      event: '',
      eventTime: 0,
      rand: GB.random(this.seed + 17),
      dustClock: 0,
      ambientClock: 0,
      trailClock: 0,
      sceneOffset: null,
      camY: 0
    });
    this.runCount = this.runCount || 0;
    this.harder = mode === 'harder' ? true : mode === 'play' ? !!this.harderNext : false;
    this.harderNext = false;
    this.nearMisses = 0;
    this.perfectSlides = 0;
    this.bucketTimer = 0;
    this.chaseTimer = 0;
    this.vehicleBreakTimer = 0;
    this.vehicle = '';
    this.finale = false;
    this.finaleAnnounced = false;
    this.slowMo = 0;
    this.screenFlash = 0;
    this.flashColor = '#fff0c4';
    this.cameraZoom = 1;
    this.pendingJump = false;
    this.pendingDecoy = false;
    this.acc = 0;
    this.input.clear();
    this.announce(mode === 'title' ? 'Gobbleston’s Great Barnyard Breakout. Press Space to run.' : 'Run started.');
  }
  /** Update the screen-reader status for a scene change. */
  announce(text) {
    document.getElementById('status').textContent = text;
  }
  /** End once, keeping the actual earned score for either comic ending. */
  finish(win) {
    if (this.mode !== 'play')
      return;
    this.mode = win ? 'escaped' : 'caught';
    if (win)
      this.runCount++;
    this.endTime = 0;
    this.input.clear();
    if (win)
      this.score += this.lives * 1500 + this.bestCombo * 250;
    this.audio.sfx(win ? 'win' : 'caught');
    this.announce(win ? 'Escaped! Press R to run again.' : 'Caught! Press R to try again.');
  }
  /** User controls are shared by real play and deterministic screenshot pilots. */
  controls() {
    return {
      jump: this.input.press('Space', 'ArrowUp'),
      hold: this.input.down('Space', 'ArrowUp'),
      duck: this.input.down('ArrowDown'),
      decoy: this.input.press('KeyX') || this.input.click()
    };
  }
  /** Look ahead at the same public obstacle geometry a player can see. */
  pilot(shot = null, lagPx = 0) {
    const speed = this.speed(), h = this.hazards.find(h => !h.passed && h.x > this.distance - 80), p = this.player;
    let jump = false, duck = false;
    if (h) {
      const dx = h.x - this.distance;
      const rule = GB.Level.hazardRules[h.type];
      const showcaseOvenJump = shot === 'play1' && h.type === 'oven' && h.x === PLAY1_SHOWCASE_OVEN_X;
      if (h.type === 'knife' || h.type === 'swing')
        duck = dx < 210 - lagPx && dx > -110;
      else {
        const approach = rule ? speed * rule.lookahead : h.type === 'oven' ?
          speed * (showcaseOvenJump ? PLAY1_OVEN_JUMP_LOOKAHEAD : .66) : speed * .43;
        if (dx < approach - lagPx && dx > 30 && p.grounded)
          jump = true;
        if (showcaseOvenJump && !p.grounded && !p.flapped && p.vy >= 0 && dx < PLAY1_OVEN_FLAP_WINDOW && dx > 0)
          jump = true;
      }
    }
    return {
      jump,
      hold: !duck,
      duck,
      decoy: this.cooldown <= 0 && this.farmer.gap < 210
    };
  }
  /** Calculate gradually increasing forward speed and pie boost. */
  speed() {
    const harder = this.harder ? GB.C.HARDER_SPEED : 0;
    const finale = this.finale ? GB.C.FINALE_SPEED_SURGE : 0;
    const vehicle = this.chaseTimer > 0 ? GB.C.WHEELBARROW_SPEED_SURGE : 0;
    return GB.C.BASE_SPEED + Math.min(65, this.distance / 1000) + harder + finale + vehicle +
      (this.player.boost > 0 ? 95 : 0);
  }
  /** One fixed step. Returns immediately for paused or completed states. */
  step(dt, controls) {
    if (this.mode !== 'play')
      return;
    this.elapsed += dt;
    this.time += dt;
    const scale = this.slowMo > 0 ? .42 : 1;
    const worldDt = dt * scale;
    this.slowMo = Math.max(0, this.slowMo - dt);
    this.screenFlash = Math.max(0, this.screenFlash - dt);
    this.cameraZoom = GB.lerp(this.cameraZoom, 1, dt * 7);
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.player.jumpBuffer = controls.jump ? GB.C.JUMP_BUFFER : this.player.jumpBuffer;
      this.player.duck = controls.duck && this.player.grounded;
      if (controls.decoy)
        GB.Entities.decoy(this);
      return;
    }
    const p = this.player, f = this.farmer;
    this.distance += this.speed() * worldDt;
    this.score += dt * 8;
    this.cooldown = Math.max(0, this.cooldown - worldDt);
    this.eventTime = Math.max(0, this.eventTime - worldDt);
    this.banner = Math.max(0, this.banner - worldDt);
    this.bucketTimer = Math.max(0, this.bucketTimer - worldDt);
    this.chaseTimer = Math.max(0, this.chaseTimer - worldDt);
    this.vehicleBreakTimer = Math.max(0, this.vehicleBreakTimer - worldDt);
    if (this.chaseTimer <= 0 && this.vehicle === 'wheelbarrow') {
      this.vehicle = 'broken';
      this.vehicleBreakTimer = GB.C.WHEELBARROW_BREAK_TIME;
    }
    if (this.vehicle === 'broken' && this.vehicleBreakTimer <= 0)
      this.vehicle = '';
    this.shake = Math.max(0, this.shake - dt * 33);
    GB.Physics.player(this, worldDt, controls);
    if (controls.decoy)
      GB.Entities.decoy(this);
    f.stun = Math.max(0, f.stun - worldDt);
    f.trip = Math.max(0, f.trip - worldDt);
    f.gap = GB.clamp(f.gap + (f.stun > 0 ? 29 : -1.1) * worldDt, 0, 280);
    if (this.chaseTimer > 0)
      f.gap = Math.max(f.gap, 255);
    this.finale = this.distance > GB.C.FINISH - 1400;
    if (this.finale && !this.finaleAnnounced) {
      this.finaleAnnounced = true;
      this.event = 'SUNRISE DASH. THE GATE IS YOURS.';
      this.eventTime = 3;
      GB.Particles.popup(this, 640, 300, 'VICTORY LAP!', '#ffe7a6', 30);
    }
    if (this.finale)
      f.gap = Math.max(f.gap, 270);
    f.lunge = GB.lerp(f.lunge, f.gap < 105 ? 1 : 0, worldDt * 5);
    if (f.gap < 40)
      this.finish(false);
    for (const d of this.decoys) {
      d.x += d.vx * worldDt;
      d.y += d.vy * worldDt;
      d.vy += worldDt * 620;
      d.life -= worldDt;
      if (!d.impacted && d.x < GB.C.PLAYER_X - f.gap + 60) {
        d.impacted = true;
        d.life = .65;
        d.vx = 85;
        d.vy = -170;
        f.stun = 3;
        f.gap = Math.min(280, f.gap + 50);
        this.score += 250 * this.combo;
        this.audio.sfx('gobble');
        GB.Particles.burst(this, d.x, d.y, 15, 'confetti');
        GB.Particles.popup(this, Math.max(150, d.x), d.y - 80, 'CORN-FUSED!', GB.P.mint, 25);
        GB.Particles.popup(this, 990, 270, 'DECOY DISTRACTION!  ×' + this.combo, GB.P.gold, 23);
      }
    }
    this.decoys = this.decoys.filter(d => d.life > 0);
    for (const h of this.hazards) {
      const dx = h.x - this.distance;
      if (dx < -180 || dx > 1400)
        continue;
      const was = h.active;
      const rule = GB.Level.hazardRules[h.type];
      if (rule?.cycle) {
        const cycleAt = (this.time + h.phase) % rule.cycle.period;
        if (rule.hitbox === 'door') {
          const slamAt = rule.cycle.warmup + rule.cycle.warning;
          const activeTime = rule.cycle.active * (this.harder ? .88 : 1);
          h.stage = cycleAt < rule.cycle.warmup ? 'clear' : cycleAt < slamAt ? 'warning' :
            cycleAt < slamAt + activeTime ? 'down' : 'retract';
          h.active = h.stage === 'down';
        }
        else {
          h.stage = cycleAt < rule.cycle.active * (this.harder ? .88 : 1) ? 'boiling' : 'calm';
          h.active = h.stage === 'boiling';
        }
      }
      else {
        h.active = (this.time + h.phase) % 3.8 < (this.harder ? 3.0 : 2.8);
      }
      if (!was && h.active && (h.type === 'oven' || h.type === 'vent' || h.type === 'pot' || h.type === 'door')) {
        this.audio.sfx('oven');
        GB.Particles.burst(this, dx + GB.C.PLAYER_X, GB.C.GROUND - 120, 7, 'ember');
      }
      if (h.active && (h.type === 'oven' || h.type === 'vent' || h.type === 'pot') && dx < 930 &&
        this.rand() < dt * 10)
        GB.Particles.burst(this, dx + GB.C.PLAYER_X, GB.C.GROUND - (h.type === 'oven' ? 180 : 70), 1, 'ember');
      if (!h.announced && dx < 680) {
        h.announced = true;
        if (h.type === 'knife' || h.type === 'swing')
          this.audio.sfx('knife');
      }
      if (!h.passed && dx < 200 && dx > -180)
        h.near = Math.min(h.near, GB.Physics.proximity(this, h));
      if (!h.passed && (h.type === 'knife' || h.type === 'swing') && p.duck && Math.abs(dx) < 80)
        h.ducked = true;
      if (!h.passed && this.chaseTimer <= 0 && GB.Physics.collide(this, h)) {
        if (p.invuln > 0)
          h.hit = true;
        GB.Physics.hit(this, h);
      }
      if (!h.passed && dx < -105) {
        h.passed = true;
        if (!h.hit) {
          this.comboCount++;
          this.combo = 1 + Math.min(7, Math.floor(this.comboCount / 3));
          this.bestCombo = Math.max(this.bestCombo, this.combo);
          this.score += 125 * this.combo;
          GB.Particles.popup(this, 420, p.y - 145, 'CLEAN ESCAPE!  +' + 125 * this.combo, GB.P.gold, 23);
          if (h.near <= GB.C.NEAR_MISS_DISTANCE) {
            this.nearMisses++;
            this.score += 70 * this.combo;
            this.slowMo = Math.max(this.slowMo, GB.C.NEAR_MISS_SLOWMO);
            this.cameraZoom = 1.035;
            GB.Particles.popup(this, 430, p.y - 180, 'CLOSE SHAVE!  +70', '#ffe28a', 21);
          }
          if (h.ducked && (h.type === 'knife' || h.type === 'swing')) {
            this.perfectSlides++;
            this.score += 110 * this.combo;
            this.slowMo = Math.max(this.slowMo, GB.C.NEAR_MISS_SLOWMO);
            this.cameraZoom = 1.045;
            GB.Particles.popup(this, 430, p.y - 215, 'PERFECT SLIDE!  +110', '#b9f0d0', 21);
          }
        }
      }
    }
    for (const v of this.pickups) {
      if (v.taken)
        continue;
      const center = p.y - (p.duck ? 20 : 56);
      if (p.magnet > 0 && (v.type === 'corn' || v.type === 'goldenCorn')) {
        const pullX = this.distance - v.x, pullY = center - v.y;
        const range = Math.hypot(pullX, pullY);
        if (range < GB.C.MAGNET_RADIUS && range > 1) {
          const drift = Math.min(GB.C.MAGNET_PULL_SPEED * dt, range);
          v.x += pullX / range * drift;
          v.y += pullY / range * drift;
        }
      }
      const pickupDx = Math.abs(v.x - this.distance);
      if (pickupDx > 70)
        continue;
      if (pickupDx < 53 && Math.abs(v.y - center) < 74) {
        v.taken = true;
        if (v.type === 'corn' || v.type === 'goldenCorn') {
          const multiplier = v.type === 'goldenCorn' ? GB.C.GOLDEN_CORN_BONUS : 1;
          const reward = 50 * this.combo * multiplier;
          this.score += reward;
          GB.Particles.popup(this, GB.C.PLAYER_X + 125, Math.min(355, p.y - 150), '+' + reward,
            v.type === 'goldenCorn' ? '#ffe27a' : GB.P.gold, v.type === 'goldenCorn' ? 25 : 19);
          if (v.type === 'goldenCorn')
            GB.Particles.burst(this, GB.C.PLAYER_X + 25, p.y - 55, 12, 'confetti');
          this.audio.sfx('corn');
        }
        if (v.type === 'shield') {
          p.shield = 14;
          this.audio.sfx('corn');
          GB.Particles.popup(this, 360, p.y - 155, 'PUMPKIN SHIELD!', GB.P.mint, 26);
        }
        if (v.type === 'pie') {
          p.boost = 4;
          this.audio.sfx('gobble');
          GB.Particles.popup(this, 360, p.y - 155, 'PIE-POWERED!', GB.P.gold, 27);
        }
        if (v.type === 'magnet') {
          p.magnet = GB.C.MAGNET_DURATION;
          this.audio.sfx('gobble');
          GB.Particles.popup(this, 360, p.y - 155, 'CORN COMET!', '#a8e9e5', 27);
        }
      }
    }
    const next = Math.min(2, Math.floor(this.distance / GB.C.BIOME));
    if (next !== this.biome)
      GB.Level.checkpoint(this, next);
    this.dustClock -= dt;
    if (this.dustClock <= 0 && p.grounded) {
      GB.Particles.burst(this, GB.C.PLAYER_X - 25, GB.C.GROUND, 2, 'dust');
      this.dustClock = p.boost > 0 ? .035 : .085;
    }
    GB.Particles.atmosphere(this, dt);
    GB.Particles.update(this, dt);
    this.camY = GB.lerp(this.camY, (p.y - GB.C.GROUND) * .035, dt * 4);
    if (this.distance >= GB.C.FINISH)
      this.finish(true);
  }
  /** Process menu actions independently from the fixed-step world clock. */
  update(dt) {
    this.frames++;
    if (this.input.press('KeyM'))
      this.audio.toggle();
    if (this.input.press('KeyR')) {
      this.shot = null;
      this.reset('play');
      return;
    }
    if (this.input.press('KeyP', 'Escape') || (this.input.press('Blur') && this.mode === 'play')) {
      if (this.mode === 'play') {
        this.mode = 'paused';
        this.announce('Paused. P to resume.');
      }
      else if (this.mode === 'paused') {
        this.mode = 'play';
        this.announce('Resumed.');
      }
      return;
    }
    if (this.shot) {
      this.input.clear();
      return;
    }
    if (this.mode === 'title') {
      this.time += dt;
      this.distance += dt * 100;
      if (this.input.press('Space', 'Enter', 'ArrowUp') || this.input.click()) {
        this.reset('play');
        this.audio.sfx('gobble');
      }
      return;
    }
    if (this.mode === 'caught' || this.mode === 'escaped') {
      this.time += dt;
      this.endTime += dt;
      if (this.mode === 'escaped' && this.input.press('KeyH')) {
        this.harderNext = true;
        this.reset('play');
        return;
      }
      const restartKey = this.input.press('Space', 'Enter');
      const restartClick = this.input.click();
      if (this.endTime >= GB.C.END_RESTART_DELAY && (restartKey || restartClick))
        this.reset('play');
      return;
    }
    if (this.mode === 'paused') {
      if (this.input.click())
        this.mode = 'play';
      return;
    }
    const controls = this.controls();
    this.pendingJump = this.pendingJump || controls.jump;
    this.pendingDecoy = this.pendingDecoy || controls.decoy;
    this.acc += dt;
    while (this.acc >= GB.C.FIXED) {
      this.step(GB.C.FIXED, {
        ...controls,
        jump: this.pendingJump,
        decoy: this.pendingDecoy
      });
      this.pendingJump = false;
      this.pendingDecoy = false;
      this.acc -= GB.C.FIXED;
    }
    this.audio.update(this.mode === 'play');
  }
  /** Draw world, effects, then crisp fixed-position UI. */
  draw() {
    const c = this.ctx, A = GB.Art;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, 1280, 720);
    if (this.mode === 'caught' || this.mode === 'escaped') {
      GB.UI.end(c, this);
      return;
    }
    c.save();
    if (this.shake > 0 && !this.shot)
      c.translate((this.rand() - .5) * this.shake, (this.rand() - .5) * this.shake);
    if (this.cameraZoom !== 1) {
      c.translate(GB.C.PLAYER_X, GB.C.GROUND);
      c.scale(this.cameraZoom, this.cameraZoom);
      c.translate(-GB.C.PLAYER_X, -GB.C.GROUND);
    }
    c.translate(0, -this.camY);
    A.background(c, this);
    GB.Particles.draw(c, this, true);
    if (this.mode === 'title') {
      A.oven(c, 1190, 583, this.time, true, .78);
      A.knife(c, 1192, 378, -.55);
      for (let i = 0; i < 5; i++)
        A.corn(c, 730 + i * 95, 455 - Math.sin(i) * 25, .65);
    }
    else {
      const fx = GB.C.PLAYER_X - this.farmer.gap;
      if (this.vehicle === 'wheelbarrow' || this.vehicle === 'broken')
        A.wheelbarrow(c, fx + 16, GB.C.GROUND, this.time, this.vehicle === 'broken');
      A.farmer(c, fx, GB.C.GROUND, this.time, this.farmer.stun > 0, this.farmer.lunge, 1,
        this.farmer.trip, this.vehicle === 'wheelbarrow');
      if (this.bucketTimer > 0 && this.biome === 1)
        A.bucket(c, fx + 72, GB.C.GROUND, this.time, this.farmer.trip > 0);
      for (const h of this.hazards) {
        if (this.chaseTimer <= 0 && h.x - this.distance > -240 && h.x - this.distance < 1120)
          A.hazard(c, h, this);
      }
      for (const v of this.pickups) {
        if (!v.taken && v.x - this.distance > -80 && v.x - this.distance < 1000)
          A.pickup(c, v, this);
      }
      if (this.distance > GB.C.FINISH - 1400) {
        A.gate(c, GB.C.PLAYER_X + GB.C.FINISH - this.distance);
        A.text(c, 'FREEDOM GATE', GB.C.PLAYER_X + GB.C.FINISH - this.distance, 205, 20, '#fff0c2', 'center', 4);
      }
      for (const d of this.decoys) {
        c.save();
        c.translate(d.x, d.y);
        c.rotate(d.x * .05);
        A.corn(c, 0, 0, .75);
        c.restore();
        A.line(c, [[d.x + 30, d.y - 6], [d.x + 68, d.y - 12]], '#ffe19c', 3);
      }
      A.boostTrail(c, this);
      A.turkey(c, GB.C.PLAYER_X, this.player.y, 1.12, {
        time: this.time,
        air: !this.player.grounded,
        duck: this.player.duck,
        shield: this.player.shield > 0,
        magnet: this.player.magnet > 0,
        boost: this.player.boost > 0,
        invuln: this.player.invuln > 0,
        squash: this.player.squash,
        stretch: this.player.stretch,
        glide: this.player.gliding
      });
      GB.Particles.draw(c, this);
      // Directional chase typography floats in the negative space above the farmer.
      if (this.farmer.stun <= 0) {
        const shoutX = this.shot === 'play1' ? 145 : Math.max(140, fx + 20);
        const shoutY = this.shot === 'play1' ? 345 : 254;
        A.text(c, this.farmer.gap < 110 ? 'DINNER IS SERVED!' : 'COME BACK, ENTRÉE!', shoutX, shoutY,
          16, '#fff0c6', 'center', 4);
      }
    }
    A.foreground(c, this);
    c.restore();
    A.vignette(c, this.biome);
    if (this.mode === 'title')
      GB.UI.title(c, this);
    else
      GB.UI.hud(c, this);
    if (this.mode === 'paused')
      GB.UI.pause(c, this);
    if (this.screenFlash > 0) {
      c.save();
      c.globalAlpha = Math.min(.7, this.screenFlash / GB.C.FLASH_HIT * .7);
      c.fillStyle = this.flashColor;
      c.fillRect(0, 0, GB.C.W, GB.C.H);
      c.restore();
    }
  }
  /** Pilot the fixed-seed course, then freeze a composed showcase for each requested screenshot. */
  stageShot(name) {
    this.reset(name === 'title' ? 'title' : 'play');
    if (name === 'title') {
      this.time = 2.25;
      this.distance = 720;
    }
    else {
      const target = name === 'play1' ? PLAY1_SHOT_DISTANCE : name === 'play2' ? 45090 : GB.C.FINISH;
      let steps = 0;
      while (this.mode === 'play' && this.distance < target && steps++ < 26000)
        this.step(GB.C.FIXED, this.pilot(name));
      if (name === 'play2' &&
        this.mode === 'play') { // Capture the actual decoy moment, just before it reaches its target.
        this.cooldown = 0;
        GB.Entities.decoy(this);
        for (let i = 0; i < 70; i++)
          this.step(GB.C.FIXED, this.pilot());
      }
    }
    if (name === 'play1' || name === 'play2')
      this.composeShot(name);
    this.shot = name;
    this.draw();
    return {
      mode: this.mode,
      distance: this.distance,
      lives: this.lives,
      time: this.elapsed
    };
  }
  /** Arrange frozen showcase props after the real pilot run; live course rules remain untouched. */
  composeShot(name) {
    const dawn = name === 'play1', px = GB.C.PLAYER_X;
    this.banner = 0;
    this.eventTime = 0;
    this.camY = 0;
    this.shake = 0;
    this.sceneOffset = dawn ? 150 : 180;
    Object.assign(this.player, {
      y: dawn ? 326 : 443, grounded: false, duck: false, invuln: 0,
      shield: dawn ? 8 : 0, boost: dawn ? 0 : 3, squash: 0, gliding: false
    });
    Object.assign(this.farmer, { gap: dawn ? 145 : 195, lunge: dawn ? 1 : 0, stun: dawn ? 0 : 3, trip: 0 });
    this.hazards = [];
    const oven = GB.Entities.hazard('oven', this.distance + (dawn ? 45 : 480));
    const knife = GB.Entities.hazard('knife', this.distance + (dawn ? 580 : 700));
    knife.y = dawn ? 393 : 466;
    this.hazards.push(oven, knife);
    this.pickups = [];
    if (dawn) {
      for (let i = 0; i < 6; i++) {
        const dx = 155 + i * 71, y = 365 - Math.sin(i / 5 * Math.PI) * 110;
        this.pickups.push(GB.Entities.pickup('corn', this.distance + dx, y));
      }
    }
    this.particles = [];
    this.decoys = [];
    // Pre-roll only weather and trails so the frozen frame has an established atmosphere.
    for (let i = 0; i < 150; i++) {
      GB.Particles.atmosphere(this, .02);
      GB.Particles.update(this, .02);
    }
    if (!dawn) {
      const fx = px - this.farmer.gap;
      this.decoys.push({ x: fx + 37, y: 473, impacted: true });
      GB.Particles.burst(this, fx + 30, 466, 12, 'confetti');
      GB.Particles.burst(this, 840, 380, 9, 'ember');
      GB.Particles.popup(this, 130, 260, 'CORN-FUSED!', GB.P.mint, 24);
      GB.Particles.popup(this, 990, 263, 'DECOY DISTRACTION!  ×' + this.combo, GB.P.gold, 23);
      GB.Particles.popup(this, 997, 314, 'GOBBLE COMBO  ×' + this.combo, GB.P.mint, 22);
    }
  }
  /** Advance the fixed-step accumulator and draw one animation frame. */
  frame(now) {
    const dt = Math.min(.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.update(dt);
    this.draw();
    requestAnimationFrame(this.frame);
  }
};
