// Seeded obstacle phrases with generous recovery windows and three narrative biomes.
'use strict';
GB.Level = {
  names: ['THE BARNYARD', 'PUMPKIN PATCH', 'THE LAST SUPPER'],
  subtitles: [
    'A very bad day to be delicious.', 'Orange you glad you kept running?', 'Out of the frying pan. Past the oven.'
  ],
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
    }
  }),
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
      const ordinary = biome === 0 ? ['pumpkin', 'knife', 'gap', 'oven'] : biome === 1 ? ['pumpkin', 'gap', 'swing',
        'vent', 'knife'] : ['oven', 'knife', 'vent', 'swing', 'gap', 'pumpkin'];
      const choices = ordinary.map(type => ({ type, weight: 1 }));
      for (const [type, rule] of Object.entries(this.hazardRules)) {
        if (rule.biome === biome)
          choices.push({ type, weight: rule.weight });
      }
      const totalWeight = choices.reduce((sum, choice) => sum + choice.weight, 0);
      let selection = rand() * totalWeight;
      let chosen = choices[0].type;
      for (const choice of choices) {
        selection -= choice.weight;
        if (selection < 0) {
          chosen = choice.type;
          break;
        }
      }
      const type = chosen, h = GB.Entities.hazard(type, x, rand() * 6.28);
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
    hazards.sort((a, b) => a.x - b.x);
    pickups.sort((a, b) => a.x - b.x);
    return {
      hazards,
      pickups
    };
  },
  /** Short set-pieces also refill one feather and clear the farmer's pressure. */
  checkpoint(s, next) {
    s.biome = next;
    s.lives = Math.min(GB.C.MAX_LIVES, s.lives + 1);
    s.farmer.stun = next === 1 ? 3.5 : 2;
    s.farmer.trip = next === 1 ? 3.5 : 0;
    s.farmer.gap = 275;
    s.bucketTimer = next === 1 ? GB.C.BUCKET_SETPIECE_TIME : 0;
    s.chaseTimer = next === 2 ? GB.C.WHEELBARROW_CHASE_TIME : 0;
    s.vehicle = next === 2 ? 'wheelbarrow' : '';
    s.banner = 4;
    s.event = next === 1 ? 'BUCKET: 1  ·  FARMER: 0' : 'WHEELBARROW EXPRESS. ALL ABOARD.';
    s.eventTime = 4;
    s.shake = next === 1 ? 5 : 11;
    s.audio.sfx(next === 1 ? 'gobble' : 'oven');
    GB.Particles.popup(s, 650, 315, next === 1 ? 'A CLEAN GETAWAY!' : 'KITCHEN NIGHTMARE', GB.P.gold, 34);
  }
};
