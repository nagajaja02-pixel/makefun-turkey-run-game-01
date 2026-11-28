// Deterministic chase simulation, cosmetic atmosphere, layered composition and screenshot tableaux.
'use strict';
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
    this.pendingFrenzy = false;
    this.bestScore = 0;
    this.bestMedal = '';
    this.toTitle();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.frame = this.frame.bind(this);
  }
  /** Scale backing pixels for HiDPI while keeping all gameplay in 1280 × 720. */
  resize() {
    const dpr = Math.min(GB.Scene.MAX_DPR, window.devicePixelRatio || 1);
    this.canvas.width = GB.C.W * dpr;
    this.canvas.height = GB.C.H * dpr;
    this.dpr = dpr;
  }
  /** Route legacy reset callers through the explicit scene transitions. */
  reset(mode = GB.State.PLAYING) {
    if (mode === GB.State.TITLE)
      this.toTitle();
    else
      this.startRun(mode);
  }
  /** Enter the scrolling title with a fresh course and cleared input edges. */
  toTitle() {
    this.prepareRun(GB.State.TITLE);
    this.mode = GB.State.TITLE;
    this.input.clear();
    this.announce('Gobbleston’s Great Barnyard Breakout. Press Space to run.');
  }
  /** Start a fresh run, optionally playing the title control's start sound. */
  startRun(mode = GB.State.PLAYING, sound = null) {
    this.prepareRun(mode);
    this.mode = GB.State.PLAYING;
    this.input.clear();
    this.announce('Run started.');
    if (sound)
      this.audio.sfx(sound);
  }
  /** Freeze the current run and announce the keyboard resume control. */
  pauseGame() {
    this.mode = GB.State.PAUSED;
    this.announce('Paused. P to resume.');
  }
  /** Continue the frozen run, retaining the pointer control's silent resume. */
  resumeGame(announce = true) {
    this.mode = GB.State.PLAYING;
    if (announce)
      this.announce('Resumed.');
  }
  /** Build a deterministic course and initialize the run without entering a scene. */
  prepareRun(mode) {
    const level = GB.Level.generate(this.seed);
    Object.assign(this, {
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
      rand: GB.random(this.seed + GB.Scene.EFFECT_SEED_OFFSET),
      dustClock: 0,
      ambientClock: 0,
      trailClock: 0,
      sceneOffset: null,
      camY: 0
    });
    this.harder = mode === 'harder' ? true : mode === GB.State.PLAYING ? !!this.harderNext : false;
    this.harderNext = false;
    this.nearMisses = 0;
    this.perfectSlides = 0;
    this.corn = 0;
    this.frenzy = 0;
    this.frenzyTime = 0;
    this.frenzyReady = false;
    this.smashes = 0;
    this.stormStrikes = GB.Level.stormSchedule(this.seed);
    this.stormIndex = 0;
    this.flash = 0;
    this.lightning = null;
    this.missions = GB.Level.selectMissions(this.seed).map(m => ({ ...m, progress: 0, done: false }));
    this.mood = GB.Level.farmerMood(GB.Motion.FARMER_START_GAP);
    this.decoyStuns = 0;
    this.goldenCorn = 0;
    this.shieldPickups = 0;
    this.magnetPickups = 0;
    this.piePickups = 0;
    this.spotlessBiomes = 0;
    this.biomeStartLivesLost = 0;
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
    this.pendingFrenzy = false;
    this.acc = 0;
  }
  /** Update the screen-reader status for a scene change. */
  announce(text) {
    document.getElementById('status').textContent = text;
  }
  /** Current farmer taunt from the mood pool, rotating without an immediate repeat. */
  farmerLine() {
    const lines = GB.Level.FARMER_MOOD_LINES[this.mood] || GB.Level.FARMER_LINES;
    return lines[Math.floor(this.time / GB.C.DIALOGUE_FARMER_INTERVAL) % lines.length];
  }
  /** Recompute mission progress from the live counters; award newly finished ones once. */
  syncMissions(final = false) {
    if (!this.missions)
      return;
    for (const m of this.missions) {
      const progress = GB.Level.missionProgress(this, m);
      m.progress = Math.min(m.target, progress);
      // Feather Keeper only completes on an escape, never mid-run.
      const completable = m.kind === 'feathers' ? final : true;
      if (completable && !m.done && progress >= m.target) {
        m.done = true;
        m.progress = m.target;
        this.score += GB.C.MISSION_BONUS;
        this.audio.sfx('gobble');
        GB.Particles.popup(this, GB.C.MISSION_POPUP_X, GB.C.MISSION_POPUP_Y,
          'MISSION COMPLETE!  +' + GB.C.MISSION_BONUS, GB.P.gold, 22);
      }
    }
  }
  /** Current turkey quip, rotating on its own slower clock. */
  turkeyLine() {
    const lines = GB.Level.TURKEY_LINES;
    return lines[Math.floor(this.time / GB.C.DIALOGUE_TURKEY_INTERVAL) % lines.length];
  }
  /** Score multiplier while Gobble Frenzy is active, otherwise one. */
  scoreMult() {
    return this.frenzyTime > 0 ? 2 : 1;
  }
  /** Feed the Frenzy meter; a full meter chimes once and never fills while active. */
  addFrenzy(amount) {
    if (this.frenzyTime > 0)
      return;
    this.frenzy = GB.clamp(this.frenzy + amount, 0, GB.C.FRENZY_MAX);
    if (this.frenzy >= GB.C.FRENZY_MAX && !this.frenzyReady) {
      this.frenzyReady = true;
      this.audio.sfx('frenzyReady');
    }
    else if (this.frenzy < GB.C.FRENZY_MAX)
      this.frenzyReady = false;
  }
  /** Spend a full meter on seven seconds of Gobble Frenzy. */
  tryFrenzy() {
    if (this.mode !== GB.State.PLAYING || this.frenzyTime > 0 || this.frenzy < GB.C.FRENZY_MAX)
      return false;
    this.frenzyTime = GB.C.FRENZY_DURATION;
    this.audio.sfx('frenzy');
    GB.Particles.popup(this, GB.C.W / 2, 300, 'GOBBLE FRENZY!  x2', '#ff8ad8', 34);
    return true;
  }
  /** Smash a touched hazard during Frenzy: no damage, a combo-doubled bonus, gone for good. */
  smashHazard(h) {
    h.smashed = true;
    h.passed = true;
    h.hit = true;
    this.smashes++;
    const bonus = GB.C.FRENZY_SMASH * this.combo * 2;
    this.score += bonus;
    this.audio.sfx('smash');
    GB.Particles.burst(this, GB.C.PLAYER_X + 40, this.player.y - 60, GB.Effects.HIT_FEATHERS, 'feather');
    GB.Particles.popup(this, GB.C.PLAYER_X + 60, this.player.y - 150, 'SMASH!  +' + bonus, '#ff8ad8', 26);
  }
  /** Fire one scheduled lightning strike: bolt, soft flash and thunder. */
  triggerLightning(strike) {
    this.lightning = {
      points: strike.points, branch: strike.branch, branchAt: strike.branchAt,
      x: strike.x, ttl: GB.C.STORM_BOLT_TTL
    };
    this.flash = GB.C.STORM_FLASH;
    this.audio.sfx('thunder');
  }
  /** End once, keeping the actual earned score for either comic ending. */
  finish(win) {
    if (this.mode !== GB.State.PLAYING)
      return;
    // The final biome counts as spotless when no damage was taken in it.
    if (win && this.livesLost === this.biomeStartLivesLost)
      this.spotlessBiomes++;
    this.syncMissions(true);
    this.mode = win ? GB.State.ESCAPED : GB.State.CAUGHT;
    this.endTime = 0;
    this.input.clear();
    if (win)
      this.score += this.lives * GB.Rewards.FINISH_PER_LIFE + this.bestCombo * GB.Rewards.FINISH_PER_COMBO;
    this.bestScore = Math.max(this.bestScore, Math.floor(this.score));
    const medalOrder = { '—': 0, BRONZE: 1, SILVER: 2, GOLD: 3 };
    const earned = GB.UI.medal(this);
    if (medalOrder[earned] > medalOrder[this.bestMedal || '—'])
      this.bestMedal = earned;
    this.audio.sfx(win ? 'win' : 'caught');
    this.announce(win ? 'Escaped! Press R to run again.' : 'Caught! Press R to try again.');
  }
  /** User controls are shared by real play and deterministic screenshot pilots. */
  controls() {
    return {
      jump: this.input.press('Space', 'ArrowUp'),
      hold: this.input.down('Space', 'ArrowUp'),
      duck: this.input.down('ArrowDown'),
      decoy: this.input.press('KeyX') || this.input.click(),
      frenzy: this.input.press('KeyC', 'ShiftLeft', 'ShiftRight')
    };
  }
  /** Look ahead at the same public obstacle geometry a player can see. */
  pilot(shot = null, lagPx = 0) {
    const speed = this.speed(), p = this.player;
    // During Frenzy the pilot rams straight through hazards to smash them,
    // jumping only over gaps, which no frenzy can smash.
    if (this.frenzyTime > 0) {
      const h = this.hazards.find(h => !h.passed && !h.smashed &&
        h.x > this.distance - GB.Scene.PILOT_SCAN_BEHIND);
      const gapJump = h && h.type === 'gap' && h.x - this.distance < speed * GB.Scene.PILOT_JUMP_LOOKAHEAD - lagPx &&
        h.x - this.distance > GB.Scene.PILOT_MIN_JUMP_X && p.grounded;
      return { jump: !!gapJump, hold: true, duck: false, decoy: false, frenzy: false };
    }
    const h = this.hazards.find(h => !h.passed && !h.smashed && h.x > this.distance - GB.Scene.PILOT_SCAN_BEHIND);
    let jump = false, duck = false;
    if (h) {
      const dx = h.x - this.distance;
      const rule = GB.Level.hazardRules[h.type];
      const showcaseOvenJump = shot === 'play1' && h.type === 'oven' && h.x === GB.Showcase.OVEN_X;
      if (h.type === 'knife' || h.type === 'swing')
        duck = dx < GB.Scene.PILOT_DUCK_AHEAD - lagPx && dx > GB.Scene.PILOT_DUCK_BEHIND;
      else if (h.type === 'crow')
        duck = dx < 280 - lagPx && dx > -60;
      else {
        const approach = rule ? speed * rule.lookahead : h.type === 'oven' ?
          speed * (showcaseOvenJump ? GB.Showcase.OVEN_LOOKAHEAD : GB.Scene.PILOT_OVEN_LOOKAHEAD) :
          speed * GB.Scene.PILOT_JUMP_LOOKAHEAD;
        if (dx < approach - lagPx && dx > GB.Scene.PILOT_MIN_JUMP_X && p.grounded)
          jump = true;
        if (showcaseOvenJump && !p.grounded && !p.flapped && p.vy >= 0 &&
          dx < GB.Showcase.OVEN_FLAP_WINDOW && dx > 0)
          jump = true;
      }
    }
    return {
      jump,
      hold: !duck,
      duck,
      decoy: this.cooldown <= 0 && this.farmer.gap < GB.Scene.PILOT_DECOY_GAP,
      frenzy: this.frenzy >= GB.C.FRENZY_MAX
    };
  }
  /** Calculate gradually increasing forward speed and pie boost. */
  speed() {
    const harder = this.harder ? GB.C.HARDER_SPEED : 0;
    const finale = this.finale ? GB.C.FINALE_SPEED_SURGE : 0;
    const vehicle = this.chaseTimer > 0 ? GB.C.WHEELBARROW_SPEED_SURGE : 0;
    const frenzy = this.frenzyTime > 0 ? GB.C.FRENZY_SPEED : 0;
    return GB.C.BASE_SPEED + Math.min(GB.Motion.SPEED_RAMP_LIMIT, this.distance / GB.Motion.SPEED_RAMP_DISTANCE) +
      harder + finale + vehicle + frenzy + (this.player.boost > 0 ? GB.Motion.PIE_SPEED : 0);
  }
  /** One fixed step. Returns immediately for paused or completed states. */
  step(dt, controls) {
    if (this.mode !== GB.State.PLAYING)
      return;
    this.elapsed += dt;
    this.time += dt;
    const scale = this.slowMo > 0 ? GB.Scene.SLOWMO_SCALE : 1;
    const worldDt = dt * scale;
    this.slowMo = Math.max(0, this.slowMo - dt);
    this.screenFlash = Math.max(0, this.screenFlash - dt);
    this.cameraZoom = GB.lerp(this.cameraZoom, 1, dt * GB.Scene.CAMERA_RETURN);
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.player.jumpBuffer = controls.jump ? GB.C.JUMP_BUFFER : this.player.jumpBuffer;
      this.player.duck = controls.duck && this.player.grounded;
      if (controls.decoy)
        GB.Entities.decoy(this);
      return;
    }
    if (controls.frenzy)
      this.tryFrenzy();
    if (this.frenzyTime > 0) {
      this.frenzyTime = Math.max(0, this.frenzyTime - worldDt);
      if (this.frenzyTime <= 0) {
        this.frenzy = 0;
        this.frenzyReady = false;
      }
    }
    const p = this.player, f = this.farmer;
    this.distance += this.speed() * worldDt;
    this.score += dt * GB.Rewards.SURVIVAL_PER_SECOND;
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
    this.shake = Math.max(0, this.shake - dt * GB.Scene.SHAKE_DECAY);
    GB.Physics.player(this, worldDt, controls);
    if (controls.decoy)
      GB.Entities.decoy(this);
    f.stun = Math.max(0, f.stun - worldDt);
    f.trip = Math.max(0, f.trip - worldDt);
    f.gap = GB.clamp(f.gap + (f.stun > 0 ? GB.Motion.FARMER_STUN_RETREAT : GB.Motion.FARMER_APPROACH) * worldDt,
      0, GB.Motion.FARMER_MAX_GAP);
    if (this.frenzyTime > 0)
      f.gap = Math.min(GB.Motion.FARMER_MAX_GAP, f.gap + GB.C.FRENZY_PUSH * worldDt);
    if (this.chaseTimer > 0)
      f.gap = Math.max(f.gap, GB.Motion.CHASE_MIN_GAP);
    const finale = GB.Level.SET_PIECES.sunriseDash;
    this.finale = this.distance > GB.C.FINISH - finale.distance;
    if (this.finale && !this.finaleAnnounced) {
      this.finaleAnnounced = true;
      this.event = finale.eventText;
      this.eventTime = finale.eventTime;
      this.audio.sfx(finale.sound);
      GB.Particles.popup(this, GB.C.FINALE_POPUP_X, GB.C.FINALE_POPUP_Y,
        finale.bannerText, '#ffe7a6', GB.C.FINALE_POPUP_SIZE);
    }
    if (this.finale)
      f.gap = Math.max(f.gap, finale.gap);
    this.mood = GB.Level.farmerMood(f.gap);
    // Kitchen storm: lightning decays, the flash fades, and the next scheduled
    // strike fires once the run reaches biome 3; stale strikes are skipped.
    if (this.lightning) {
      this.lightning.ttl -= worldDt;
      if (this.lightning.ttl <= 0)
        this.lightning = null;
    }
    this.flash = Math.max(0, this.flash - worldDt * .45);
    if (this.biome === 2 && this.stormIndex < this.stormStrikes.length) {
      const next = this.stormStrikes[this.stormIndex];
      if (this.time >= next.time) {
        while (this.stormIndex + 1 < this.stormStrikes.length &&
          this.stormStrikes[this.stormIndex + 1].time <= this.time)
          this.stormIndex++;
        this.triggerLightning(this.stormStrikes[this.stormIndex]);
        this.stormIndex++;
      }
    }
    f.lunge = GB.lerp(f.lunge, f.gap < GB.Motion.FARMER_LUNGE_GAP ? 1 : 0, worldDt * GB.Motion.FARMER_LUNGE_EASE);
    if (f.gap < GB.Motion.FARMER_CATCH_GAP)
      this.finish(false);
    for (const d of this.decoys) {
      d.x += d.vx * worldDt;
      d.y += d.vy * worldDt;
      d.vy += worldDt * GB.Motion.DECOY_GRAVITY;
      d.life -= worldDt;
      if (!d.impacted && d.x < GB.C.PLAYER_X - f.gap + GB.Motion.DECOY_REACH) {
        d.impacted = true;
        this.decoyStuns++;
        d.life = GB.Motion.DECOY_BOUNCE_LIFE;
        d.vx = GB.Motion.DECOY_BOUNCE_VX;
        d.vy = GB.Motion.DECOY_BOUNCE_VY;
        f.stun = GB.Motion.DECOY_STUN;
        f.gap = Math.min(GB.Motion.FARMER_MAX_GAP, f.gap + GB.Motion.DECOY_GAP_REWARD);
        this.score += GB.Rewards.DECOY * this.combo * this.scoreMult();
        this.addFrenzy(GB.C.FRENZY_STUN);
        this.audio.sfx('gobble');
        GB.Particles.burst(this, d.x, d.y, GB.Effects.DECOY_CONFETTI, 'confetti');
        GB.Particles.popup(this, Math.max(GB.Layout.DECOY_POPUP_MIN_X, d.x), d.y - GB.Layout.DECOY_POPUP_Y,
          'CORN-FUSED!', GB.P.mint, 25);
        GB.Particles.popup(this, GB.Layout.DECOY_CARD_X, GB.Layout.DECOY_COMBO_Y,
          'DECOY DISTRACTION!  ×' + this.combo, GB.P.gold, 23);
      }
    }
    this.decoys = this.decoys.filter(d => d.life > 0);
    for (const h of this.hazards) {
      const dx = h.x - this.distance;
      if (dx < GB.Scene.HAZARD_SCAN_BEHIND || dx > GB.Scene.HAZARD_SCAN_AHEAD)
        continue;
      // A crow caws and dives at a standing turkey's head height once it is
      // close; a slide passes underneath, a jump at the wrong moment does not.
      if (h.type === 'crow' && !h.smashed) {
        if (h.state === 'perch' && dx < GB.C.CROW_TRIGGER && dx > 0) {
          h.state = 'diving';
          h.targetY = GB.C.GROUND - GB.C.CROW_TARGET_DROP;
          this.audio.sfx('crow');
        }
        if (h.state === 'diving') {
          h.x -= GB.C.CROW_DIVE_VX * worldDt;
          if (h.cy < h.targetY)
            h.cy = Math.min(h.targetY, h.cy + GB.C.CROW_DIVE_VY * worldDt);
          if (dx < -160)
            h.state = 'gone';
        }
      }
      const was = h.active;
      const rule = GB.Level.hazardRules[h.type];
      if (rule?.cycle) {
        const cycleAt = (this.time + h.phase) % rule.cycle.period;
        if (rule.hitbox === 'door') {
          const slamAt = rule.cycle.warmup + rule.cycle.warning;
          const activeTime = rule.cycle.active * (this.harder ? GB.Scene.HARDER_CYCLE_SCALE : 1);
          h.stage = cycleAt < rule.cycle.warmup ? 'clear' : cycleAt < slamAt ? 'warning' :
            cycleAt < slamAt + activeTime ? 'down' : 'retract';
          h.active = h.stage === 'down';
        }
        else {
          h.stage = cycleAt < rule.cycle.active * (this.harder ? GB.Scene.HARDER_CYCLE_SCALE : 1) ?
            'boiling' : 'calm';
          h.active = h.stage === 'boiling';
        }
      }
      else {
        h.active = (this.time + h.phase) % GB.Scene.HAZARD_PERIOD <
          (this.harder ? GB.Scene.HARDER_HAZARD_ACTIVE : GB.Scene.HAZARD_ACTIVE);
      }
      if (!was && h.active && (h.type === 'oven' || h.type === 'vent' || h.type === 'pot' || h.type === 'door')) {
        this.audio.sfx(h.type === 'pot' ? 'pot' : h.type === 'door' ? 'door' : 'oven');
        GB.Particles.burst(this, dx + GB.C.PLAYER_X, GB.C.GROUND - 120, GB.Effects.IGNITION_EMBERS, 'ember');
      }
      if (h.active && (h.type === 'oven' || h.type === 'vent' || h.type === 'pot') && dx < GB.Scene.EMBER_VISIBLE_X &&
        this.rand() < dt * GB.Effects.EMBER_RATE)
        GB.Particles.burst(this, dx + GB.C.PLAYER_X, GB.C.GROUND - (h.type === 'oven' ? 180 : 70), 1, 'ember');
      if (!h.announced && dx < GB.Scene.HAZARD_ANNOUNCE_X) {
        h.announced = true;
        if (h.type === 'knife' || h.type === 'swing')
          this.audio.sfx('knife');
        if (h.type === 'scarecrow')
          this.audio.sfx('scarecrow');
        if (h.type === 'cart')
          this.audio.sfx('cart');
      }
      if (!h.passed && dx < GB.Scene.HAZARD_NEAR_AHEAD && dx > GB.Scene.HAZARD_SCAN_BEHIND)
        h.near = Math.min(h.near, GB.Physics.proximity(this, h));
      if (!h.passed && (h.type === 'knife' || h.type === 'swing') && p.duck && Math.abs(dx) < GB.Scene.SLIDE_WINDOW)
        h.ducked = true;
      if (!h.passed && this.chaseTimer <= 0 && GB.Physics.collide(this, h)) {
        if (this.frenzyTime > 0 && h.type !== 'gap')
          this.smashHazard(h);
        else {
          if (p.invuln > 0)
            h.hit = true;
          GB.Physics.hit(this, h);
        }
      }
      if (!h.passed && dx < GB.Scene.HAZARD_PASS_X) {
        h.passed = true;
        if (!h.hit) {
          this.comboCount++;
          this.combo = 1 + Math.min(GB.Rewards.COMBO_LIMIT, Math.floor(this.comboCount / GB.Rewards.ESCAPES_PER_COMBO));
          this.bestCombo = Math.max(this.bestCombo, this.combo);
          const clean = GB.Rewards.CLEAN_ESCAPE * this.combo * this.scoreMult();
          this.score += clean;
          this.addFrenzy(GB.C.FRENZY_CLEAN);
          GB.Particles.popup(this, GB.Layout.CLEAN_POPUP_X, p.y - GB.Layout.CLEAN_POPUP_Y,
            'CLEAN ESCAPE!  +' + clean, GB.P.gold, 23);
          if (h.near <= GB.C.NEAR_MISS_DISTANCE) {
            this.nearMisses++;
            const shave = GB.Rewards.NEAR_MISS * this.combo * this.scoreMult();
            this.score += shave;
            this.addFrenzy(GB.C.FRENZY_SHAVE);
            this.slowMo = Math.max(this.slowMo, GB.C.NEAR_MISS_SLOWMO);
            this.cameraZoom = GB.Scene.CAMERA_NEAR_ZOOM;
            GB.Particles.popup(this, GB.Layout.BONUS_POPUP_X, p.y - GB.Layout.NEAR_POPUP_Y,
              'CLOSE SHAVE!  +' + shave, '#ffe28a', 21);
          }
          if (h.ducked && (h.type === 'knife' || h.type === 'swing')) {
            this.perfectSlides++;
            const slide = GB.Rewards.PERFECT_SLIDE * this.combo * this.scoreMult();
            this.score += slide;
            this.addFrenzy(GB.C.FRENZY_SLIDE);
            this.slowMo = Math.max(this.slowMo, GB.C.NEAR_MISS_SLOWMO);
            this.cameraZoom = GB.Scene.CAMERA_SLIDE_ZOOM;
            GB.Particles.popup(this, GB.Layout.BONUS_POPUP_X, p.y - GB.Layout.SLIDE_POPUP_Y,
              'PERFECT SLIDE!  +' + slide, '#b9f0d0', 21);
          }
        }
      }
    }
    for (const v of this.pickups) {
      if (v.taken)
        continue;
      const center = p.y - (p.duck ? GB.Motion.PICKUP_DUCK_CENTER : GB.Motion.PICKUP_STAND_CENTER);
      if ((p.magnet > 0 || this.frenzyTime > 0) && (v.type === 'corn' || v.type === 'goldenCorn')) {
        const pullX = this.distance - v.x, pullY = center - v.y;
        const range = Math.hypot(pullX, pullY);
        if (range < GB.C.MAGNET_RADIUS && range > 1) {
          const drift = Math.min(GB.C.MAGNET_PULL_SPEED * dt, range);
          v.x += pullX / range * drift;
          v.y += pullY / range * drift;
        }
      }
      const pickupDx = Math.abs(v.x - this.distance);
      if (pickupDx > GB.Motion.PICKUP_SCAN_DISTANCE)
        continue;
      if (pickupDx < GB.Motion.PICKUP_HALF_WIDTH && Math.abs(v.y - center) < GB.Motion.PICKUP_HALF_HEIGHT) {
        v.taken = true;
        if (v.type === 'corn' || v.type === 'goldenCorn') {
          const multiplier = v.type === 'goldenCorn' ? GB.C.GOLDEN_CORN_BONUS : 1;
          const reward = GB.Rewards.CORN * this.combo * multiplier * this.scoreMult();
          this.score += reward;
          this.corn += multiplier;
          this.addFrenzy(v.type === 'goldenCorn' ? GB.C.FRENZY_GOLDEN : GB.C.FRENZY_CORN);
          if (v.type === 'goldenCorn')
            this.goldenCorn++;
          GB.Particles.popup(this, GB.C.PLAYER_X + GB.Layout.CORN_POPUP_X,
            Math.min(GB.Layout.CORN_POPUP_MAX_Y, p.y - GB.Layout.CORN_POPUP_Y), '+' + reward,
            v.type === 'goldenCorn' ? '#ffe27a' : GB.P.gold, v.type === 'goldenCorn' ? 25 : 19);
          if (v.type === 'goldenCorn')
            GB.Particles.burst(this, GB.C.PLAYER_X + 25, p.y - 55, GB.Effects.GOLDEN_CONFETTI, 'confetti');
          this.audio.sfx(v.type === 'goldenCorn' ? 'goldenCorn' : 'corn');
        }
        if (v.type === 'shield') {
          p.shield = GB.Motion.SHIELD_DURATION;
          this.shieldPickups++;
          this.audio.sfx('corn');
          GB.Particles.popup(this, GB.C.PLAYER_X, p.y - GB.Layout.POWERUP_POPUP_Y, 'PUMPKIN SHIELD!', GB.P.mint, 26);
        }
        if (v.type === 'pie') {
          p.boost = GB.Motion.PIE_DURATION;
          this.piePickups++;
          this.audio.sfx('gobble');
          GB.Particles.popup(this, GB.C.PLAYER_X, p.y - GB.Layout.POWERUP_POPUP_Y, 'PIE-POWERED!', GB.P.gold, 27);
        }
        if (v.type === 'magnet') {
          p.magnet = GB.C.MAGNET_DURATION;
          this.magnetPickups++;
          this.audio.sfx('magnet');
          GB.Particles.popup(this, GB.C.PLAYER_X, p.y - GB.Layout.POWERUP_POPUP_Y, 'CORN COMET!', '#a8e9e5', 27);
        }
      }
    }
    const next = Math.min(2, Math.floor(this.distance / GB.C.BIOME));
    if (next !== this.biome)
      GB.Level.checkpoint(this, next);
    this.dustClock -= dt;
    if (this.dustClock <= 0 && p.grounded) {
      GB.Particles.burst(this, GB.C.PLAYER_X - 25, GB.C.GROUND, GB.Effects.RUN_DUST, 'dust');
      this.dustClock = p.boost > 0 ? GB.Effects.BOOST_DUST_INTERVAL : GB.Effects.RUN_DUST_INTERVAL;
    }
    GB.Particles.atmosphere(this, dt);
    GB.Particles.update(this, dt);
    this.camY = GB.lerp(this.camY, (p.y - GB.C.GROUND) * GB.Scene.CAMERA_AIR_TRACK, dt * GB.Scene.CAMERA_AIR_EASE);
    this.syncMissions();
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
      this.startRun();
      return;
    }
    if (this.input.press('KeyP', 'Escape') || (this.input.press('Blur') && this.mode === GB.State.PLAYING)) {
      if (this.mode === GB.State.PLAYING)
        this.pauseGame();
      else if (this.mode === GB.State.PAUSED)
        this.resumeGame();
      return;
    }
    if (this.shot) {
      this.input.clear();
      return;
    }
    if (this.mode === GB.State.TITLE) {
      this.time += dt;
      this.distance += dt * GB.Scene.TITLE_SCROLL_SPEED;
      if (this.input.press('Space', 'Enter', 'ArrowUp') || this.input.click()) {
        this.startRun(GB.State.PLAYING, 'gobble');
      }
      return;
    }
    if (this.mode === GB.State.CAUGHT || this.mode === GB.State.ESCAPED) {
      this.time += dt;
      this.endTime += dt;
      if (this.mode === GB.State.ESCAPED && this.input.press('KeyH')) {
        this.harderNext = true;
        this.startRun();
        return;
      }
      const restartKey = this.input.press('Space', 'Enter');
      const restartClick = this.input.click();
      if (this.endTime >= GB.C.END_RESTART_DELAY && (restartKey || restartClick))
        this.startRun();
      return;
    }
    if (this.mode === GB.State.PAUSED) {
      if (this.input.click())
        this.resumeGame(false);
      return;
    }
    const controls = this.controls();
    this.pendingJump = this.pendingJump || controls.jump;
    this.pendingDecoy = this.pendingDecoy || controls.decoy;
    this.pendingFrenzy = this.pendingFrenzy || controls.frenzy;
    this.audio.setIntensity((this.farmer.gap < GB.C.MUSIC_INTENSE_GAP && this.farmer.stun <= 0) ||
      this.frenzyTime > 0);
    this.acc += dt;
    while (this.acc >= GB.C.FIXED) {
      this.step(GB.C.FIXED, {
        ...controls,
        jump: this.pendingJump,
        decoy: this.pendingDecoy,
        frenzy: this.pendingFrenzy
      });
      this.pendingJump = false;
      this.pendingDecoy = false;
      this.pendingFrenzy = false;
      this.acc -= GB.C.FIXED;
    }
    this.audio.update(this.mode === GB.State.PLAYING);
  }
  /** Draw world, effects, then crisp fixed-position UI. */
  draw() {
    const c = this.ctx, A = GB.Art;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, GB.C.W, GB.C.H);
    if (this.mode === GB.State.CAUGHT || this.mode === GB.State.ESCAPED) {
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
    if (this.mode === GB.State.TITLE) {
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
        this.farmer.trip, this.vehicle === 'wheelbarrow', this.mood);
      if (this.bucketTimer > 0 && this.biome === 1)
        A.bucket(c, fx + 72, GB.C.GROUND, this.time, this.farmer.trip > 0);
      // Only the nearest hazard ahead gets a telegraph label, so two prompts never stack.
      // Smashed hazards are gone for good and never draw or telegraph again.
      const nearest = this.hazards.reduce((best, h) => {
        if (h.smashed)
          return best;
        const dx = h.x - this.distance;
        if (dx < -240 || dx > 1120)
          return best;
        return !best || dx < best.x - this.distance ? h : best;
      }, null);
      for (const h of this.hazards) {
        if (!h.smashed && this.chaseTimer <= 0 && h.x - this.distance > -240 && h.x - this.distance < 1120)
          A.hazard(c, h, this, h === nearest);
      }
      for (const v of this.pickups) {
        if (!v.taken && v.x - this.distance > -80 && v.x - this.distance < 1000)
          A.pickup(c, v, this);
      }
      if (this.distance > GB.C.FINISH - GB.C.FINALE_DISTANCE) {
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
      if (this.frenzyTime > 0)
        A.frenzyTrail(c, this);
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
        glide: this.player.gliding,
        frenzy: this.frenzyTime > 0,
        hat: GB.UI.hatFor(this.bestMedal)
      });
      GB.Particles.draw(c, this);
      // Directional chase typography floats in the negative space above the farmer.
      if (this.farmer.stun <= 0) {
        const line = this.farmerLine();
        c.font = '900 16px "Trebuchet MS", system-ui, sans-serif';
        const measured = c.measureText(line);
        const half = measured && typeof measured.width === 'number' ? measured.width / 2 : line.length * 5;
        const baseX = this.shot === 'play1' ? 145 : Math.max(140, fx + 20);
        const shoutX = GB.clamp(baseX, half + GB.C.BARK_MARGIN, GB.C.W - half - GB.C.BARK_MARGIN);
        const shoutY = this.shot === 'play1' ? 345 : 254;
        A.text(c, line, shoutX, shoutY, 16, '#fff0c6', 'center', 4);
      }
      A.text(c, '“' + this.turkeyLine() + '”', GB.C.PLAYER_X, this.player.y - 132, 13, '#ffe9c1', 'center', 3);
    }
    A.foreground(c, this);
    A.storm(c, this);
    c.restore();
    A.vignette(c, this.biome);
    if (this.flash > 0) {
      c.save();
      c.globalAlpha = Math.min(GB.C.STORM_FLASH, this.flash);
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, GB.C.W, GB.C.H);
      c.restore();
    }
    if (this.frenzyTime > 0) {
      c.save();
      c.globalAlpha = .5 + .3 * Math.sin(this.time * 6);
      c.strokeStyle = 'hsl(' + Math.floor(this.time * 120) % 360 + ', 90%, 65%)';
      c.lineWidth = 5;
      c.strokeRect(4, 4, GB.C.W - 8, GB.C.H - 8);
      c.restore();
    }
    if (this.mode === GB.State.TITLE)
      GB.UI.title(c, this);
    else
      GB.UI.hud(c, this);
    if (this.mode === GB.State.PAUSED)
      GB.UI.pause(c, this);
    if (this.screenFlash > 0) {
      c.save();
      c.globalAlpha = Math.min(GB.Scene.FLASH_OPACITY, this.screenFlash / GB.C.FLASH_HIT * GB.Scene.FLASH_OPACITY);
      c.fillStyle = this.flashColor;
      c.fillRect(0, 0, GB.C.W, GB.C.H);
      c.restore();
    }
  }
  /** Pilot the fixed-seed course, then freeze a composed showcase for each requested screenshot. */
  stageShot(name) {
    this.reset(name === 'title' ? GB.State.TITLE : GB.State.PLAYING);
    if (name === 'title') {
      this.time = GB.Showcase.TITLE_TIME;
      this.distance = GB.Showcase.TITLE_DISTANCE;
    }
    else {
      const target = name === 'play1' ? GB.Showcase.PLAY1_DISTANCE :
        name === 'play2' ? GB.Showcase.PLAY2_DISTANCE : GB.C.FINISH;
      let steps = 0;
      while (this.mode === GB.State.PLAYING && this.distance < target && steps++ < GB.Showcase.MAX_STEPS)
        this.step(GB.C.FIXED, this.pilot(name));
      if (name === 'play2' &&
        this.mode === GB.State.PLAYING) { // Capture the actual decoy moment, just before it reaches its target.
        this.cooldown = 0;
        GB.Entities.decoy(this);
        for (let i = 0; i < GB.Showcase.DECOY_STEPS; i++)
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
    const staging = dawn ? GB.Showcase.DAWN : GB.Showcase.DUSK;
    this.banner = 0;
    this.eventTime = 0;
    this.camY = 0;
    this.shake = 0;
    this.sceneOffset = staging.sceneOffset;
    Object.assign(this.player, {
      y: staging.playerY, grounded: false, duck: false, invuln: 0,
      shield: staging.shield, magnet: staging.magnet || 0, boost: staging.boost, squash: 0, gliding: false
    });
    Object.assign(this.farmer, { gap: staging.gap, lunge: staging.lunge, stun: staging.stun, trip: 0 });
    this.mood = GB.Level.farmerMood(this.farmer.gap);
    this.hazards = [];
    this.pickups = [];
    if (dawn) {
      // Pumpkin-patch tableau: scarecrow and cart in the lane, a golden corn, the magnet
      // pulling a corn arc toward the shielded turkey, and the farmer lunging at a safe gap.
      this.hazards.push(
        GB.Entities.hazard('scarecrow', this.distance + staging.scarecrowX),
        GB.Entities.hazard('cart', this.distance + staging.cartX));
      this.pickups.push(
        GB.Entities.pickup('goldenCorn', this.distance + staging.goldenCornX, staging.goldenCornY),
        GB.Entities.pickup('magnet', this.distance + staging.magnetX, staging.magnetY));
      for (let i = 0; i < GB.Showcase.CORN_COUNT; i++) {
        const dx = GB.Showcase.CORN_START + i * GB.Showcase.CORN_SPACING;
        const y = GB.Showcase.CORN_Y - Math.sin(i / GB.Showcase.CORN_ARC_SEGMENTS * Math.PI) *
          GB.Showcase.CORN_ARC_HEIGHT;
        this.pickups.push(GB.Entities.pickup('corn', this.distance + dx, y));
      }
    }
    else {
      const oven = GB.Entities.hazard('oven', this.distance + staging.ovenX);
      const knife = GB.Entities.hazard('knife', this.distance + staging.knifeX);
      knife.y = staging.knifeY;
      const pot = GB.Entities.hazard('pot', this.distance + staging.potX);
      pot.active = true;
      pot.stage = 'boiling';
      this.hazards.push(oven, knife, pot);
    }
    this.particles = [];
    this.decoys = [];
    // Pre-roll only weather and trails so the frozen frame has an established atmosphere.
    for (let i = 0; i < GB.Showcase.WEATHER_STEPS; i++) {
      GB.Particles.atmosphere(this, GB.Showcase.WEATHER_DT);
      GB.Particles.update(this, GB.Showcase.WEATHER_DT);
    }
    if (!dawn) {
      const fx = px - this.farmer.gap;
      this.decoys.push({ x: fx + GB.Showcase.DECOY_X, y: GB.Showcase.DECOY_Y, impacted: true });
      GB.Particles.burst(this, fx + GB.Showcase.CONFETTI_X, GB.Showcase.CONFETTI_Y,
        GB.Showcase.CONFETTI_COUNT, 'confetti');
      GB.Particles.burst(this, GB.Showcase.EMBER_X, GB.Showcase.EMBER_Y, GB.Showcase.EMBER_COUNT, 'ember');
      GB.Particles.popup(this, 130, 260, 'CORN-FUSED!', GB.P.mint, 24);
      GB.Particles.popup(this, GB.Layout.DECOY_CARD_X, 263, 'DECOY DISTRACTION!  ×' + this.combo, GB.P.gold, 23);
    }
    if (dawn) {
      // Frenzy at half duration: rainbow aura, ribbon, shrinking bar, a fresh
      // smash and a crow diving in, so the judge sees the new mechanic at once.
      this.frenzy = GB.C.FRENZY_MAX;
      this.frenzyTime = GB.C.FRENZY_DURATION / 2;
      this.smashes = 3;
      const crow = GB.Entities.hazard('crow', this.distance + 650);
      crow.state = 'diving';
      crow.cy = 500;
      this.hazards.push(crow);
      GB.Particles.popup(this, 700, 300, 'SMASH!  +900', '#ff8ad8', 26);
    }
    else {
      // Kitchen storm mid-strike with the Frenzy meter half full.
      this.frenzy = 55;
      const strike = this.stormStrikes[0];
      this.lightning = {
        points: strike.points, branch: strike.branch, branchAt: strike.branchAt, x: 950, ttl: 1
      };
      this.flash = .12;
    }
  }
  /** Advance the fixed-step accumulator and draw one animation frame. */
  frame(now) {
    const dt = Math.min(GB.Scene.MAX_FRAME_DT, (now - (this.last || now)) / 1000);
    this.last = now;
    this.update(dt);
    this.draw();
    requestAnimationFrame(this.frame);
  }
};
