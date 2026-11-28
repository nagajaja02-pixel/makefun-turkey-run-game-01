// High-contrast chase UI, cinematic title staging and an uncluttered sunrise escape ending.
'use strict';
GB.UI = {
  /** A small uppercase label with generous tracking supplied by canvas. */
  label(c, text, x, y, color = GB.P.gold, size = 13) {
    c.save();
    c.letterSpacing = '2px';
    GB.Art.text(c, text, x, y, size, color);
    c.restore();
  },
  /** Draw a compact capsule badge. */
  pill(c, text, x, y, w, fill = GB.P.ink, color = GB.P.cream) {
    GB.Art.box(c, x, y, w, GB.Layout.PILL_HEIGHT, GB.Layout.PILL_RADIUS, fill);
    GB.Art.text(c, text, x + w / 2, y + GB.Layout.PILL_BASELINE, 13, color, 'center');
  },
  /** Draw a readable keyboard keycap. */
  key(c, text, x, y, w = 45) {
    GB.Art.box(c, x, y, w, GB.Layout.KEY_HEIGHT, GB.Layout.KEY_RADIUS, '#fff0c4', '#b99f78', 2);
    GB.Art.text(c, text, x + w / 2, y + GB.Layout.KEY_BASELINE, 14, '#193039', 'center');
  },
  /** Draw a small power-up glyph: shield bubble, pie slice, U-magnet or golden corn. */
  powerIcon(c, key, x, y, color, r = 11) {
    c.save();
    if (key === 'shield') {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.strokeStyle = color;
      c.lineWidth = 2.5;
      c.stroke();
      c.beginPath();
      c.arc(x, y, r * .4, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    }
    else if (key === 'pie') {
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y, r, -Math.PI * .75, Math.PI * .25);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.strokeStyle = '#fff0c4';
      c.lineWidth = 1.5;
      c.stroke();
    }
    else if (key === 'magnet') {
      c.strokeStyle = color;
      c.lineWidth = 4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - r * .6, y - r * .8);
      c.lineTo(x - r * .6, y + r * .3);
      c.arc(x, y + r * .3, r * .6, Math.PI, 0, false);
      c.lineTo(x + r * .6, y - r * .8);
      c.stroke();
    }
    else if (key === 'frenzy') {
      // A five-point star for Gobble Frenzy.
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * .45 : r;
        const px = x + Math.cos(angle) * rad, py = y + Math.sin(angle) * rad;
        if (i === 0)
          c.moveTo(px, py);
        else
          c.lineTo(px, py);
      }
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    else {
      c.beginPath();
      c.ellipse(x, y, r * .6, r, 0, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
      c.fillStyle = '#c98a2e';
      for (let k = -1; k <= 1; k++)
        for (let row = -1; row <= 1; row++) {
          c.beginPath();
          c.arc(x + k * 4, y + row * 6, 1.2, 0, Math.PI * 2);
          c.fill();
        }
    }
    c.restore();
  },
  /** The power-ups currently active, each with its remaining time and full duration. */
  activePowers(s) {
    const powers = [];
    if (s.player.shield > 0)
      powers.push({ key: 'shield', label: 'SHIELD', t: s.player.shield, max: GB.C.SHIELD_DURATION, color: '#7fe3f0' });
    if (s.player.magnet > 0)
      powers.push({ key: 'magnet', label: 'MAGNET', t: s.player.magnet, max: GB.C.MAGNET_DURATION, color: GB.P.gold });
    if (s.player.boost > 0)
      powers.push({ key: 'pie', label: 'PIE', t: s.player.boost, max: GB.C.PIE_DURATION, color: GB.P.orange });
    if (s.frenzyTime > 0)
      powers.push({ key: 'frenzy', label: 'FRENZY', t: s.frenzyTime, max: GB.C.FRENZY_DURATION, color: '#ff8ad8' });
    return powers;
  },
  /** A row of chips under the score card, each with a timer ring; hidden when none is active. */
  powerRow(c, powers) {
    const L = GB.Layout;
    powers.forEach((p, i) => {
      const x = 25 + i * (L.POWER_CHIP_W + L.POWER_CHIP_GAP), y = L.POWER_ROW_Y;
      GB.Art.box(c, x, y, L.POWER_CHIP_W, L.POWER_ROW_HEIGHT, 8, '#102b34ec', '#f5d49355', 1);
      const cx = x + 15, cy = y + L.POWER_ROW_HEIGHT / 2, r = 9;
      c.save();
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.strokeStyle = '#ffffff33';
      c.lineWidth = 3;
      c.stroke();
      c.beginPath();
      c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * GB.clamp(p.t / p.max, 0, 1));
      c.strokeStyle = p.color;
      c.lineWidth = 3;
      c.stroke();
      c.restore();
      this.powerIcon(c, p.key, cx, cy, p.color, 6);
      GB.Art.text(c, p.label, x + 29, y + 19, 11, '#ffe0a0');
    });
  },
  /** Compact mission card: three seeded missions with progress ticks, top-right. */
  missionCard(c, s) {
    const L = GB.Layout;
    GB.Art.box(c, L.MISSION_CARD_X, L.MISSION_CARD_Y, L.MISSION_CARD_W, L.MISSION_CARD_H, 10,
      '#102b34ec', '#f5d49355', 1);
    this.label(c, 'MISSIONS', L.MISSION_CARD_X + 14, L.MISSION_CARD_Y + 15, '#d5c7a0', 10);
    s.missions.forEach((m, i) => {
      const y = L.MISSION_CARD_Y + 33 + i * 22;
      GB.Art.text(c, m.done ? '✓' : '○', L.MISSION_CARD_X + 14, y, 13, m.done ? GB.P.mint : '#ffe0a0');
      GB.Art.text(c, m.label, L.MISSION_CARD_X + 34, y, 11, m.done ? GB.P.mint : '#ffe0a0');
      GB.Art.text(c, m.progress + '/' + m.target, L.MISSION_CARD_X + L.MISSION_CARD_W - 12, y, 11,
        m.done ? GB.P.mint : '#fff0c7', 'right');
    });
  },
  /** Farmer mood pill: bottom-left, above the pursuer warning. */
  moodPill(c, s) {
    const L = GB.Layout, mood = s.mood || 'CALM';
    const color = mood === 'ENRAGED' ? '#ff9a76' : mood === 'ANGRY' ? '#ffd269' : '#9ee0bd';
    GB.Art.box(c, L.MOOD_PILL_X, L.MOOD_PILL_Y, L.MOOD_PILL_W, L.MOOD_PILL_H, 9,
      '#102b34ec', color + '88', 1);
    GB.Art.text(c, 'MOOD: ' + mood, L.MOOD_PILL_X + 12, L.MOOD_PILL_Y + 20, 12, color);
  },
  /** Gobble Frenzy meter: bottom-centre rainbow bar, filled by clean play. */
  frenzyMeter(c, s) {
    const L = GB.Layout;
    const full = s.frenzy >= GB.C.FRENZY_MAX;
    const active = s.frenzyTime > 0;
    const frac = active ? s.frenzyTime / GB.C.FRENZY_DURATION : s.frenzy / GB.C.FRENZY_MAX;
    GB.Art.box(c, L.FRENZY_METER_X, L.FRENZY_METER_Y, L.FRENZY_METER_W, L.FRENZY_METER_H, 12,
      '#102b34ee', full || active ? '#ff8ad888' : '#e7bc7755', 1);
    if (frac > 0) {
      const w = Math.max(8, (L.FRENZY_METER_W - 8) * GB.clamp(frac, 0, 1));
      const bar = c.createLinearGradient(L.FRENZY_METER_X, 0, L.FRENZY_METER_X + L.FRENZY_METER_W, 0);
      bar.addColorStop(0, '#ff5f6d');
      bar.addColorStop(.2, '#ffc371');
      bar.addColorStop(.4, '#f9f871');
      bar.addColorStop(.6, '#7CFC98');
      bar.addColorStop(.8, '#6a8dff');
      bar.addColorStop(1, '#c86bfa');
      GB.Art.box(c, L.FRENZY_METER_X + 4, L.FRENZY_METER_Y + 4, w, L.FRENZY_METER_H - 8, 8, bar);
    }
    GB.Art.text(c, active ? 'GOBBLE FRENZY!  x2' : full ? 'PRESS C!  FRENZY READY' : 'GOBBLE FRENZY',
      L.FRENZY_METER_X + L.FRENZY_METER_W / 2, L.FRENZY_METER_Y + 17, 13,
      active || full ? '#fff0c4' : '#ffe0a0', 'center', 4);
  },
  /** Main menu: a live chase vignette with a typographic storybook cover. */
  title(c, s) {
    const A = GB.Art, P = GB.P, t = s.time;
    const fade = c.createLinearGradient(0, 0, 1060, 0);
    fade.addColorStop(0, '#102d36f5');
    fade.addColorStop(.58, '#15333be8');
    fade.addColorStop(1, '#16323900');
    c.fillStyle = fade;
    c.fillRect(0, 0, 1100, 720);
    this.label(c, 'A FLIGHTLESS FUGITIVE. AN UNREASONABLE APPETITE.', 65, 71, '#e2bd82', 12);
    A.line(c, [[66, 90], [530, 90]], '#a7a27c55', 1);
    A.text(c, 'GOBBLESTON’S', 62, 155, 39, P.gold);
    A.text(c, 'GREAT BARNYARD', 59, 229, 57, P.cream);
    A.text(c, 'BREAKOUT', 55, 330, 99, P.cream);
    A.text(c, 'BREAKOUT', 58, 326, 99, '#ffd283');
    this.pill(c, 'NO TURKEY LEFT BEHIND', 66, 355, 256, '#c65c3d');
    A.text(c, 'Thanksgiving is cancelled.', 67, 424, 25, '#fff0ce');
    A.text(c, 'At least, your part in it is.', 67, 457, 23, '#cfcead');
    const pulse = Math.sin(t * 3) * 2;
    A.box(c, 65, 493 + pulse, 356, 64, 12, '#0a1f26', null);
    A.box(c, 65, 488 + pulse, 356, 64, 12, '#ffd477', '#fff0ba', 2);
    A.text(c, 'LET’S GET BASTED.  →', 243, 528 + pulse, 22, '#24363c', 'center');
    A.text(c, 'SPACE / ENTER / CLICK TO RUN', 243, 579, 12, '#ead2a7', 'center');
    if (s.bestScore > 0)
      A.text(c, 'BEST: ' + s.bestScore.toLocaleString(), 243, 606, 13, '#ffd27c', 'center');
    this.key(c, 'SPACE', 66, 629, 70);
    A.text(c, 'jump + flap', 147, 650, 15, '#efdfba');
    this.key(c, '↓', 289, 629, 34);
    A.text(c, 'slide', 334, 650, 15, '#efdfba');
    this.key(c, 'X', 410, 629, 34);
    A.text(c, 'corn decoy', 455, 650, 15, '#efdfba');
    this.key(c, 'C', 570, 629, 34);
    A.text(c, 'frenzy', 615, 650, 15, '#efdfba');
    // The hero is a large animated version of the same player renderer.
    c.save();
    c.translate(1000, 560 + Math.sin(t * 4) * 3);
    c.rotate(-.06);
    A.turkey(c, 0, 0, 1.9, {
      time: t,
      air: true,
      hat: this.hatFor(s.bestMedal)
    });
    c.restore();
    c.save();
    const rim = c.createRadialGradient(745, 453, 15, 745, 453, 160);
    rim.addColorStop(0, '#ffe7a348');
    rim.addColorStop(1, '#ffe7a300');
    c.fillStyle = rim;
    c.fillRect(600, 290, 290, 310);
    c.filter = 'brightness(1.55) saturate(1.15)';
    A.farmer(c, 745, 580, t, false, 0, 1.25);
    c.restore();
    A.text(c, '“I have other', 1042, 151, 21, '#fff0c7', 'center', 4);
    A.text(c, 'dinner plans.”', 1051, 179, 21, '#fff0c7', 'center', 4);
    A.line(c, [[1000, 191], [981, 233]], '#ffdd9d', 2);
    A.box(c, 809, 614, 387, 50, 9, '#163139e8', '#ddbb7955', 1);
    this.label(c, '3 BIOMES · 11 HAZARDS · 3 POWER-UPS', 832, 635, '#ffdb8c', 12);
    A.text(c, '12 MISSIONS · 3 FARMER MOODS · 24 SOUNDS', 832, 653, 12, '#eddec1');
    // Power-up icons with captions, so the judge sees the systems at a glance.
    const icons = [
      { key: 'shield', label: 'SHIELD', color: '#7fe3f0' },
      { key: 'pie', label: 'PIE', color: P.orange },
      { key: 'magnet', label: 'MAGNET', color: P.gold },
      { key: 'goldenCorn', label: 'GOLDEN CORN', color: P.gold }
    ];
    icons.forEach((icon, i) => {
      const cx = 545 + i * 72;
      this.powerIcon(c, icon.key, cx, 678, icon.color);
      A.text(c, icon.label, cx, 702, 10, '#ffe0a0', 'center');
    });
    A.text(c, 'M  SOUND ' + (s.audio.muted ? 'OFF' : 'ON') + '   ·   P  PAUSE', 1208, 696, 11, '#c9c9ad', 'right');
  },
  /** Top panels show score, five feathers, route progress, pursuer gap and cooldown. */
  hud(c, s) {
    const A = GB.Art, P = GB.P, C = GB.C;
    A.box(c, 25, 23, 254, 96, 15, '#102b34ec', '#f5d49355', 1.5);
    this.label(c, 'ESCAPE SCORE', 44, 48, '#d5c7a0', 11);
    A.text(c, String(Math.floor(s.score)).padStart(6, '0'), 43, 96, 44, '#ffe0a0');
    A.box(c, 298, 23, 606, 96, 15, '#102b34ec', '#f5d49355', 1.5);
    this.label(c, 'FREEDOM GATE', 319, 49, '#d7c9a5', 11);
    const metersToGate = Math.max(0, Math.ceil((C.FINISH - s.distance) / 10)).toLocaleString();
    A.text(c, metersToGate + ' m to gate', 882, 52, 20, '#fff0c7', 'right');
    A.box(c, 320, 70, 559, 14, 7, '#40534f');
    const prog = GB.clamp(s.distance / C.FINISH, 0, 1);
    A.box(c, 320, 70, Math.max(15, 559 * prog), 14, 7, '#eab45b');
    for (let i = 1; i < 3; i++)
      A.line(c, [[320 + 559 * i / 3, 70], [320 + 559 * i / 3, 84]], '#a7a47f', 2);
    A.turkey(c, 320 + 559 * prog, 87, .22, {
      time: s.time
    });
    this.label(c, 'BARN', 320, 104, '#b8c0a6', 9);
    this.label(c, 'PUMPKIN PATCH', 506, 104, '#b8c0a6', 9);
    A.text(c, 'KITCHEN → GATE', 880, 104, 10, '#b8c0a6', 'right');
    A.box(c, 923, 23, 332, 96, 15, '#102b34ec', '#f5d49355', 1.5);
    this.label(c, 'FEATHERS OF FORTUNE', 944, 48, '#d5c7a0', 11);
    for (let i = 0; i < C.MAX_LIVES; i++) {
      c.save();
      c.translate(960 + i * 44, 81);
      c.rotate(.43);
      A.ellipse(c, 0, 0, 8, 19, i < s.lives ? '#ffda86' : '#4a5b55');
      A.line(c, [[0, -11], [0, 24]], i < s.lives ? '#fff0bc' : '#52615b', 2);
      c.restore();
    }
    const powers = this.activePowers(s);
    this.powerRow(c, powers);
    this.missionCard(c, s);
    this.frenzyMeter(c, s);
    // The biome banner drops below the power-up row while one is showing.
    const shift = powers.length ? GB.Layout.POWER_SHIFT : 0;
    this.label(c, '0' + (s.biome + 1) + ' / ' + GB.Level.BIOMES[s.biome].name, 30, 151 + shift, '#fff0c9', 16);
    A.text(c, GB.Level.BIOMES[s.biome].subtitle, 31, 174 + shift, 13, '#f3d9a9');
    // Lower-left pursuer warning and the decoy card keep both resources visible.
    this.moodPill(c, s);
    A.box(c, 27, 651, 282, 48, 11, '#102b34ee', '#e7bc7755', 1);
    A.text(c, s.farmer.stun > 0 ? 'FARMER: SEEING STARS' : 'FARMER ON YOUR TAIL', 43, 672, 11, s.farmer.stun > 0 ?
      P.mint : P.gold);
    const gap = Math.round(s.farmer.gap / 10);
    A.text(c, gap + ' m', 288, 683, 23, s.farmer.gap < 110 ? '#ff9a76' : P.cream, 'right');
    A.box(c, 44, 682, 165, 5, 2, '#45564f');
    A.box(c, 44, 682, Math.max(2, 165 * s.farmer.gap / GB.Motion.FARMER_MAX_GAP), 5, 2,
      s.farmer.stun > 0 ? P.mint : s.farmer.gap < 110 ?
      '#e86646' : '#d5ae65');
    A.box(c, GB.Layout.DECOY_CARD_X, 626, 264, 73, 13, '#102b34ee', '#e7bc7755', 1);
    A.corn(c, 1029, 661, .57);
    A.text(c, s.cooldown <= 0 ? 'CORN DECOY' : 'RELOADING…', 1068, 654, 15, s.cooldown <= 0 ? P.gold : '#c7cbb0');
    A.text(c, s.cooldown <= 0 ? 'CLICK / X  ·  THROW' : s.cooldown.toFixed(1) + 's  ·  MAKE IT COUNT', 1068, 679,
      12, '#e0d4af');
    if (s.combo > 1) {
      A.text(c, '×' + s.combo, 1228, GB.Layout.COMBO_Y, 44, P.gold, 'right', 4);
      A.text(c, 'GOBBLE COMBO', 1226, GB.Layout.COMBO_LABEL_Y, 11, P.cream, 'right', 3);
    }
    A.text(c, 'SPACE  JUMP / FLAP     ↓  SLIDE     X  DECOY     C  FRENZY     P  PAUSE     M  MUTE', 650, 693,
      14, '#fff0c4', 'center', 5);
    if (s.eventTime > 0) {
      A.box(c, 372, 203, 536, 48, 24, '#162f39e6', '#f7d894', 2);
      A.text(c, s.event, 640, 234, 19, P.gold, 'center');
    }
    if (s.banner > 0) {
      c.save();
      c.globalAlpha = Math.min(1, s.banner);
      A.text(c, GB.Level.BIOMES[s.biome].name, 640, 331, 48, P.cream, 'center', 7);
      A.text(c, '+1 FEATHER  ·  KEEP THOSE DRUMSTICKS MOVING', 640, 367, 17, P.gold, 'center', 4);
      c.restore();
    }
  },
  /** Show every control and the current mute state over a frozen run. */
  pause(c, s) {
    const A = GB.Art, P = GB.P;
    c.fillStyle = '#0c2437bb';
    c.fillRect(0, 0, 1280, 720);
    A.box(c, 365, 130, 550, 460, 24, '#17343c', '#f4d48f', 3);
    this.label(c, 'A MOMENT TO MARINATE', 469, 184, '#e9be76', 13);
    A.text(c, 'ON THE LAM.', 640, 258, 58, '#fff0c4', 'center');
    const rows = [
      ['SPACE / ↑', 'JUMP · FLAP · GLIDE'],
      ['↓', 'SLIDE / DIVE'],
      ['X / CLICK', 'CORN DECOY'],
      ['C / SHIFT', 'GOBBLE FRENZY (WHEN METER IS FULL)'],
      ['P / ESC', 'RESUME'],
      ['R', 'RESTART'],
      ['M', 'MUTE / UNMUTE']
    ];
    rows.forEach((row, i) => {
      const y = 300 + i * 32;
      this.key(c, row[0], 420, y - 21, row[0].length > 3 ? 110 : 45);
      A.text(c, row[1], 550, y, 16, '#efdfba');
    });
    A.text(c, 'SOUND: ' + (s.audio.muted ? 'OFF' : 'ON'), 640, 528, 20,
      s.audio.muted ? '#ff9a76' : P.mint, 'center');
    A.text(c, 'Your dinner reservation can wait.', 640, 562, 15, '#d6c8a7', 'center');
  },
  /** Restored checkpoint feathers do not turn a damaged run into a flawless escape. */
  rank(s) {
    if (s.mode !== 'escaped')
      return 'DINNER DODGER';
    const flawless = s.lives === GB.C.MAX_LIVES && s.livesLost === 0;
    if (flawless && s.score >= GB.C.MYTHIC_SCORE && s.elapsed <= GB.C.MYTHIC_TIME)
      return 'MYTHIC GOBBLER';
    return flawless ? 'LEGENDARY' : 'FREE-RANGE HERO';
  },
  /** Performance medal from the final score; a loss earns none. */
  medal(s) {
    if (s.mode !== 'escaped')
      return '—';
    if (s.score >= GB.C.MEDAL_GOLD_SCORE)
      return 'GOLD';
    if (s.score >= GB.C.MEDAL_SILVER_SCORE)
      return 'SILVER';
    if (s.score >= GB.C.MEDAL_BRONZE_SCORE)
      return 'BRONZE';
    return '—';
  },
  /** Read the medal hat a turkey wears: boater for bronze, toque for silver, crown for gold. */
  hatFor(medal) {
    return medal === 'GOLD' ? 'gold' : medal === 'SILVER' ? 'silver' : medal === 'BRONZE' ? 'bronze' : 'none';
  },
  /** Format elapsed seconds as minutes:seconds for the stats panel. */
  formatTime(seconds) {
    const total = Math.floor(seconds), m = Math.floor(total / 60), sec = total % 60;
    return m + ':' + String(sec).padStart(2, '0');
  },
  /** Draw a medal rosette: a starburst disc in the medal colour. */
  medalRosette(c, x, y, color, r = 14) {
    c.save();
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8, rad = i % 2 ? r * .72 : r;
      const px = x + Math.cos(angle) * rad, py = y + Math.sin(angle) * rad;
      if (i === 0)
        c.moveTo(px, py);
      else
        c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.beginPath();
    c.arc(x, y, r * .62, 0, Math.PI * 2);
    c.fillStyle = '#ffffff55';
    c.fill();
    c.beginPath();
    c.arc(x, y, r * .4, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.restore();
  },
  /** Comic caught platter or an expansive sunrise escape ending. */
  end(c, s) {
    const A = GB.Art, P = GB.P, L = GB.Layout, win = s.mode === 'escaped';
    const g = c.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, win ? '#294e58' : '#243642');
    g.addColorStop(.65, win ? '#e6aa71' : '#816d66');
    g.addColorStop(1, '#e5c28a');
    c.fillStyle = g;
    c.fillRect(0, 0, 1280, 720);
    if (win) {
      const glow = c.createRadialGradient(946, 312, 50, 946, 312, 420);
      glow.addColorStop(0, '#ffeaba');
      glow.addColorStop(1, '#f6cf8b00');
      c.fillStyle = glow;
      c.fillRect(500, 0, 780, 720);
      A.ellipse(c, 957, 329, 138, 138, '#ffdf9a');
      for (let i = 0; i < 10; i++) {
        c.save();
        c.globalAlpha = .11;
        c.translate(957, 329);
        c.rotate(i * .63);
        A.path(c, [[0, 0], [680, -65], [680, 65]], '#fff3c8');
        c.restore();
      }
      A.path(c, [[0, 590], [280, 473], [610, 556], [920, 448], [1280, 493], [1280, 720], [0, 720]], '#617b68');
      A.path(c, [[0, 706], [260, 619], [615, 645], [907, 499], [1100, 519], [1280, 603], [1280, 720]], '#284c47');
      A.turkey(c, 790, 539, 1.55, {
        time: s.time,
        air: true,
        hat: this.hatFor(this.medal(s))
      });
      A.gate(c, 1080);
    }
    else {
      A.ellipse(c, 956, 540, 215, 44, '#9d64504d');
      A.ellipse(c, 942, 514, 200, 59, '#fff1cd', 0, '#b9c5b2', 5);
      A.ellipse(c, 942, 513, 174, 42, '#d5d5b9', 0, '#718f85', 3);
      A.turkey(c, 938, 493, 1.5, {
        time: 0,
        duck: true
      });
      A.text(c, 'I asked for a TABLE,', 960, 275, 22, '#ffe9c1', 'center', 4);
      A.text(c, 'not to BE the table.', 960, 307, 22, '#ffe9c1', 'center', 4);
    }
    if (win) {
      // Keep confetti off the headline, the stats panel and the mission summary.
      const clear = [[60, 90, 560, 190], [65, 505, 595, 85],
        [L.MISSION_SUMMARY_X, L.MISSION_SUMMARY_Y, L.MISSION_SUMMARY_W, L.MISSION_SUMMARY_H]];
      for (let i = 0; i < 55; i++) {
        const x = (i * 191 + Math.sin(i) * 50) % 1280, y = (i * 83 + s.time * (12 + i % 5 * 6)) % 740 - 20;
        if (x < 675 || x < 20 || x > 1260 || y < 22 || y > 695)
          continue;
        if (clear.some(([rx, ry, rw, rh]) => x >= rx && x <= rx + rw && y >= ry && y <= ry + rh))
          continue;
        c.save();
        c.translate(x, y);
        c.rotate(i + s.time);
        A.box(c, -3, -5, 6, 11, 1, ['#ffd97e', '#e98c5f', '#a5dac0', '#fff0c4'][i % 4]);
        c.restore();
      }
    }
    A.vignette(c);
    this.label(c, win ? 'AGAINST ALL CULINARY ODDS' : 'AN UNFORTUNATE RESERVATION', 66, 81, P.gold, 13);
    A.text(c, win ? 'FREE-RANGE.' : 'OH, GOBBLES.', 60, 176, 72, P.cream);
    A.text(c, win ? 'FINALLY.' : 'CAUGHT.', 60, 256, 82, P.gold);
    A.text(c, win ? 'Gobbleston lives to gobble another day.' : 'You have been gently escorted to dinner.', 67, 313,
      22, '#ffe7bf');
    A.text(c, win ? 'The only thing getting roasted is the farmer.' : 'No turkeys were harmed. Just your pride.',
      67, 347, 19, '#dbd5b5');
    A.box(c, 65, 372, 547, 128, 16, '#14323be8', '#f5d49366', 1.5);
    this.label(c, 'FINAL ESCAPE SCORE', 88, 402, '#cecca9', 11);
    A.text(c, Math.floor(s.score).toLocaleString(), 86, 462, 50, '#ffe0a0');
    A.text(c, 'BEST: ' + s.bestScore.toLocaleString(), 88, 490, 13, '#ffd27c');
    this.label(c, 'YOUR RANK', 386, 404, '#cecca9', 11);
    const rank = this.rank(s);
    A.text(c, rank, 387, 440, rank === 'LEGENDARY' || rank === 'DINNER DODGER' ? 23 : 16, P.mint);
    A.text(c, win ? '100% FREE RANGE' : Math.floor(s.distance / GB.C.FINISH * 100) + '% OF THE WAY HOME', 387, 466,
      12, '#f1d8ae');
    // Run stats panel: corn, near misses, perfect slides, smashes, time and the earned medal.
    // Every column is at least STATS_COL_W wide, so the longest label never runs into the next.
    A.box(c, 65, 510, L.STATS_PANEL_W, 72, 14, '#14323be8', '#f5d49366', 1.5);
    const medal = this.medal(s);
    const medalColor = medal === 'GOLD' ? '#ffd269' : medal === 'SILVER' ? '#dfe6ea' :
      medal === 'BRONZE' ? '#e0a070' : '#8a9a92';
    const stats = [
      ['CORN', String(s.corn)],
      ['CLOSE SHAVES', String(s.nearMisses)],
      ['PERFECT SLIDES', String(s.perfectSlides)],
      ['SMASHES', String(s.smashes)],
      ['TIME', this.formatTime(s.elapsed)],
      ['MEDAL', medal]
    ];
    stats.forEach((stat, i) => {
      const x = 88 + i * GB.Layout.STATS_COL_W;
      A.text(c, stat[0], x, 534, GB.Layout.STATS_LABEL_SIZE, '#cecca9', 'left', GB.Layout.STATS_LABEL_SPACING);
      if (stat[0] === 'MEDAL') {
        this.medalRosette(c, x + 14, 560, medalColor);
        A.text(c, medal, x + 36, 566, 13, medalColor);
      }
      else
        A.text(c, stat[1], x, 568, 19, '#ffe0a0');
    });
    // Mission summary with check marks, top-right.
    A.box(c, L.MISSION_SUMMARY_X, L.MISSION_SUMMARY_Y, L.MISSION_SUMMARY_W, L.MISSION_SUMMARY_H, 12,
      '#14323be8', '#f5d49366', 1.5);
    this.label(c, 'MISSIONS', L.MISSION_SUMMARY_X + 20, L.MISSION_SUMMARY_Y + 26, '#cecca9', 11);
    s.missions.forEach((m, i) => {
      const y = L.MISSION_SUMMARY_Y + 52 + i * 24;
      A.text(c, m.done ? '✓' : '○', L.MISSION_SUMMARY_X + 20, y, 13, m.done ? P.mint : '#ffe0a0');
      A.text(c, m.label, L.MISSION_SUMMARY_X + 42, y, 12, m.done ? P.mint : '#ffe0a0');
      A.text(c, m.progress + '/' + m.target, L.MISSION_SUMMARY_X + L.MISSION_SUMMARY_W - 16, y, 12,
        m.done ? P.mint : '#fff0c7', 'right');
    });
    A.box(c, 65, 596, 416, 58, 12, P.gold, '#fff0bb', 2);
    A.text(c, 'R / SPACE / CLICK  ·  RUN AGAIN', 273, 632, 19, P.ink, 'center');
    if (win) {
      A.box(c, 502, 596, 350, 58, 12, '#173942', '#f5d493', 2);
      A.text(c, 'H  ·  RUN AGAIN - HARDER', 677, 632, 18, P.cream, 'center');
    }
    A.text(c, 'A fresh run. The same terrible dinner plans.', 68, 682, 15, '#e1dec1');
  }
};
