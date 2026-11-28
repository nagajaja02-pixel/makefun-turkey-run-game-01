// Seeded obstacle phrases with generous recovery windows and three narrative biomes.
'use strict';
const BIOMES = Object.freeze({
  0: Object.freeze({
    name: 'THE BARNYARD', subtitle: 'A very bad day to be delicious.',
    mood: 'cool dawn', hazardPool: 'barnyard', setPiece: 'bucketTrip'
  }),
  1: Object.freeze({
    name: 'PUMPKIN PATCH', subtitle: 'Orange you glad you kept running?',
    mood: 'golden harvest', hazardPool: 'pumpkinPatch', setPiece: 'wheelbarrowChase'
  }),
  2: Object.freeze({
    name: 'THE LAST SUPPER', subtitle: 'Out of the frying pan. Past the oven.',
    mood: 'kitchen dusk', hazardPool: 'lastSupper', setPiece: 'sunriseDash'
  })
});
const OBSTACLE_PHRASES = Object.freeze({
  barnyard: Object.freeze(['pumpkin', 'knife', 'gap', 'oven']),
  pumpkinPatch: Object.freeze(['pumpkin', 'gap', 'swing', 'vent', 'knife']),
  lastSupper: Object.freeze(['oven', 'knife', 'vent', 'swing', 'gap', 'pumpkin'])
});
const SET_PIECES = Object.freeze({
  bucketTrip: Object.freeze({
    bannerText: 'A CLEAN GETAWAY!', eventText: 'BUCKET: 1  ·  FARMER: 0', sound: 'bucket',
    farmerStun: GB.C.BUCKET_FARMER_STUN, farmerTrip: GB.C.BUCKET_FARMER_TRIP,
    gap: GB.C.CHECKPOINT_GAP, bucketTimer: GB.C.BUCKET_SETPIECE_TIME, chaseTimer: 0,
    bannerTime: GB.C.CHECKPOINT_BANNER_TIME, eventTime: GB.C.CHECKPOINT_EVENT_TIME,
    shake: GB.C.BUCKET_SHAKE, vehicle: ''
  }),
  wheelbarrowChase: Object.freeze({
    bannerText: 'KITCHEN NIGHTMARE', eventText: 'WHEELBARROW EXPRESS. ALL ABOARD.', sound: 'wheelbarrow',
    farmerStun: GB.C.WHEELBARROW_FARMER_STUN, farmerTrip: 0,
    gap: GB.C.CHECKPOINT_GAP, bucketTimer: 0, chaseTimer: GB.C.WHEELBARROW_CHASE_TIME,
    bannerTime: GB.C.CHECKPOINT_BANNER_TIME, eventTime: GB.C.CHECKPOINT_EVENT_TIME,
    shake: GB.C.WHEELBARROW_SHAKE, vehicle: 'wheelbarrow'
  }),
  sunriseDash: Object.freeze({
    bannerText: 'VICTORY LAP!', eventText: 'SUNRISE DASH. THE GATE IS YOURS.', sound: 'finale',
    farmerStun: null, farmerTrip: null, gap: GB.C.FINALE_GAP,
    bucketTimer: 0, chaseTimer: 0, bannerTime: 0, eventTime: GB.C.FINALE_EVENT_TIME,
    distance: GB.C.FINALE_DISTANCE
  })
});
/** Farmer moods by pursuit gap; each mood shouts from its own pool. */
const FARMER_MOOD_LINES = Object.freeze({
  CALM: Object.freeze([
    'DINNER IS SERVED!',
    'COME BACK, ENTRÉE!',
    'THANKSGIVING IS NOT CANCELLED!',
    'MY OVEN IS ALREADY HOT!',
    'ONE WAY OR ANOTHER, YOU ARE DINNER!'
  ]),
  ANGRY: Object.freeze([
    'THAT DRUMSTICK IS MINE!',
    'NO TURKEY ESCAPES MY KITCHEN!',
    'GET BACK HERE, DINNER!',
    'I CAN SMELL THE GRAVY ALREADY!',
    'YOU CAN RUN, BUT YOU CANNOT HIDE!'
  ]),
  ENRAGED: Object.freeze([
    'RRRRGH! COME HERE!',
    'THAT BIRD IS MINE!',
    'NO MORE MR. NICE FARMER!',
    'I WILL CATCH YOU IF IT KILLS ME!',
    'DINNER! DINNER! DINNER!'
  ])
});
/** Rotating chase banter; the game cycles by clock so no line repeats back-to-back. */
const FARMER_LINES = Object.freeze([
  ...FARMER_MOOD_LINES.CALM, ...FARMER_MOOD_LINES.ANGRY, ...FARMER_MOOD_LINES.ENRAGED
]);
/** Twelve original missions; each run draws three deterministically from the seed. */
const MISSIONS = Object.freeze([
  Object.freeze({ id: 'corn', label: 'CORN HOARDER', target: 25, kind: 'corn' }),
  Object.freeze({ id: 'golden', label: 'GOLD RUSH', target: 1, kind: 'golden' }),
  Object.freeze({ id: 'slides', label: 'SLIDE ARTIST', target: 3, kind: 'slides' }),
  Object.freeze({ id: 'shaves', label: 'CLOSE CALL', target: 5, kind: 'shaves' }),
  Object.freeze({ id: 'stuns', label: 'CORN-FUSED', target: 2, kind: 'stuns' }),
  Object.freeze({ id: 'shield', label: 'PUMPKIN GUARD', target: 1, kind: 'shield' }),
  Object.freeze({ id: 'magnet', label: 'CORN COMET', target: 1, kind: 'magnet' }),
  Object.freeze({ id: 'pie', label: 'PIE POWER', target: 1, kind: 'pie' }),
  Object.freeze({ id: 'combo', label: 'COMBO KING', target: 4, kind: 'combo' }),
  Object.freeze({ id: 'streak', label: 'CLEAN STREAK', target: 12, kind: 'streak' }),
  Object.freeze({ id: 'spotless', label: 'SPOTLESS BIOME', target: 1, kind: 'spotless' }),
  Object.freeze({ id: 'feathers', label: 'FEATHER KEEPER', target: 5, kind: 'feathers' })
]);
const TURKEY_LINES = Object.freeze([
  'NOT TODAY, CHEF!',
  'I HAVE OTHER DINNER PLANS.',
  'CATCH ME IF YOU CAN!',
  'MY FEATHERS, MY RULES!',
  'GOBBLE GOBBLE, GOODBYE!',
  'THE GATE IS CALLING!',
  'TOO SLOW, TWO LEGS!',
  'FREEDOM TASTES BETTER THAN GRAVY!',
  'I AM NOT ON THE MENU!',
  'RUN, GOBBLESTON, RUN!'
]);
GB.Level = {
  BIOMES,
  OBSTACLE_PHRASES,
  SET_PIECES,
  FARMER_LINES,
  FARMER_MOOD_LINES,
  MISSIONS,
  TURKEY_LINES,
  /** Deterministic lightning strikes for the kitchen storm, from their own seed stream. */
  stormSchedule(seed) {
    const rand = GB.random(seed + GB.C.STORM_SEED_OFFSET);
    const strikes = [];
    let t = 100 + rand() * 12;
    while (t < 175) {
      const points = [];
      let x = 0, y = 0;
      const segments = 6 + Math.floor(rand() * 4);
      for (let i = 0; i < segments; i++) {
        x += (rand() - .5) * 90;
        y += 55 + rand() * 30;
        points.push([Math.round(x), Math.round(y)]);
      }
      const branchAt = 2 + Math.floor(rand() * 3);
      const branch = [];
      let bx = points[branchAt][0], by = points[branchAt][1];
      for (let i = 0; i < 3; i++) {
        bx += (rand() - .3) * 70;
        by += 40 + rand() * 25;
        branch.push([Math.round(bx), Math.round(by)]);
      }
      strikes.push({ time: t, x: Math.round(150 + rand() * 980), points, branch, branchAt });
      t += GB.C.STORM_MIN_GAP + rand() * 8;
    }
    return strikes;
  },
  /** Farmer mood from the pursuit gap: far is calm, close is enraged. */
  farmerMood(gap) {
    return gap >= GB.C.MOOD_CALM_GAP ? 'CALM' : gap >= GB.C.MOOD_ANGRY_GAP ? 'ANGRY' : 'ENRAGED';
  },
  /** Pick three distinct missions deterministically from the run seed. */
  selectMissions(seed) {
    const rand = GB.random(seed + GB.C.MISSION_SEED_OFFSET);
    const pool = this.MISSIONS.map((m, i) => i);
    const picked = [];
    while (picked.length < 3 && pool.length)
      picked.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    return picked.map(i => this.MISSIONS[i]);
  },
  /** Current progress toward one mission from the live run counters. */
  missionProgress(s, mission) {
    switch (mission.kind) {
      case 'corn': return s.corn;
      case 'golden': return s.goldenCorn;
      case 'slides': return s.perfectSlides;
      case 'shaves': return s.nearMisses;
      case 'stuns': return s.decoyStuns;
      case 'shield': return s.shieldPickups;
      case 'magnet': return s.magnetPickups;
      case 'pie': return s.piePickups;
      case 'combo': return s.bestCombo;
      case 'streak': return s.comboCount;
      case 'spotless': return s.spotlessBiomes;
      case 'feathers': return s.lives;
      default: return 0;
    }
  },
  hazardRules: Object.freeze({
    scarecrow: {
      biome: 1, reaction: 'jump', telegraph: 'JUMP', hitbox: 'straw', lookahead: .65, weight: 1.25
    },
    cart: {
      biome: 1, reaction: 'jump', telegraph: 'JUMP', hitbox: 'cart', lookahead: .65, weight: 1.25
    },
    pot: {
      biome: 2, reaction: 'timed', telegraph: 'JUMP', hitbox: 'steam', lookahead: .65, weight: 1.1,
      cycle: { period: 5.4, active: 2.3 }
    },
    door: {
      biome: 2, reaction: 'timed', telegraph: 'JUMP', hitbox: 'door', lookahead: .65, weight: 1.1,
      cycle: { period: 6.2, warmup: 1.4, warning: 1.1, active: 2.2 }
    },
    // Diving crow: biome -1 means fixed positions only, never randomly selected,
    // so the seeded course is untouched; the slide is the fair counter.
    crow: {
      biome: -1, reaction: 'duck', telegraph: 'SLIDE', hitbox: 'crow', lookahead: .4, weight: 0
    }
  }),
  /** Select an ordered weighted phrase using exactly one seeded random draw. */
  obstacleType(biome, rand) {
    const pool = OBSTACLE_PHRASES[BIOMES[biome].hazardPool].map(type => [type, 1]);
    Object.entries(this.hazardRules).forEach(([type, rule]) => {
      if (rule.biome === biome)
        pool.push([type, rule.weight]);
    });
    let remaining = rand() * pool.reduce((sum, entry) => sum + entry[1], 0);
    for (let index = 0; index < pool.length; index++) {
      remaining -= pool[index][1];
      if (remaining < 0)
        return pool[index][0];
    }
    return pool[0][0];
  },
  /** Generate the complete course once, independently from decorative randomness. */
  generate(seed) {
    const rand = GB.random(seed), hazards = [], pickups = [];
    let n = 0;
    for (let x = 1700; x < GB.C.FINISH - 1000;) {
      const biome = Math.floor(x / GB.C.BIOME), boundary = x % GB.C.BIOME;
      if ((x > 4800 && x < 7200) || (x > 44000 && x < 46800)) {
        x += 1200;
        continue;
      }
      if (boundary < 1100 || boundary > GB.C.BIOME - 1100) {
        x += 1200;
        continue;
      }
      const type = this.obstacleType(biome, rand), h = GB.Entities.hazard(type, x, rand() * 6.28);
      hazards.push(h);
      const goldenSlot = rand() < GB.C.GOLDEN_CORN_CHANCE ? Math.floor(rand() * 4) : -1;
      for (let i = 0; i < 4; i++) {
        const cornType = i === goldenSlot ? 'goldenCorn' : 'corn';
        const cornY = type === 'knife' || type === 'swing' ? 550 : 420 - Math.sin(i / 3 * Math.PI) * 30;
        pickups.push(GB.Entities.pickup(cornType, x - 180 + i * 95, cornY));
      }
      if (n % 11 === 7)
        pickups.push(GB.Entities.pickup('magnet', x + 340, 408));
      if (n % 5 === 2)
        pickups.push(GB.Entities.pickup('shield', x + 400, 530));
      if (n % 7 === 4)
        pickups.push(GB.Entities.pickup('pie', x + 460, 528));
      x += 1180 - biome * 120 + rand() * 260;
      n++;
    } // Authored signature phrases are part of every seeded run, not screenshot-only scenery.
    for (const base of [6000, 45400]) {
      hazards.push(GB.Entities.hazard('oven', base, 0), GB.Entities.hazard('knife', base + 560, 0));
      for (let i = 0; i < 6; i++)
        pickups.push(GB.Entities.pickup('corn', base - 270 + i * 95, 390 + Math.abs(i - 2) * 22));
    }
    // Diving crows perch at fixed distances in the pumpkin patch and the kitchen.
    // They are placed after the seeded course, so the course itself never changes.
    for (const base of [23000, 32000, 41000, 50000]) {
      let x = base;
      while (hazards.some(h => Math.abs(h.x - x) < 350))
        x += 150;
      hazards.push(GB.Entities.hazard('crow', x, 0));
    }
    hazards.sort((a, b) => a.x - b.x);
    pickups.sort((a, b) => a.x - b.x);
    return {
      hazards,
      pickups
    };
  },
  /** Short set-pieces also refill one feather and clear the farmer's pressure. */
  checkpoint(s, next) {
    // A biome finished without damage counts toward the spotless mission.
    if (s.livesLost === s.biomeStartLivesLost)
      s.spotlessBiomes++;
    s.biomeStartLivesLost = s.livesLost;
    const piece = SET_PIECES[BIOMES[next - 1].setPiece];
    Object.assign(s, {
      biome: next,
      lives: Math.min(GB.C.MAX_LIVES, s.lives + GB.C.CHECKPOINT_FEATHERS),
      bucketTimer: piece.bucketTimer,
      chaseTimer: piece.chaseTimer,
      vehicle: piece.vehicle,
      banner: piece.bannerTime,
      event: piece.eventText,
      eventTime: piece.eventTime,
      shake: piece.shake
    });
    Object.assign(s.farmer, { stun: piece.farmerStun, trip: piece.farmerTrip, gap: piece.gap });
    s.audio.sfx(piece.sound);
    GB.Particles.popup(s, GB.C.CHECKPOINT_POPUP_X, GB.C.CHECKPOINT_POPUP_Y,
      piece.bannerText, GB.P.gold, GB.C.CHECKPOINT_POPUP_SIZE);
  }
};
