// Seeded ambient weather, boost trails and lightweight lifetime-limited action effects.
'use strict';
GB.Particles = {
  /** Emit modest biome weather and boost feathers without touching simulation entities. */
  atmosphere(s, dt) {
    s.ambientClock = (s.ambientClock || 0) - dt;
    s.trailClock = (s.trailClock || 0) - dt;
    const r = s.rand, b = s.biome;
    if (s.ambientClock <= 0) {
      s.ambientClock = GB.Effects.AMBIENT_INTERVAL;
      const life = GB.Effects.AMBIENT_LIFE + r() * GB.Effects.AMBIENT_LIFE_SPREAD;
      s.particles.push({
        kind: ['mote', 'leaf', 'firefly'][b], ambient: true,
        x: 35 + r() * 1210, y: b === 2 ? 480 + r() * 105 : 200 + r() * 290,
        vx: -12 - r() * 20, vy: b === 2 ? -18 - r() * 25 : b === 1 ? 27 + r() * 20 : -3,
        life, max: life, size: b === 1 ? 7 + r() * 4 : 2 + r() * 2,
        rot: r() * 6, color: ['#c9f5eb', '#edb64f', '#ffe783'][b]
      });
    }
    if (s.player.boost > 0 && s.trailClock <= 0) {
      s.trailClock = GB.Effects.TRAIL_INTERVAL;
      s.particles.push({
        kind: 'feather', trail: true, x: GB.C.PLAYER_X - 65, y: s.player.y - 35 - r() * 35,
        vx: -160 - r() * 80, vy: -15 + r() * 30,
        life: GB.Effects.TRAIL_LIFE, max: GB.Effects.TRAIL_LIFE,
        size: 5, rot: r() * 3, color: '#ffe4a0'
      });
    }
    // Rainbow ribbon motes stream off the turkey while Frenzy is active.
    if (s.frenzyTime > 0 && s.trailClock <= 0) {
      s.trailClock = GB.Effects.TRAIL_INTERVAL;
      const colors = ['#ff5f6d', '#ffc371', '#f9f871', '#7CFC98', '#6a8dff', '#c86bfa'];
      s.particles.push({
        kind: 'ribbon', trail: true, x: GB.C.PLAYER_X - 65, y: s.player.y - 35 - r() * 35,
        vx: -160 - r() * 80, vy: -15 + r() * 30,
        life: GB.Effects.TRAIL_LIFE, max: GB.Effects.TRAIL_LIFE,
        size: 6, rot: r() * 3, color: colors[Math.floor(r() * colors.length)]
      });
    }
  },
  /** Emit cosmetic pieces using the world's independent effects seed. */
  burst(s, x, y, count, kind = 'dust') {
    for (let i = 0; i < count; i++) {
      const r = s.rand;
      s.particles.push({
        kind,
        x,
        y,
        vx: (r() - .5) * GB.Effects.BURST_VX_SPREAD,
        vy: -r() * GB.Effects.BURST_VY_SPREAD - GB.Effects.BURST_RISE,
        life: GB.Effects.BURST_LIFE + r() * GB.Effects.BURST_LIFE_SPREAD,
        max: GB.Effects.BURST_MAX_LIFE,
        size: kind === 'dust' ? 4 + r() * 8 : 4 + r() * 4,
        rot: r() * 6,
        color: kind === 'ember' ? ['#ffdf73', '#ffab47', '#ef6d30'][i % 3] : kind === 'feather' ? ['#ffdc97',
          '#b8613c', '#efab63'][i % 3] : kind === 'confetti' ? ['#ffd86b', '#f19465', '#9ce3c0', '#f4e4bd'][i % 4] :
          '#cba66e'
      });
    }
  },
  /** Show score feedback, merging rapid corn pickups. */
  popup(s, x, y, label, color = GB.P.gold, size = 25) {
    if (/^\+\d+$/.test(label)) {
      const prior = s.particles.find(p => p.kind === 'text' && /^\+\d+$/.test(p.label) &&
        p.life > GB.Effects.POPUP_MERGE_REMAINING);
      if (prior) {
        prior.label = '+' + (Number(prior.label) + Number(label));
        prior.life = GB.Effects.POPUP_LIFE;
        return;
      }
    }
    s.particles.push({
      kind: 'text',
      x,
      y,
      label,
      color,
      size,
      vx: 0,
      vy: GB.Effects.POPUP_VY,
      life: GB.Effects.POPUP_LIFE,
      max: GB.Effects.POPUP_LIFE,
      rot: 0
    });
  },
  /** Integrate effects and discard expired particles. */
  update(s, dt) {
    for (const p of s.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.ambient) {
        p.x += Math.sin(s.time * 2 + p.rot) * dt * (p.kind === 'leaf' ? 24 : 7);
        p.rot += dt * (p.kind === 'leaf' ? 1.8 : .3);
      }
      else if (p.kind !== 'text' && !p.trail)
        p.vy += dt * (p.kind === 'ember' ? GB.Effects.EMBER_GRAVITY :
          p.kind === 'confetti' ? GB.Effects.CONFETTI_GRAVITY : GB.Effects.PARTICLE_GRAVITY);
      p.rot += dt * 3;
    }
    s.particles = s.particles.filter(p => p.life > 0).slice(-GB.Effects.MAX_PARTICLES);
  },
  /** Render all live particles through the shared art module. */
  draw(c, s, ambient = false) {
    c.save();
    if (ambient) {
      c.beginPath();
      c.rect(20, 190, 1240, 405);
      c.clip();
    }
    for (const p of s.particles) {
      if (!!p.ambient === ambient)
        GB.Art.particle(c, p);
    }
    c.restore();
  }
};
