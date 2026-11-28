// Procedural biome lighting, layered scenery, expressive chase actors and vector effects.
'use strict';
GB.Art = {
  /** Draw a rounded path, optionally filling and outlining it. */
  box(c, x, y, w, h, r, fill, stroke, lw = 2) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke();
    }
  },
  /** Draw a filled, optionally outlined ellipse. */
  ellipse(c, x, y, rx, ry, fill, rot = 0, stroke = null, lw = 2) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke();
    }
  },
  /** Draw a closed polygon from local points. */
  path(c, pts, fill, stroke = null, lw = 2) {
    c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke();
    }
  },
  /** Draw a rounded polyline. */
  line(c, pts, color, width = 3) {
    c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke();
  },
  /** Bold local system lettering with an optional dark keyline. */
  text(c, s, x, y, size = 24, color = GB.P.cream, align = 'left', outline = 0) {
    c.save();
    c.font = `900 ${size}px "Trebuchet MS", system-ui, sans-serif`;
    c.textAlign = align;
    c.textBaseline = 'alphabetic';
    if (outline) {
      c.strokeStyle = GB.P.ink;
      c.lineWidth = outline;
      c.lineJoin = 'round';
      c.strokeText(s, x, y);
    }
    c.fillStyle = color;
    c.fillText(s, x, y);
    c.restore();
  },
  /** Paint a biome-specific vertical sky gradient. */
  sky(c, biome) {
    const g = c.createLinearGradient(0, 0, 0, 610);
    const colors = [
      ['#6b5a78', '#e2a06a', '#ffd9a0'], ['#6e4526', '#f5a93f', '#ffe6a8'], ['#302745', '#91566f', '#db9290']
    ][biome];
    g.addColorStop(0, colors[0]);
    g.addColorStop(.56, colors[1]);
    g.addColorStop(1, colors[2]);
    c.fillStyle = g;
    c.fillRect(0, 0, 1280, 720);
  },
  /** Scenery uses three independently scrolling depths. */
  background(c, s) {
    const b = s.biome, t = s.time, d = s.distance;
    this.sky(c, b);
    this.lightShafts(c, s);
    const sunX = b === 0 ? 220 : b === 2 ? 1045 : 945;
    const halo = c.createRadialGradient(sunX, 250, 10, sunX, 250, 290);
    halo.addColorStop(0, '#ffe5a770');
    halo.addColorStop(1, '#ffe5a700');
    c.fillStyle = halo;
    c.fillRect(0, 0, 1280, 580);
    const finaleGlow = s.finale ? 1.22 : 1;
    c.save();
    c.filter = `brightness(${finaleGlow}) saturate(${finaleGlow})`;
    this.ellipse(c, sunX, 250, 73, 73, ['#ffe9b0', '#ffe5a2', '#edb4ac'][b]);
    c.restore();
    c.save();
    c.globalAlpha = b === 1 ? .15 : .055;
    c.fillStyle = '#fff2ce';
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(sunX, 250);
      const a = i * .69 + t * .012;
      c.arc(sunX, 250, 1100, a, a + .15);
      c.fill();
    }
    c.restore();
    for (let k = 0; k < 2; k++) {
      const offset = (d * (k ? .12 : .045)) % 1480;
      for (let i = -1; i < 2; i++) {
        const x = i * 1480 - offset;
        c.fillStyle = [['#b8a67a', '#7a6a4a'], ['#b79758', '#797547'], ['#796883', '#514c69']][b][k];
        c.beginPath();
        c.moveTo(x, 510);
        c.bezierCurveTo(x + 210, 260 - k * 20, x + 450, 340, x + 700, 420);
        c.bezierCurveTo(x + 1010, 230 + k * 70, x + 1250, 360, x + 1480, 480);
        c.lineTo(x + 1480, 620);
        c.lineTo(x, 620);
        c.fill();
      }
    }
    for (let i = -1; i < 5; i++) {
      const x = i * 420 - (d * .22) % 420;
      if (b === 1)
        this.castShadow(c, x, 545, 290, 22);
      this.tree(c, x, 460, .75 + (i % 2) * .15, b);
    }
    const off = s.sceneOffset === null ? (d * .32) % 1800 : s.sceneOffset;
    if (b === 0) {
      for (let i = -1; i < 2; i++) {
        this.barn(c, i * 1800 + 1040 - off, 460, .78);
        this.silo(c, i * 1800 + 1080 - off, 470);
      }
    }
    else if (b === 1) {
      for (let i = -1; i < 6; i++) {
        const px = i * 290 - (d * .28) % 290;
        this.castShadow(c, px, 540, 175, 16);
        this.pumpkin(c, px, 506, 43);
      }
      this.windmill(c, 970 - off * .25, 410);
    }
    else {
      for (let i = -1; i < 2; i++) {
        const hx = i * 1800 + 600 - off;
        this.house(c, hx, 490);
        if (s.sceneOffset === null)
          this.oven(c, hx + 650, 550, t, true, 1.38);
        this.box(c, hx + 270, 480, 238, 20, 5, '#d8ae74', '#74553e', 3);
        this.box(c, hx + 280, 501, 17, 63, 2, '#7e6147');
        this.box(c, hx + 478, 501, 17, 63, 2, '#7e6147');
        this.knife(c, hx + 365, 463, -.1);
        this.pumpkin(c, hx + 458, 459, 20);
        if (s.banner > 0) {
          c.save();
          c.translate(hx + 650, 530);
          c.rotate(Math.min(1, (4 - s.banner) * 5) * 1.1);
          this.box(c, -82, -108, 164, 108, 8, '#546a67', '#e4cb8e', 5);
          c.restore();
        }
      }
    }
    // The fence is deliberately low to preserve silhouette contrast.
    for (let i = -1; i < 19; i++) {
      const x = i * 86 - (d * .55) % 86;
      if (b === 1)
        this.castShadow(c, x, 578, 135, 6);
      this.box(c, x, 490, 12, 90, 3, '#765a40');
      this.path(c, [[x, 490], [x + 6, 478], [x + 12, 490]], '#765a40');
    }
    this.box(c, 0, 513, 1280, 9, 0, '#a88150');
    this.box(c, 0, 550, 1280, 8, 0, '#86623e');
    const ground = c.createLinearGradient(0, 574, 0, 720);
    ground.addColorStop(0, ['#8f9a6b', '#a96b3c', '#967078'][b]);
    ground.addColorStop(.1, ['#3b5554', '#563f32', '#4b3c51'][b]);
    ground.addColorStop(1, '#263237');
    c.fillStyle = ground;
    c.fillRect(0, 583, 1280, 137);
    c.fillStyle = '#edb05d';
    c.fillRect(0, 580, 1280, 7);
    if (b === 2) {
      // Soft ground light spilling from the kitchen windows.
      for (let i = -1; i < 2; i++) {
        const hx = i * 1800 + 600 - off;
        for (let w = 0; w < 3; w++) {
          const wx = hx - 103 + w * 135;
          c.save();
          c.translate(wx, 600);
          c.scale(1, .22);
          const pool = c.createRadialGradient(0, 0, 5, 0, 0, 110);
          pool.addColorStop(0, '#ffcb6877');
          pool.addColorStop(1, '#ffcb6800');
          c.fillStyle = pool;
          c.fillRect(-95, -95, 190, 190);
          c.restore();
        }
      }
    }
    if (b === 1) {
      for (let i = -1; i < 19; i++)
        this.castShadow(c, i * 86 - (d * .55) % 86, 586, 175, 7);
    }
    for (let i = 0; i < 70; i++) {
      const x = (i * 79.7 - d * .95) % 1320;
      this.line(c, [[x, 598 + (i % 7) * 13], [x + 9, 596 + (i % 7) * 13]], i % 3 ? '#8e6841' : '#c58e4b', 2);
    }
    // Foreground tuft silhouettes frame the playable lane.
    for (let i = -1; i < 12; i++) {
      const x = i * 137 - (d * 1.16) % 137;
      this.path(c, [
        [x, 720], [x + 9, 676], [x + 18, 704], [x + 31, 661], [x + 33, 709], [x + 53, 689], [x + 42, 720]
      ], '#152e30');
    }
    if (b === 0)
      this.mist(c, s);
  },
  /** Feathered diagonal beams establish the direction and color of each biome's light. */
  lightShafts(c, s) {
    c.save();
    c.globalCompositeOperation = 'screen';
    const colors = ['#ffd9a0', '#ffe2a0', '#eda8cb'];
    for (let i = 0; i < 4; i++) {
      const x = -220 + i * 310 + Math.sin(s.time * .13 + i) * 25;
      const beam = c.createLinearGradient(x, 0, x + 430, 590);
      beam.addColorStop(0, colors[s.biome] + '25');
      beam.addColorStop(1, colors[s.biome] + '00');
      this.path(c, [[x, 0], [x + 60, 0], [x + 650, 590], [x + 330, 590]], beam);
    }
    c.restore();
  },
  /** Stretch a soft ground silhouette away from the golden-hour light. */
  castShadow(c, x, y, length, width) {
    const shade = c.createLinearGradient(x, y, x + length, y + 24);
    shade.addColorStop(0, '#503d4260');
    shade.addColorStop(1, '#503d4200');
    this.path(c, [[x - width, y], [x + width, y], [x + length, y + 30], [x + length - width, y + 40]], shade);
  },
  /** Low drifting dawn mist stays behind the actors and obstacles. */
  mist(c, s) {
    c.save();
    for (let i = 0; i < 5; i++) {
      const x = ((i * 337 + s.time * (7 + i) - s.distance * .08) % 1800 + 1800) % 1800 - 260;
      const y = 534 + i * 10;
      c.save();
      c.translate(x, y);
      c.scale(1, .12);
      const fog = c.createRadialGradient(0, 0, 5, 0, 0, 240);
      fog.addColorStop(0, '#ffe8c838');
      fog.addColorStop(1, '#d6f6f300');
      c.fillStyle = fog;
      c.fillRect(-240, -240, 480, 480);
      c.restore();
    }
    c.restore();
  },
  /** Fast, translucent near-camera grasses cross only the bottom of the playable lane. */
  foreground(c, s) {
    c.save();
    c.globalAlpha = .32;
    for (let i = -1; i < 14; i++) {
      const x = i * 109 - (s.distance * 1.42) % 109;
      const bend = Math.sin(s.time * 1.6 + i) * 5;
      const color = ['#c9a86a', '#dba353', '#a17b9e'][s.biome];
      this.line(c, [[x, 637], [x + 6, 611], [x + bend, 596]], color, 3);
      this.line(c, [[x + 6, 637], [x + 19, 610], [x + 28 + bend, 605]], color, 3);
    }
    c.restore();
  },
  /** Draw one autumn canopy and branching trunk. */
  tree(c, x, y, k, b) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    this.path(c, [[-13, 90], [-8, -100], [10, -110], [20, 90]], '#624f41');
    this.line(c, [[0, 0], [-58, -80]], '#624f41', 12);
    this.line(c, [[5, -25], [66, -107]], '#624f41', 10);
    ['#9e5d43', '#bd7242', '#ce9650'].forEach((co, i) => {
      this.ellipse(c, -48 + i * 44, -112 - (i % 2) * 43, 66, 60, co);
    });
    c.restore();
  },
  /** Draw the original Gobblebrook barn landmark. */
  barn(c, x, y, k) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    this.box(c, -155, -150, 310, 220, 3, '#ae5243', '#643e35', 4);
    for (let i = -140; i < 155; i += 24)
      this.line(c, [[i, -145], [i, 68]], '#ca7055', 2);
    this.path(c, [[-180, -150], [-100, -240], [70, -240], [180, -150]], '#344649', '#f2c98a', 7);
    this.path(c, [[-180, -150], [-100, -240], [70, -240], [180, -150], [162, -135], [-163, -135]], '#344649');
    this.box(c, -73, -58, 146, 127, 2, '#583e37', '#edba80', 6);
    this.line(c, [[-65, -52], [65, 64]], '#d99c68', 6);
    this.line(c, [[65, -52], [-65, 64]], '#d99c68', 6);
    this.box(c, -33, -140, 66, 54, 2, '#f2c98a');
    this.box(c, -25, -132, 50, 38, 0, '#394848');
    this.line(c, [[0, -130], [0, -94]], '#eec38a', 4);
    this.text(c, 'GOBBLEBROOK', 0, -184, 15, '#ffe0a3', 'center');
    c.restore();
  },
  /** Draw the farm silo with metal bands. */
  silo(c, x, y) {
    this.box(c, x, -20 + y, 94, 120, 8, '#8a9a8b', '#526b65', 3);
    this.box(c, x, y - 168, 94, 180, 5, '#a5ad94', '#526b65', 3);
    this.ellipse(c, x + 47, y - 165, 47, 25, '#657c75');
    for (let i = 0; i < 5; i++)
      this.line(c, [[x, y - 130 + i * 34], [x + 94, y - 130 + i * 34]], '#748a7c', 3);
  },
  /** Draw a distant four-sailed field windmill. */
  windmill(c, x, y) {
    this.path(c, [[x - 25, y + 105], [x - 10, y - 90], [x + 20, y - 90], [x + 42, y + 105]], '#8b6e53');
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + .45;
      c.save();
      c.translate(x + 4, y - 90);
      c.rotate(a);
      this.path(c, [[0, -8], [105, -23], [105, 10], [0, 6]], '#e7c991', '#6d6050', 3);
      c.restore();
    }
    this.ellipse(c, x + 4, y - 90, 13, 13, '#5c685b');
  },
  /** Draw the farmhouse kitchen facade. */
  house(c, x, y) {
    this.box(c, x - 200, y - 260, 450, 300, 0, '#ccaa73', '#7f725e', 4);
    for (let i = 0; i < 14; i++)
      this.line(c, [[x - 196, y - 250 + i * 21], [x + 247, y - 250 + i * 21]], '#b49464', 2);
    this.path(c, [[x - 245, y - 255], [x + 10, y - 390], [x + 300, y - 255]], '#344b50', '#efc983', 7);
    for (let i = 0; i < 3; i++) {
      this.box(c, x - 140 + i * 135, y - 200, 75, 100, 3, '#f4d093', '#7a6651', 6);
      const wx = x - 103 + i * 135, wy = y - 150;
      const light = c.createRadialGradient(wx, wy, 10, wx, wy, 96);
      light.addColorStop(0, '#ffcb6870');
      light.addColorStop(1, '#ffcb6800');
      c.fillStyle = light;
      c.fillRect(wx - 96, wy - 96, 192, 192);
      const pane = c.createLinearGradient(0, wy - 45, 0, wy + 45);
      pane.addColorStop(0, '#fff2ac');
      pane.addColorStop(1, '#f7a943');
      this.box(c, x - 132 + i * 135, y - 191, 59, 81, 2, pane);
      this.line(c, [[x - 103 + i * 135, y - 190], [x - 103 + i * 135, y - 111]], '#e4c28c', 4);
      this.line(c, [[x - 130 + i * 135, y - 150], [x - 75 + i * 135, y - 150]], '#e4c28c', 4);
    }
    this.box(c, x + 130, y - 375, 55, 106, 2, '#985941');
    this.box(c, x + 130, y - 94, 180, 32, 5, '#2e2a26', '#d8ae74', 2);
    this.text(c, 'THE LAST SUPPER', x + 220, y - 70, 19, '#ffe9c1', 'center');
  },
  /** Draw a ribbed pumpkin with a curled stem. */
  pumpkin(c, x, y, r = 30) {
    this.ellipse(c, x, y + 5, r + 5, r * .85, '#7b442e', 0, '#633c2c', 3);
    for (let i = -1; i <= 1; i++)
      this.ellipse(c, x + i * r * .4, y, r * .5, r * .82, ['#c9632e', '#f39b3c', '#db792f'][i + 1], 0, '#b7602e', 2);
    this.path(c, [[x - 5, y - r * .75], [x - 9, y - r - 12], [x + 1, y - r - 17], [x + 6, y - r * .74]], '#62754b');
    this.line(c, [[x + 2, y - r - 10], [x + 22, y - r - 15], [x + 26, y - r - 5]], '#62754b', 4);
  },
  /** Draw a kernel-patterned cob in its husk. */
  corn(c, x, y, k = 1) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    this.ellipse(c, 0, 0, 12, 24, '#ffd363', .4, '#9d662e', 2);
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 5; j++)
        this.ellipse(c, i * 6, -14 + j * 7, 2, 2.3, '#eb9b32');
    this.path(c, [[-2, 20], [-22, 2], [-19, 27], [0, 32], [17, 14]], '#759c57', '#355c42', 2);
    c.restore();
  },
  /** Draw an outlined carving blade and riveted handle. */
  knife(c, x, y, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    this.box(c, -62, -9, 49, 18, 5, '#6c4033', '#291f27', 3);
    for (let i = 0; i < 2; i++)
      this.ellipse(c, -48 + i * 21, 0, 2.5, 2.5, '#efb96e');
    this.path(c, [[-12, -12], [65, -12], [52, 12], [18, 20], [-12, 13]], '#dce7df', '#314c55', 3);
    this.path(c, [[-7, -8], [57, -8], [20, 0], [-7, 0]], '#fff9d8');
    this.line(c, [[0, 13], [41, 10]], '#89a5a5', 2);
    c.restore();
  },
  /** Roaring ovens include their own animated flame silhouette and warm light pool. */
  oven(c, x, y, t, active = true, k = 1) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    if (active) {
      c.save();
      c.translate(0, 14);
      c.scale(1, .24);
      const spill = c.createRadialGradient(0, 0, 8, 0, 0, 170);
      spill.addColorStop(0, '#ffda7cb0');
      spill.addColorStop(.4, '#ff9d3650');
      spill.addColorStop(1, '#ff9d3600');
      c.fillStyle = spill;
      c.fillRect(-170, -170, 340, 340);
      c.restore();
      const glow = c.createRadialGradient(0, -65, 10, 0, -65, 190);
      glow.addColorStop(0, '#ffc04e70');
      glow.addColorStop(1, '#ff6a2000');
      c.fillStyle = glow;
      c.fillRect(-200, -260, 400, 320);
      // Flame bloom: a bright halo hugging the flames.
      const bloom = c.createRadialGradient(0, -95, 5, 0, -95, 120);
      bloom.addColorStop(0, '#ffdf8a90');
      bloom.addColorStop(.5, '#ff9d3650');
      bloom.addColorStop(1, '#ff9d3600');
      c.fillStyle = bloom;
      c.fillRect(-130, -220, 260, 260);
      // Heat shimmer: thin wobbling streaks rising off the flames.
      c.save();
      c.globalAlpha = .18;
      for (let i = 0; i < 3; i++) {
        const sx = -30 + i * 30 + Math.sin(t * 6 + i * 2) * 6;
        c.beginPath();
        c.ellipse(sx, -185, 4, 28, Math.sin(t * 5 + i) * .12, 0, Math.PI * 2);
        c.fillStyle = '#ffe9b0';
        c.fill();
      }
      c.restore();
    }
    this.ellipse(c, 0, 10, 94, 17, '#17282e60');
    this.box(c, -76, -135, 152, 140, 14, '#31494e', '#102b34', 5);
    this.box(c, -82, -142, 164, 26, 5, '#657572', '#20373f', 4);
    for (let i = -1; i < 2; i++) {
      this.ellipse(c, i * 49, -129, 6, 6, '#f0c478');
    }
    this.box(c, -62, -105, 124, 94, 8, active ? '#f39132' : '#332c2c', '#a9a58a', 5);
    this.box(c, -50, -94, 100, 70, 7, active ? '#8e3729' : '#302c2a');
    if (active) {
      for (let i = 0; i < 7; i++) {
        const px = -43 + i * 14, h = 30 + 22 * (.5 + .5 * Math.sin(t * 10 + i * 2));
        this.path(c, [[px, -26], [px - 8, -42], [px + 2, -42 - h], [px + 10, -44], [px + 15, -26]], i % 2 ?
          '#ffe58a' : '#ffad3c');
      }
      for (let i = 0; i < 4; i++) {
        const h = 40 + (Math.sin(t * 13 + i) * .5 + .5) * 60;
        this.path(c, [
          [-60 + i * 37, -143], [-68 + i * 37, -166], [-45 + i * 37, -143 - h], [-40 + i * 37, -165], [-29 + i * 37,
            -143]
        ], i % 2 ? '#ffbd4f' : '#f57732');
      }
    }
    this.box(c, -37, -15, 74, 9, 4, '#d8c995', '#1c343d', 2);
    this.text(c, 'HOT!', 0, -70, 19, '#fff2b4', 'center', 2);
    c.restore();
  },
  /** Draw the open freedom gate and its roof sign. */
  gate(c, x) {
    this.box(c, x - 135, 300, 20, 285, 5, '#f4d391', '#6b644c', 4);
    this.box(c, x + 115, 300, 20, 285, 5, '#f4d391', '#6b644c', 4);
    this.path(c, [[x - 158, 300], [x, 211], [x + 158, 300]], '#315c55', '#efcf90', 8);
    this.text(c, 'FREEDOM', x, 282, 29, '#fff0bb', 'center');
    for (let j = 0; j < 2; j++) {
      c.save();
      c.translate(x + (j ? 115 : -115), 500);
      c.rotate(j ? -.5 : .5);
      this.box(c, j ? -90 : 0, -120, 90, 175, 4, '#e3c58c', '#5f6950', 4);
      for (let i = 1; i < 4; i++)
        this.line(c, [[j ? -90 : 0, -120 + i * 43], [j ? 0 : 90, -120 + i * 43]], '#7e805b', 3);
      c.restore();
    }
  },
  /** Darken scene edges while preserving the central action. */
  vignette(c, biome = 0) {
    const g = c.createRadialGradient(640, 330, 260, 640, 330, 760);
    g.addColorStop(0, '#0c202600');
    g.addColorStop(1, ['#3a2418a0', '#492d2678', '#22152caa'][biome]);
    c.fillStyle = g;
    c.fillRect(0, 0, 1280, 720);
  }
};
/** Draw Gobbleston with a fan tail, elastic running pose and independent wattle. */
GB.Art.turkey = function (c, x, y, k = 1, pose = {}) {
  const t = pose.time || 0, air = pose.air, duck = pose.duck, step = Math.sin(t * 19), A = this;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  if (pose.invuln && Math.sin(t * 30) > .4)
    c.globalAlpha = .45;
  A.ellipse(c, 0, 4, 45, 8, '#102a3250');
  if (pose.shield) {
    c.save();
    c.shadowBlur = 22;
    c.shadowColor = '#a5ebc4';
    A.ellipse(c, 0, -52, 74, 78, '#9ce4b91b', 0, '#b9f3cd', 3);
    c.restore();
  }
  if (pose.magnet) {
    c.save();
    c.shadowBlur = 17;
    c.shadowColor = '#83e5df';
    A.ellipse(c, 0, -53, 66, 72, '#8de0da12', 0, '#9ce8ddaa', 2.5);
    c.restore();
  }
  const stretch = pose.stretch || 0;
  const squash = pose.squash || 0;
  const width = duck ? 1.18 + squash * .12 : (1 + squash * .7) * (1 - stretch * .2);
  const height = duck ? .55 - squash * .08 : (1 + (air ? -.04 : step * .035) - squash) * (1 + stretch);
  c.scale(width, height);
  // Alternating russet and gold tail feathers with cream tips.
  for (let i = 0; i < 7; i++) {
    c.save();
    c.translate(-28, -48);
    c.rotate(-1.28 + i * .29 + Math.sin(t * 7 + i) * .025);
    A.ellipse(c, 0, -33, 13, 43, i % 2 ? '#a74435' : '#d77938', 0, '#673c30', 2.5);
    A.ellipse(c, 0, -61, 11, 12, '#f7cd7e');
    A.line(c, [[0, -4], [0, -58]], '#6d4534', 2);
    c.restore();
  }
  const leg = air ? -.2 : step;
  A.line(c, [[-12, -18], [-16 - leg * 13, -1], [-3 - leg * 19, 0]], '#efa849', 6);
  A.line(c, [[13, -18], [17 + leg * 14, -2], [33 + leg * 18, -2]], '#f9bd5b', 6);
  A.line(c, [[12 + leg * 14, -2], [20 + leg * 14, 4]], '#f9bd5b', 3);
  const body = c.createLinearGradient(-20, -90, 30, -10);
  body.addColorStop(0, '#ad6142');
  body.addColorStop(.6, '#7d4235');
  body.addColorStop(1, '#4b3330');
  A.ellipse(c, 0, -49, 41, 38, body, -.1, '#342d2d', 3);
  A.ellipse(c, 12, -34, 28, 18, '#b16c43', -.2);
  c.save();
  c.translate(2, -54);
  c.rotate(air ? -.9 + (pose.glide ? .12 : Math.sin(t * 24) * .3) : step * .08);
  A.ellipse(c, -7, 0, 23, 15, '#d48a4c', .35, '#703d30', 2);
  for (let i = 0; i < 3; i++)
    A.line(c, [[-19 + i * 10, 0], [-13 + i * 10, 8]], '#854a33', 2);
  c.restore();
  A.path(c, [[22, -52], [26, -99], [45, -109], [55, -91], [49, -52]], '#579d9d', '#263c40', 3);
  A.ellipse(c, 41, -99, 23, 26, '#79b9b1', -.15, '#263c40', 3);
  A.ellipse(c, 35, -107, 13, 14, '#a3d1bf');
  A.path(c, [[59, -105], [83, -96], [59, -88]], '#ffc451', '#945139', 2);
  A.ellipse(c, 54, -82 + Math.sin(t * 13) * 2, 7, 16, '#e65d45', -.25, '#a84236', 1.5);
  A.ellipse(c, 44, -124, 6, 12, '#ed7952', .5);
  A.ellipse(c, 51, -105, 9, 11, '#fff4d8');
  A.ellipse(c, 54, -105, 4.5, 6, '#17343c');
  A.ellipse(c, 55, -108, 1.5, 2, '#fff');
  A.line(c, [[43, -118], [58, -119]], '#294a49', 3);
  A.line(c, [[67, -94], [77, -95]], '#af6336', 2);
  if (pose.boost) {
    for (let i = 0; i < 3; i++)
      A.line(c, [[-85 - i * 12, -30 - i * 12], [-53 - i * 10, -30 - i * 12]], '#ffdd87', 3);
  }
  if (pose.frenzy) {
    // Rainbow aura: a glowing spectrum ring that pulses with the Frenzy beat.
    c.save();
    c.globalAlpha = .7 + .3 * Math.sin(t * 6);
    c.shadowBlur = 18;
    c.shadowColor = '#ff7ad9';
    const rainbow = c.createLinearGradient(-80, 0, 80, 0);
    rainbow.addColorStop(0, '#ff5f6d');
    rainbow.addColorStop(.2, '#ffc371');
    rainbow.addColorStop(.4, '#f9f871');
    rainbow.addColorStop(.6, '#7CFC98');
    rainbow.addColorStop(.8, '#6a8dff');
    rainbow.addColorStop(1, '#c86bfa');
    c.strokeStyle = rainbow;
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(0, -52, 76, 80, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  // Medal hats: straw boater for bronze, chef's toque for silver, crown for gold.
  if (pose.hat === 'bronze') {
    A.ellipse(c, 32, -126, 26, 7, '#e8c87e', 0, '#8a6d3b', 2);
    A.box(c, 14, -138, 36, 12, 4, '#d9a441', '#8a6d3b', 2);
    A.box(c, 14, -132, 36, 5, 0, '#7a5c2e');
  }
  else if (pose.hat === 'silver') {
    A.ellipse(c, 32, -128, 24, 18, '#f4f4ee', 0, '#9aa0a0', 2);
    A.ellipse(c, 20, -140, 12, 12, '#ffffff');
    A.ellipse(c, 32, -146, 13, 13, '#ffffff');
    A.ellipse(c, 44, -140, 12, 12, '#ffffff');
    A.box(c, 12, -132, 40, 10, 3, '#e8e8e0', '#9aa0a0', 2);
  }
  else if (pose.hat === 'gold') {
    A.path(c, [[8, -124], [8, -146], [18, -134], [28, -150], [38, -134], [48, -146], [58, -124]],
      '#ffd34d', '#a67c1a', 2);
    A.ellipse(c, 18, -138, 3, 3, '#ff5f6d');
    A.ellipse(c, 33, -142, 3, 3, '#6a8dff');
    A.ellipse(c, 48, -138, 3, 3, '#7CFC98');
  }
  c.restore();
};
/** Animate Bramble's readable chase, reach, stumble and dizzy poses with a swinging net. */
GB.Art.farmer = function (c, x, y, t, stunned = false, lunge = 0, k = 1, trip = 0, riding = false,
  mood = 'CALM') {
  const A = this, stumble = trip > 0, reach = stunned || stumble ? 0 : lunge;
  const stride = Math.sin(t * 14), wobble = Math.sin(t * 7);
  // Mood reads at a glance: flushed face, a faster net swing, steam from the ears.
  const face = mood === 'ENRAGED' ? '#d95f4a' : mood === 'ANGRY' ? '#e8956a' : '#efb879';
  const swingRate = mood === 'ENRAGED' ? 1.7 : mood === 'ANGRY' ? 1.35 : 1;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  A.ellipse(c, 0, 5, 44, 9, '#102a3260');
  c.rotate(stunned ? wobble * .1 - .08 : stumble ? .42 + wobble * .15 : riding ? -.16 : .13 + reach * .24);
  A.line(c, [[-15, -42], [-30 + stride * 18 - reach * 22, -19], [-16 + stride * 23 - reach * 30, -3]],
    '#263c48', 16);
  A.line(c, [[16, -42], [29 - stride * 18, -22], [45 - stride * 20, -3]], '#263c48', 16);
  A.box(c, -36, -97, 71, 68, 13, '#487b76', '#203a40', 4);
  A.path(c, [[-28, -95], [-17, -95], [-13, -65], [17, -65], [22, -95], [32, -95], [33, -35], [-31, -35]], '#294d5a',
    '#1b343e', 3);
  A.box(c, -10, -66, 26, 24, 3, '#54818a');
  A.ellipse(c, 3, -120, 27, 31, face, .1, '#724a35', 3);
  A.ellipse(c, 28, -113, 12, 8, '#e59a69');
  if (stunned) {
    for (const ex of [-1, 19]) {
      const spiral = [];
      for (let j = 0; j < 19; j++) {
        const a = j * .65;
        spiral.push([ex + Math.cos(a) * j * .32, -122 + Math.sin(a) * j * .32]);
      }
      A.line(c, spiral, '#28343d', 2.5);
    }
    A.ellipse(c, 13, -101, 8, 10, '#573b37', .1, '#442c31', 2);
  }
  else {
    A.ellipse(c, 0, -123, 7, stumble ? 9 : 7, '#fff3cf');
    A.ellipse(c, 20, -123, 7, stumble ? 9 : 7, '#fff3cf');
    A.ellipse(c, 3, -122, 3, 4, '#213b40');
    A.ellipse(c, 23, -122, 3, 4, '#213b40');
    A.line(c, [[-8, stumble ? -134 : -137], [7, -132]], '#6a4434', 4);
    A.line(c, [[14, -132], [28, stumble ? -134 : -139]], '#6a4434', 4);
    if (reach > .55 || stumble)
      A.ellipse(c, 15, -103, stumble ? 7 : 11, 11, '#57332f', 0, '#713f31', 2);
    else {
      A.box(c, 1, -109, 27, 12, 4, '#fff0cb', '#713f31', 3);
      A.line(c, [[3, -103], [26, -103]], '#a47d62', 1.5);
      A.line(c, [[13, -108], [13, -98]], '#a47d62', 1.5);
    }
  }
  A.box(c, -31, -156, 57, 24, 5, '#b77f45', '#604c35', 3);
  A.ellipse(c, -2, -136, 49, 8, '#d5aa66', 0, '#604c35', 3);
  A.box(c, -28, -144, 53, 9, 0, '#6c5140');
  if (!stunned && mood !== 'CALM') {
    // Steam from the ears: one wisp when angry, three when enraged.
    const wisps = mood === 'ENRAGED' ? 3 : 1;
    for (let i = 0; i < wisps; i++) {
      const wx = -18 + i * 18 + Math.sin(t * 6 + i * 2) * 4;
      const wy = -172 - i * 9 - ((t * 14 + i * 11) % 12);
      c.save();
      c.globalAlpha = .5;
      A.ellipse(c, wx, wy, 5, 9, '#f3e9d7');
      c.restore();
    }
  }
  const pump = stumble ? Math.sin(t * 19) * 45 : stride * 18;
  A.line(c, [[-29, -86], [-59, -86 + pump], [-67, -113 + pump]], '#c17b52', 13);
  c.save();
  c.translate(29, -86);
  const swing = stunned ? -.5 + wobble * .18 : stumble ? Math.sin(t * 13) * .9 :
    -.58 + stride * .16 * swingRate + reach * 1.5;
  c.rotate(swing);
  A.line(c, [[0, 0], [30, -24], [43, -47]], '#efb879', 14);
  A.line(c, [[43, -43], [50, -142]], '#e6c58c', 6);
  if (reach > .55) {
    c.save();
    c.strokeStyle = '#fff0ba99';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, 156, -2.2, -.6);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 169, -2.1, -.8);
    c.stroke();
    c.restore();
  }
  c.translate(50, -167);
  c.rotate(.2);
  A.ellipse(c, 0, 0, 40, 46, '#f9e6ab12', 0, '#e3cf9a', 5);
  c.save();
  c.beginPath();
  c.ellipse(0, 0, 38, 44, 0, 0, Math.PI * 2);
  c.clip();
  for (let i = -60; i < 70; i += 12) {
    A.line(c, [[i, -60], [i + 70, 60]], '#efdfa770', 1.5);
    A.line(c, [[i, 60], [i + 70, -60]], '#efdfa770', 1.5);
  }
  c.restore();
  c.restore();
  if (stunned) {
    A.ellipse(c, 0, -191, 57, 17, '#ffe5870d', 0, '#ffe58780', 2);
    for (let i = 0; i < 4; i++) {
      const a = t * 3 + i * Math.PI / 2;
      A.text(c, '✦', Math.cos(a) * 57, -183 + Math.sin(a) * 17, 32, '#ffe97d', 'center', 4);
    }
  }
  c.restore();
};
/** Draw a brightly readable bucket obstacle for the first checkpoint stumble. */
GB.Art.bucket = function (c, x, y, t, tipped = false) {
  const A = this, wobble = tipped ? Math.sin(t * 18) * .08 : 0;
  c.save();
  c.translate(x, y);
  c.rotate(tipped ? -.42 + wobble : wobble);
  A.ellipse(c, 0, 0, 43, 11, '#102a3250');
  A.path(c, [[-34, -6], [-27, -52], [27, -52], [35, -6]], '#6f95a0', '#263f47', 4);
  A.ellipse(c, 0, -51, 28, 8, '#b8d0c2', 0, '#263f47', 4);
  A.ellipse(c, 0, -52, 19, 4, '#32494e');
  A.line(c, [[-28, -46], [-41, -76], [0, -92], [41, -76], [28, -46]], '#d5bd77', 5);
  A.line(c, [[-23, -37], [23, -37]], '#b9d0c4', 3);
  A.text(c, 'TRIP!', 0, 26, 15, '#ffe29a', 'center', 3);
  c.restore();
};
/** Draw the rattling wheelbarrow used during the second checkpoint chase. */
GB.Art.wheelbarrow = function (c, x, y, t, broken = false) {
  const A = this, rattle = broken ? Math.sin(t * 25) * .18 : Math.sin(t * 12) * .045;
  c.save();
  c.translate(x, y);
  c.rotate(rattle);
  A.ellipse(c, -44, 3, 25, 11, '#102a3250');
  A.path(c, [[-56, -58], [55, -48], [37, -7], [-38, -4]], broken ? '#7e5140' : '#a3653e', '#302d2c', 5);
  A.line(c, [[-44, -7], [-76, 18]], '#b88951', 8);
  A.line(c, [[34, -9], [79, 17]], '#b88951', 8);
  A.ellipse(c, -57, 4, 18, 18, '#3a3432', 0, '#c29a58', 4);
  A.line(c, [[-67, 4], [-47, 4]], '#eed082', 2);
  A.line(c, [[-57, -6], [-57, 14]], '#eed082', 2);
  A.line(c, [[-14, -45], [21, -13]], '#d7a962', 4);
  if (broken) {
    A.line(c, [[-2, -67], [28, -86]], '#e6c57e', 5);
    A.text(c, 'RATTLE!', 22, -94, 14, '#ffce79', 'center', 3);
  }
  c.restore();
};
/** Render the real hazard's telegraph and active shape. */
/** Draw a black crow, perched with folded wings or diving with spread wings. */
GB.Art.crow = function (c, x, y, t, diving) {
  const A = this;
  c.save();
  c.translate(x, y);
  if (diving) {
    c.rotate(.35);
    c.save();
    c.rotate(-.5 + Math.sin(t * 14) * .12);
    A.path(c, [[0, 0], [-42, -26], [-58, -8], [-20, 6]], '#1c1c22', '#000', 2);
    c.restore();
    c.save();
    c.rotate(.4 + Math.sin(t * 14 + 1) * .12);
    A.path(c, [[0, 0], [38, -30], [56, -12], [18, 4]], '#232329', '#000', 2);
    c.restore();
  }
  A.ellipse(c, 0, 0, 22, 13, '#1c1c22', .1, '#000', 2);
  A.ellipse(c, 16, -8, 10, 9, '#232329', 0, '#000', 2);
  A.path(c, [[24, -10], [36, -6], [24, -4]], '#f2b13c', '#7a5a1a', 1.5);
  A.ellipse(c, 19, -11, 2.5, 3, '#fff');
  A.ellipse(c, 20, -11, 1.2, 1.5, '#000');
  A.path(c, [[-18, 2], [-34, 10], [-30, 16], [-14, 8]], '#1c1c22', '#000', 2);
  if (!diving)
    A.ellipse(c, -2, -2, 14, 7, '#2c2c34', .2, '#000', 1.5);
  c.restore();
};
/** Draw a hazard and, for the nearest one ahead, its telegraph prompt. */
GB.Art.hazard = function (c, h, s, showLabel = true) {
  const x = h.x - s.distance + GB.C.PLAYER_X, y = GB.C.GROUND, t = s.time, A = this;
  switch (h.type) {
    case 'pumpkin':
      c.save();
      c.translate(x, y - 27);
      c.rotate(-s.distance / 40);
      A.pumpkin(c, 0, 0, 30);
      c.restore();
      break;
    case 'knife':
    case 'swing':
      if (h.type === 'swing')
        A.line(c, [[x - 20, 153], [x, h.y]], '#b9a67b', 3);
      A.knife(c, x, h.y, h.type === 'swing' ? Math.sin(t * 2 + h.phase) * .3 : -.12);
      A.line(c, [[x + 82, h.y - 8], [x + 115, h.y - 8]], '#fff1c570', 3);
      break;
    case 'oven':
      A.oven(c, x, y, t, h.active);
      if (!h.active) {
        A.text(c, '!', x, y - 177, 27, '#ffda79', 'center', 4);
        A.text(c, 'HEATING', x, y + 29, 13, '#ffda79', 'center', 3);
      }
      break;
    case 'vent':
      A.box(c, x - 46, y - 6, 92, 16, 4, '#333d39', '#c3ad79', 3);
      for (let i = 0; i < 6; i++)
        A.line(c, [[x - 33 + i * 13, y - 4], [x - 33 + i * 13, y + 5]], '#d9b777', 3);
      if (h.active)
        for (let i = 0; i < 5; i++) {
          const z = 20 + Math.sin(t * 18 + i) * 15;
          A.path(c, [
            [x - 37 + i * 15, y], [x - 44 + i * 15, y - 20], [x - 30 + i * 15, y - 70 - z], [x - 23 + i * 15, y]
          ], i % 2 ? '#ffdf73' : '#f38535');
        }
      else {
        A.text(c, '↑ HEAT ↑', x, y - 24, 16, '#ffe7ac', 'center', 3);
      }
      break;
    case 'gap':
      A.box(c, x - 65, y - 2, 130, 80, 5, '#142c32');
      A.path(c, [
        [x - 67, y - 1], [x - 45, y + 14], [x - 30, y], [x + 23, y + 7], [x + 42, y], [x + 67, y + 10]
      ], '#171f25');
      A.line(c, [[x - 70, y], [x - 70, y - 43]], '#eac58c', 6);
      A.line(c, [[x + 70, y], [x + 70, y - 43]], '#eac58c', 6);
      A.text(c, 'GAP', x, y + 49, 18, '#d39c61', 'center');
      break;
    case 'scarecrow':
      c.save();
      c.translate(x, y);
      c.rotate(-.16);
      A.line(c, [[4, -176], [-5, 0]], '#654d35', 11);
      A.path(c, [[-36, -111], [-16, -129], [19, -122], [39, -99], [27, -38], [-26, -37]],
        '#a45938', '#513f32', 4);
      A.path(c, [[-30, -105], [-4, -118], [8, -63], [-23, -54]], '#63817a', '#3c4e48', 3);
      A.path(c, [[6, -119], [25, -112], [22, -67], [2, -63]], '#cf9a4d', '#604732', 3);
      for (let i = 0; i < 4; i++)
        A.line(c, [[-20 + i * 12, -101], [-14 + i * 12, -91]], '#f0d295', 2);
      A.line(c, [[-38, -112], [-69, -157], [-102, -164]], '#8c683e', 9);
      A.line(c, [[-101, -164], [-117, -178]], '#b6864f', 6);
      A.line(c, [[-36, -110], [13, -150], [49, -157]], '#8c683e', 9);
      A.line(c, [[49, -157], [65, -173]], '#b6864f', 6);
      A.ellipse(c, -6, -139, 26, 18, '#e7c386', -.12, '#76573a', 3);
      A.path(c, [[-49, -150], [-29, -181], [18, -179], [37, -149]], '#6b563c', '#493f34', 4);
      A.line(c, [[-43, -150], [32, -147]], '#d2ac6c', 6);
      A.ellipse(c, 3, -136, 3, 4, '#342e2b');
      A.line(c, [[-21, -38], [-30, -3]], '#554533', 8);
      A.line(c, [[18, -38], [27, -3]], '#554533', 8);
      c.restore();
      break;
    case 'cart': {
      const roll = s.distance * .035 + h.phase;
      const bounce = Math.sin(s.time * 8 + h.phase) * 3;
      A.box(c, x - 63, y - 79 + bounce, 126, 36, 5, '#755039', '#342f2b', 4);
      A.line(c, [[x - 59, y - 72 + bounce], [x - 46, y - 50 + bounce],
        [x + 45, y - 50 + bounce], [x + 59, y - 72 + bounce]], '#bf8b50', 6);
      for (let i = 0; i < 3; i++)
        A.pumpkin(c, x - 31 + i * 31, y - 99 + bounce + Math.sin(s.time * 7 + i) * 3, 24);
      for (const wheelX of [x - 43, x + 43]) {
        A.ellipse(c, wheelX, y - 28, 19, 19, '#49392f', 0, '#bc8a4d', 4);
        c.save();
        c.translate(wheelX, y - 28);
        c.rotate(roll);
        A.line(c, [[-14, 0], [14, 0]], '#e4bd78', 3);
        A.line(c, [[0, -14], [0, 14]], '#e4bd78', 3);
        A.line(c, [[-10, -10], [10, 10]], '#e4bd78', 2);
        A.line(c, [[10, -10], [-10, 10]], '#e4bd78', 2);
        c.restore();
      }
      break;
    }
    case 'pot': {
      const boil = h.active ? Math.sin(t * 18 + h.phase) : 0;
      A.ellipse(c, x, y - 34, 49, 10, '#c19a61', 0, '#514136', 3);
      A.box(c, x - 45, y - 88, 90, 57, 11, '#45474a', '#262f32', 5);
      A.ellipse(c, x, y - 86, 44, 10, h.active ? '#f49b54' : '#807063', 0, '#292e31', 3);
      A.line(c, [[x - 50, y - 75], [x - 66, y - 87], [x - 69, y - 66],
        [x - 48, y - 58]], '#393d3e', 7);
      A.line(c, [[x + 50, y - 75], [x + 66, y - 87], [x + 69, y - 66],
        [x + 48, y - 58]], '#393d3e', 7);
      A.line(c, [[x - 25, y - 29], [x - 31, y - 1]], '#343638', 8);
      A.line(c, [[x + 25, y - 29], [x + 31, y - 1]], '#343638', 8);
      A.ellipse(c, x, y - 95, 51, 8, '#77716b', 0, '#292e31', 4);
      A.ellipse(c, x, y - 102, 15, 5, '#a3a09a', 0, '#393b3b', 2);
      for (let i = 0; i < 4; i++) {
        const rise = (t * 48 + i * 23 + h.phase * 10) % 74;
        const wobble = Math.sin(t * 11 + i * 2) * 5;
        if (h.active)
          A.ellipse(c, x - 30 + i * 20 + wobble, y - 102 - rise - boil * 3, 10 + i % 2 * 3,
            16 + i % 2 * 4, '#f3e9d7cc');
      }
      // Heat shimmer rising off the boiling pot.
      if (h.active) {
        c.save();
        c.globalAlpha = .16;
        for (let i = 0; i < 3; i++) {
          const sx = x - 20 + i * 20 + Math.sin(t * 6 + i * 2) * 5;
          c.beginPath();
          c.ellipse(sx, y - 145, 3.5, 22, Math.sin(t * 5 + i) * .12, 0, Math.PI * 2);
          c.fillStyle = '#ffe9b0';
          c.fill();
        }
        c.restore();
      }
      if (!h.active)
        A.text(c, 'CALM', x, y - 112, 13, '#d4c8aa', 'center', 3);
      break;
    }
    case 'door': {
      const warning = h.stage === 'warning', down = h.stage === 'down';
      const angle = down ? .04 : warning ? -.95 + Math.sin(t * 24) * .06 : -1.43;
      A.box(c, x - 79, y - 173, 158, 175, 9, '#342f33', '#bd9870', 6);
      A.box(c, x - 60, y - 151, 120, 142, 6, '#201f25', '#6c5b53', 4);
      A.ellipse(c, x - 66, y - 8, 13, 13, '#d8ae6d', 0, '#493d36', 3);
      A.ellipse(c, x + 66, y - 8, 13, 13, '#d8ae6d', 0, '#493d36', 3);
      c.save();
      c.translate(x - 68, y - 9);
      c.rotate(angle);
      A.box(c, 0, -13, 142, 25, 5, down ? '#a54737' : '#9a8064', '#302e30', 4);
      A.box(c, 42, -9, 41, 17, 3, down ? '#edbd68' : '#d0b27f', '#483d34', 3);
      A.line(c, [[11, -9], [11, 8]], '#d5b98d', 2);
      c.restore();
      if (warning) {
        A.text(c, 'SLAM!', x, y - 191, 23, '#ff9977', 'center', 4);
        A.line(c, [[x - 36, y - 183], [x - 53, y - 199]], '#ffd274', 4);
        A.line(c, [[x + 35, y - 183], [x + 52, y - 199]], '#ffd274', 4);
      }
      else if (down)
        A.text(c, 'JUMP!', x, y - 123, 18, '#ffcf72', 'center', 4);
      else
        A.text(c, 'OPEN', x, y - 188, 14, '#c8b99f', 'center', 3);
      break;
    }
    case 'crow':
      if (h.state === 'gone')
        break;
      if (h.state === 'perch') {
        // Weathered crow post: a tall trunk with a crossbar to sit on.
        A.line(c, [[x, y], [x, 312]], '#5d4632', 10);
        A.line(c, [[x - 42, 312], [x + 42, 312]], '#5d4632', 8);
        A.crow(c, x, h.cy, t, false);
      }
      else {
        // Ground shadow tracks the dive so the player can time the slide.
        A.ellipse(c, x, GB.C.GROUND + 8, 26, 7, '#00000055');
        A.crow(c, x, h.cy, t, true);
      }
      break;
  }
  if (showLabel && x > 430 && x < 1230) {
    const label = {
      pumpkin: 'JUMP',
      knife: 'SLIDE',
      swing: 'SLIDE',
      oven: 'JUMP',
      vent: 'JUMP',
      gap: 'JUMP',
      ...Object.fromEntries(Object.entries(GB.Level.hazardRules).map(([type, rule]) => [type, rule.telegraph]))
    }[h.type];
    const layout = GB.Layout;
    const cardEdge = layout.DECOY_CARD_X - layout.PROMPT_CARD_GAP;
    const labelX = Math.min(x, cardEdge - layout.PROMPT_HALF_WIDTH);
    A.box(c, labelX - layout.PROMPT_HALF_WIDTH, 619, layout.PROMPT_HALF_WIDTH * 2, 23, 8, '#152d35b0');
    A.text(c, label, labelX, 635, 12, '#eac485', 'center');
  }
};
/** Draw a collectible's glow and its corn, shield, pie or magnet silhouette. */
GB.Art.pickup = function (c, p, s) {
  const x = p.x - s.distance + GB.C.PLAYER_X, y = p.y + Math.sin(s.time * 4 + p.x) * 4;
  const golden = p.type === 'goldenCorn', magnetic = p.type === 'magnet';
  const glow = c.createRadialGradient(x, y, 1, x, y, golden ? 48 : 38);
  glow.addColorStop(0, golden ? '#ffe177bb' : magnetic ? '#91ecea77' : p.type === 'corn' ? '#ffdf7950' :
    '#ade4b750');
  glow.addColorStop(1, golden ? '#ffe17700' : magnetic ? '#91ecea00' : '#ffdf7900');
  c.fillStyle = glow;
  c.fillRect(x - 48, y - 48, 96, 96);
  if (p.type === 'corn')
    this.corn(c, x, y, .7);
  if (golden) {
    c.save();
    c.translate(x, y);
    c.rotate(-.45);
    this.ellipse(c, 0, 0, 14, 26, '#ffd34d', 0, '#fff1a1', 3);
    for (let i = -2; i <= 2; i++)
      this.line(c, [[i * 4, -17], [i * 4, 17]], '#fff0a8', 1.5);
    this.path(c, [[-9, 16], [-21, 30], [-4, 24], [2, 15]], '#69a66b', '#3e704b', 2);
    c.restore();
    for (let i = 0; i < 3; i++) {
      const angle = s.time * 2 + i * Math.PI * 2 / 3;
      this.text(c, '✦', x + Math.cos(angle) * 30, y + Math.sin(angle) * 28, 15, '#fff2a6', 'center', 2);
    }
  }
  if (magnetic) {
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(s.time * 3 + p.x) * .12);
    this.line(c, [[-19, -14], [-19, 8], [-10, 18], [10, 18], [19, 8], [19, -14]], '#d7f3ee', 9);
    this.line(c, [[-19, -14], [-19, -3]], '#e45f54', 10);
    this.line(c, [[19, -14], [19, -3]], '#518bd3', 10);
    this.box(c, -26, -21, 14, 12, 3, '#f3d4a2', '#4d5760', 2);
    this.box(c, 12, -21, 14, 12, 3, '#f3d4a2', '#4d5760', 2);
    c.restore();
  }
  if (p.type === 'shield') {
    this.pumpkin(c, x, y, 22);
    this.ellipse(c, x, y, 31, 31, '#b9ffbf10', 0, '#b9e6ae', 2);
    this.text(c, '+', x, y + 7, 22, '#fff6c6', 'center', 2);
  }
  if (p.type === 'pie') {
    this.ellipse(c, x, y + 7, 27, 9, '#e6dbc3', 0, '#42606a', 2);
    this.path(c, [[x - 23, y + 4], [x - 19, y - 9], [x + 20, y - 9], [x + 24, y + 4]], '#cb763a', '#f7c874', 3);
    for (let i = 0; i < 4; i++)
      this.line(c, [[x - 19 + i * 10, y - 8], [x - 10 + i * 10, y + 2]], '#efc780', 3);
    this.text(c, '»', x, y - 15, 23, '#ffdb78', 'center', 3);
  }
};
/** Paint action fragments or softly fading weather, with a distinct silhouette for each kind. */
GB.Art.particle = function (c, p) {
  c.globalAlpha = GB.clamp(p.life / p.max, 0, 1);
  if (p.ambient)
    c.globalAlpha *= Math.min(1, (p.max - p.life) * 2) * (p.kind === 'mote' ? .45 : .8);
  if (p.kind === 'text') {
    this.text(c, p.label, p.x, p.y, p.size || 25, p.color, 'center', 4);
  }
  else {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    if (p.kind === 'leaf') {
      c.scale(Math.cos(p.rot) * .5 + .65, 1);
      this.path(c, [[-p.size, 0], [-2, -5], [p.size, 0], [0, 5]], p.color);
      this.line(c, [[-p.size, 0], [p.size, 0]], '#8c5a39', 1);
    }
    else if (p.kind === 'mote' || p.kind === 'firefly') {
      if (p.kind === 'firefly') {
        const glow = c.createRadialGradient(0, 0, 0, 0, 0, 13);
        glow.addColorStop(0, '#ffcf6755');
        glow.addColorStop(1, '#ffcf6700');
        this.ellipse(c, 0, 0, 13, 13, glow);
      }
      this.ellipse(c, 0, 0, p.size, p.size, p.color);
    }
    else if (p.kind === 'feather') {
      this.ellipse(c, 0, 0, 4, 12, p.color, .3);
      this.line(c, [[0, -8], [0, 10]], '#ffefbc', 1);
    }
    else if (p.kind === 'ribbon') {
      this.ellipse(c, 0, 0, p.size, p.size * .45, p.color, .3);
    }
    else
      this.box(c, -p.size / 2, -p.size / 2, p.size, p.kind === 'dust' ? p.size : p.size * .5, 2, p.color);
    c.restore();
  }
  c.globalAlpha = 1;
};
/** Draw time-driven horizontal streaks behind a pie-powered turkey before its silhouette. */
GB.Art.boostTrail = function (c, s) {
  if (s.player.boost <= 0)
    return;
  c.save();
  for (let i = 0; i < 9; i++) {
    const phase = (s.time * 3 + i * .173) % 1;
    const x = GB.C.PLAYER_X - 65 - phase * 180;
    const y = s.player.y - 22 - (i % 5) * 17;
    c.globalAlpha = (1 - phase) * .6;
    this.line(c, [[x - 24 - i % 3 * 10, y], [x, y]], i % 2 ? '#fff1b1' : '#aee9dc', 3);
  }
  c.restore();
};
/** Rainbow ribbon behind the turkey and fast speed lines while Frenzy is active. */
GB.Art.frenzyTrail = function (c, s) {
  const colors = ['#ff5f6d', '#ffc371', '#f9f871', '#7CFC98', '#6a8dff', '#c86bfa'];
  c.save();
  for (let i = 0; i < 9; i++) {
    const phase = (s.time * 3 + i * .173) % 1;
    const x = GB.C.PLAYER_X - 65 - phase * 180;
    const y = s.player.y - 22 - (i % 5) * 17;
    c.globalAlpha = (1 - phase) * .75;
    this.line(c, [[x - 24 - i % 3 * 10, y], [x, y]], colors[i % colors.length], 4);
  }
  for (let i = 0; i < 6; i++) {
    const y = 180 + ((i * 97 + s.time * 900) % 420);
    const x = 1340 - ((i * 211 + s.time * 1400) % 1400);
    c.globalAlpha = .3;
    this.line(c, [[x, y], [x + 90 + i * 12, y]], '#ffffff', 2);
  }
  c.restore();
};
/** Slanted deterministic rain and the branching lightning bolt of the kitchen storm. */
GB.Art.storm = function (c, s) {
  if (s.biome !== 2)
    return;
  const A = this;
  c.save();
  c.globalAlpha = .28;
  c.strokeStyle = '#cfe4ff';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 70; i++) {
    const x = (i * 131 + s.time * 420) % 1360 - 40;
    const y = (i * 197 + s.time * 640) % 760 - 20;
    c.moveTo(x, y);
    c.lineTo(x - 14, y + 26);
  }
  c.stroke();
  c.restore();
  if (s.lightning) {
    const bolt = s.lightning;
    const start = bolt.points[bolt.branchAt];
    const drawBolt = (sx, sy, pts, width, color) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(sx, sy);
      pts.forEach(p => c.lineTo(bolt.x + p[0], p[1]));
      c.stroke();
    };
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    drawBolt(bolt.x, 0, bolt.points, 10, '#fff6c055');
    drawBolt(bolt.x + start[0], start[1], bolt.branch, 6, '#fff6c055');
    drawBolt(bolt.x, 0, bolt.points, 3.5, '#fffbe8');
    drawBolt(bolt.x + start[0], start[1], bolt.branch, 2, '#fffbe8');
    c.restore();
  }
};
