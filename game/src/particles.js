// Lightweight, pooled-by-lifetime dust, feathers, embers, confetti and score lettering.
'use strict';
GB.Particles = {
  /** Emit cosmetic pieces using the world's independent effects seed. */
  burst(s, x, y, count, kind = 'dust') {
    for (let i = 0; i < count; i++) {
      const r = s.rand;
      s.particles.push({
        kind,
        x,
        y,
        vx: (r() - .5) * 240,
        vy: -r() * 220 - 20,
        life: .6 + r() * .7,
        max: 1.3,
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
      const prior = s.particles.find(p => p.kind === 'text' && /^\+\d+$/.test(p.label) && p.life > 1);
      if (prior) {
        prior.label = '+' + (Number(prior.label) + Number(label));
        prior.life = 1.4;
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
      vy: -45,
      life: 1.4,
      max: 1.4,
      rot: 0
    });
  },
  /** Integrate effects and discard expired particles. */
  update(s, dt) {
    for (const p of s.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind !== 'text')
        p.vy += dt * (p.kind === 'ember' ? -35 : p.kind === 'confetti' ? 90 : 250);
      p.rot += dt * 3;
    }
    s.particles = s.particles.filter(p => p.life > 0).slice(-450);
  },
  /** Render all live particles through the shared art module. */
  draw(c, s) {
    for (const p of s.particles)
      GB.Art.particle(c, p);
  }
};
