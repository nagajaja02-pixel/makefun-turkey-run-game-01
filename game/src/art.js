// Procedural storybook scenery, parallax architecture, props and shared vector primitives.
'use strict';
const HUD_DECOY_CARD_LEFT = 990;
const HAZARD_PROMPT_HALF_WIDTH = 35;
const HAZARD_PROMPT_CARD_GAP = 10;
GB.Art = {
    /** Draw a rounded path, optionally filling and outlining it. */
    box(c, x, y, w, h, r, fill, stroke, lw = 2) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) {
        c.fillStyle = fill;
        c.fill();
    } if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = lw;
        c.stroke();
    } },
    /** Draw a filled, optionally outlined ellipse. */
    ellipse(c, x, y, rx, ry, fill, rot = 0, stroke = null, lw = 2) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = lw;
        c.stroke();
    } },
    /** Draw a closed polygon from local points. */
    path(c, pts, fill, stroke = null, lw = 2) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); if (fill) {
        c.fillStyle = fill;
        c.fill();
    } if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = lw;
        c.stroke();
    } },
    /** Draw a rounded polyline. */
    line(c, pts, color, width = 3) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); },
    /** Bold local system lettering with an optional dark keyline. */
    text(c, s, x, y, size = 24, color = GB.P.cream, align = 'left', outline = 0) { c.save(); c.font = `900 ${size}px "Trebuchet MS", system-ui, sans-serif`; c.textAlign = align; c.textBaseline = 'alphabetic'; if (outline) {
        c.strokeStyle = GB.P.ink;
        c.lineWidth = outline;
        c.lineJoin = 'round';
        c.strokeText(s, x, y);
    } c.fillStyle = color; c.fillText(s, x, y); c.restore(); },
    /** Paint a biome-specific vertical sky gradient. */
    sky(c, biome) { const g = c.createLinearGradient(0, 0, 0, 610); const colors = [['#36595b', '#edac75', '#ffe0a1'], ['#685576', '#ec9360', '#ffe5a3'], ['#233d51', '#d17660', '#f8c174']][biome]; g.addColorStop(0, colors[0]); g.addColorStop(.56, colors[1]); g.addColorStop(1, colors[2]); c.fillStyle = g; c.fillRect(0, 0, 1280, 720); },
    /** Scenery uses three independently scrolling depths. */
    background(c, s) {
        const b = s.biome, t = s.time, d = s.distance;
        this.sky(c, b);
        const sunX = b === 2 ? 1045 : 945;
        const halo = c.createRadialGradient(sunX, 250, 10, sunX, 250, 290);
        halo.addColorStop(0, '#ffe5a770');
        halo.addColorStop(1, '#ffe5a700');
        c.fillStyle = halo;
        c.fillRect(0, 0, 1280, 580);
        this.ellipse(c, sunX, 250, 73, 73, '#ffe5a2');
        c.save();
        c.globalAlpha = .15;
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
                c.fillStyle = k ? '#6a7c60' : '#8e9b7b';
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
            this.tree(c, x, 460, .75 + (i % 2) * .15, b);
        }
        const off = (d * .32) % 1800;
        if (b === 0) {
            for (let i = -1; i < 2; i++) {
                this.barn(c, i * 1800 + 640 - off, 460, 1);
                this.silo(c, i * 1800 + 1080 - off, 470);
            }
        }
        else if (b === 1) {
            for (let i = -1; i < 6; i++)
                this.pumpkin(c, i * 290 - (d * .28) % 290, 506, 43);
            this.windmill(c, 970 - off * .25, 410);
        }
        else {
            for (let i = -1; i < 2; i++) {
                const hx = i * 1800 + 600 - off;
                this.house(c, hx, 490);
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
            this.box(c, x, 490, 12, 90, 3, '#765a40');
            this.path(c, [[x, 490], [x + 6, 478], [x + 12, 490]], '#765a40');
        }
        this.box(c, 0, 513, 1280, 9, 0, '#a88150');
        this.box(c, 0, 550, 1280, 8, 0, '#86623e');
        const ground = c.createLinearGradient(0, 574, 0, 720);
        ground.addColorStop(0, '#a96b3c');
        ground.addColorStop(.1, '#563f32');
        ground.addColorStop(1, '#263237');
        c.fillStyle = ground;
        c.fillRect(0, 583, 1280, 137);
        c.fillStyle = '#edb05d';
        c.fillRect(0, 580, 1280, 7);
        for (let i = 0; i < 70; i++) {
            const x = (i * 79.7 - d * .95) % 1320;
            this.line(c, [[x, 598 + (i % 7) * 13], [x + 9, 596 + (i % 7) * 13]], i % 3 ? '#8e6841' : '#c58e4b', 2);
        }
        // Foreground tuft silhouettes frame the playable lane.
        for (let i = -1; i < 12; i++) {
            const x = i * 137 - (d * 1.16) % 137;
            this.path(c, [[x, 720], [x + 9, 676], [x + 18, 704], [x + 31, 661], [x + 33, 709], [x + 53, 689], [x + 42, 720]], '#152e30');
        }
        for (let i = 0; i < 10; i++) {
            const x = (i * 173 + t * 18) % 1350 - 30, y = 225 + (i * 71) % 300 + Math.sin(t + i) * 13;
            c.save();
            c.translate(x, y);
            c.rotate(t * .2 + i);
            this.ellipse(c, 0, 0, 7, 3, i % 2 ? '#ffc778' : '#c67942', .3);
            c.restore();
        }
    },
    /** Draw one autumn canopy and branching trunk. */
    tree(c, x, y, k, b) { c.save(); c.translate(x, y); c.scale(k, k); this.path(c, [[-13, 90], [-8, -100], [10, -110], [20, 90]], '#624f41'); this.line(c, [[0, 0], [-58, -80]], '#624f41', 12); this.line(c, [[5, -25], [66, -107]], '#624f41', 10); ['#9e5d43', '#bd7242', '#ce9650'].forEach((co, i) => { this.ellipse(c, -48 + i * 44, -112 - (i % 2) * 43, 66, 60, co); }); c.restore(); },
    /** Draw the original Gobblebrook barn landmark. */
    barn(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); this.box(c, -155, -150, 310, 220, 3, '#ae5243', '#643e35', 4); for (let i = -140; i < 155; i += 24)
        this.line(c, [[i, -145], [i, 68]], '#ca7055', 2); this.path(c, [[-180, -150], [-100, -240], [70, -240], [180, -150]], '#344649', '#f2c98a', 7); this.path(c, [[-180, -150], [-100, -240], [70, -240], [180, -150], [162, -135], [-163, -135]], '#344649'); this.box(c, -73, -58, 146, 127, 2, '#583e37', '#edba80', 6); this.line(c, [[-65, -52], [65, 64]], '#d99c68', 6); this.line(c, [[65, -52], [-65, 64]], '#d99c68', 6); this.box(c, -33, -140, 66, 54, 2, '#f2c98a'); this.box(c, -25, -132, 50, 38, 0, '#394848'); this.line(c, [[0, -130], [0, -94]], '#eec38a', 4); this.text(c, 'GOBBLEBROOK', 0, -184, 15, '#ffe0a3', 'center'); c.restore(); },
    /** Draw the farm silo with metal bands. */
    silo(c, x, y) { this.box(c, x, -20 + y, 94, 120, 8, '#8a9a8b', '#526b65', 3); this.box(c, x, y - 168, 94, 180, 5, '#a5ad94', '#526b65', 3); this.ellipse(c, x + 47, y - 165, 47, 25, '#657c75'); for (let i = 0; i < 5; i++)
        this.line(c, [[x, y - 130 + i * 34], [x + 94, y - 130 + i * 34]], '#748a7c', 3); },
    /** Draw a distant four-sailed field windmill. */
    windmill(c, x, y) { this.path(c, [[x - 25, y + 105], [x - 10, y - 90], [x + 20, y - 90], [x + 42, y + 105]], '#8b6e53'); for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + .45;
        c.save();
        c.translate(x + 4, y - 90);
        c.rotate(a);
        this.path(c, [[0, -8], [105, -23], [105, 10], [0, 6]], '#e7c991', '#6d6050', 3);
        c.restore();
    } this.ellipse(c, x + 4, y - 90, 13, 13, '#5c685b'); },
    /** Draw the farmhouse kitchen facade. */
    house(c, x, y) { this.box(c, x - 200, y - 260, 450, 300, 0, '#ccaa73', '#7f725e', 4); for (let i = 0; i < 14; i++)
        this.line(c, [[x - 196, y - 250 + i * 21], [x + 247, y - 250 + i * 21]], '#b49464', 2); this.path(c, [[x - 245, y - 255], [x + 10, y - 390], [x + 300, y - 255]], '#344b50', '#efc983', 7); for (let i = 0; i < 3; i++) {
        this.box(c, x - 140 + i * 135, y - 200, 75, 100, 3, '#f4d093', '#7a6651', 6);
        this.box(c, x - 132 + i * 135, y - 191, 59, 81, 2, '#597b7d');
        this.line(c, [[x - 103 + i * 135, y - 190], [x - 103 + i * 135, y - 111]], '#e4c28c', 4);
        this.line(c, [[x - 130 + i * 135, y - 150], [x - 75 + i * 135, y - 150]], '#e4c28c', 4);
    } this.box(c, x + 130, y - 375, 55, 106, 2, '#985941'); this.text(c, 'THE LAST SUPPER', x + 30, y - 217, 19, '#564c3c', 'center'); },
    /** Draw a ribbed pumpkin with a curled stem. */
    pumpkin(c, x, y, r = 30) { this.ellipse(c, x, y + 5, r + 5, r * .85, '#7b442e', 0, '#633c2c', 3); for (let i = -1; i <= 1; i++)
        this.ellipse(c, x + i * r * .4, y, r * .5, r * .82, ['#c9632e', '#f39b3c', '#db792f'][i + 1], 0, '#b7602e', 2); this.path(c, [[x - 5, y - r * .75], [x - 9, y - r - 12], [x + 1, y - r - 17], [x + 6, y - r * .74]], '#62754b'); this.line(c, [[x + 2, y - r - 10], [x + 22, y - r - 15], [x + 26, y - r - 5]], '#62754b', 4); },
    /** Draw a kernel-patterned cob in its husk. */
    corn(c, x, y, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); this.ellipse(c, 0, 0, 12, 24, '#ffd363', .4, '#9d662e', 2); for (let i = -1; i <= 1; i++)
        for (let j = 0; j < 5; j++)
            this.ellipse(c, i * 6, -14 + j * 7, 2, 2.3, '#eb9b32'); this.path(c, [[-2, 20], [-22, 2], [-19, 27], [0, 32], [17, 14]], '#759c57', '#355c42', 2); c.restore(); },
    /** Draw an outlined carving blade and riveted handle. */
    knife(c, x, y, angle = 0) { c.save(); c.translate(x, y); c.rotate(angle); this.box(c, -62, -9, 49, 18, 5, '#6c4033', '#291f27', 3); for (let i = 0; i < 2; i++)
        this.ellipse(c, -48 + i * 21, 0, 2.5, 2.5, '#efb96e'); this.path(c, [[-12, -12], [65, -12], [52, 12], [18, 20], [-12, 13]], '#dce7df', '#314c55', 3); this.path(c, [[-7, -8], [57, -8], [20, 0], [-7, 0]], '#fff9d8'); this.line(c, [[0, 13], [41, 10]], '#89a5a5', 2); c.restore(); },
    /** Roaring ovens include their own animated flame silhouette and warm light pool. */
    oven(c, x, y, t, active = true, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); if (active) {
        const glow = c.createRadialGradient(0, -65, 10, 0, -65, 190);
        glow.addColorStop(0, '#ffc04e70');
        glow.addColorStop(1, '#ff6a2000');
        c.fillStyle = glow;
        c.fillRect(-200, -260, 400, 320);
    } this.ellipse(c, 0, 10, 94, 17, '#17282e60'); this.box(c, -76, -135, 152, 140, 14, '#31494e', '#102b34', 5); this.box(c, -82, -142, 164, 26, 5, '#657572', '#20373f', 4); for (let i = -1; i < 2; i++) {
        this.ellipse(c, i * 49, -129, 6, 6, '#f0c478');
    } this.box(c, -62, -105, 124, 94, 8, active ? '#f39132' : '#332c2c', '#a9a58a', 5); this.box(c, -50, -94, 100, 70, 7, active ? '#8e3729' : '#302c2a'); if (active) {
        for (let i = 0; i < 7; i++) {
            const px = -43 + i * 14, h = 30 + 22 * (.5 + .5 * Math.sin(t * 10 + i * 2));
            this.path(c, [[px, -26], [px - 8, -42], [px + 2, -42 - h], [px + 10, -44], [px + 15, -26]], i % 2 ? '#ffe58a' : '#ffad3c');
        }
        for (let i = 0; i < 4; i++) {
            const h = 40 + (Math.sin(t * 13 + i) * .5 + .5) * 60;
            this.path(c, [[-60 + i * 37, -143], [-68 + i * 37, -166], [-45 + i * 37, -143 - h], [-40 + i * 37, -165], [-29 + i * 37, -143]], i % 2 ? '#ffbd4f' : '#f57732');
        }
    } this.box(c, -37, -15, 74, 9, 4, '#d8c995', '#1c343d', 2); this.text(c, 'HOT!', 0, -70, 19, '#fff2b4', 'center', 2); c.restore(); },
    /** Draw the open freedom gate and its roof sign. */
    gate(c, x) { this.box(c, x - 135, 300, 20, 285, 5, '#f4d391', '#6b644c', 4); this.box(c, x + 115, 300, 20, 285, 5, '#f4d391', '#6b644c', 4); this.path(c, [[x - 158, 300], [x, 211], [x + 158, 300]], '#315c55', '#efcf90', 8); this.text(c, 'FREEDOM', x, 282, 29, '#fff0bb', 'center'); for (let j = 0; j < 2; j++) {
        c.save();
        c.translate(x + (j ? 115 : -115), 500);
        c.rotate(j ? -.5 : .5);
        this.box(c, j ? -90 : 0, -120, 90, 175, 4, '#e3c58c', '#5f6950', 4);
        for (let i = 1; i < 4; i++)
            this.line(c, [[j ? -90 : 0, -120 + i * 43], [j ? 0 : 90, -120 + i * 43]], '#7e805b', 3);
        c.restore();
    } },
    /** Darken scene edges while preserving the central action. */
    vignette(c) { const g = c.createRadialGradient(640, 330, 260, 640, 330, 760); g.addColorStop(0, '#0c202600'); g.addColorStop(1, '#0a202c80'); c.fillStyle = g; c.fillRect(0, 0, 1280, 720); }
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
    c.scale(duck ? 1.18 : 1 + (pose.squash || 0) * .7, duck ? .55 : 1 + (air ? -.04 : step * .035) - (pose.squash || 0));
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
    c.restore();
};
/** Farmer Bramble's net and fork telegraph the chasing silhouette. */
GB.Art.farmer = function (c, x, y, t, stunned = false, lunge = 0, k = 1, trip = 0) {
    const A = this;
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.rotate(lunge * .08 + (trip > 0 ? .7 * Math.min(1, trip) : 0));
    const step = Math.sin(t * 14);
    A.ellipse(c, 0, 5, 44, 9, '#102a3260');
    A.line(c, [[-15, -42], [-25 + step * 14, -5], [-10 + step * 20, -3]], '#263c48', 15);
    A.line(c, [[16, -42], [26 - step * 14, -5], [42 - step * 20, -3]], '#263c48', 15);
    A.box(c, -36, -97, 71, 68, 13, '#487b76', '#203a40', 4);
    A.path(c, [[-28, -95], [-17, -95], [-13, -65], [17, -65], [22, -95], [32, -95], [33, -35], [-31, -35]], '#294d5a', '#1b343e', 3);
    A.box(c, -10, -66, 26, 24, 3, '#54818a');
    A.ellipse(c, 3, -120, 27, 31, '#efb879', .1, '#724a35', 3);
    A.ellipse(c, 28, -113, 12, 8, '#e59a69');
    A.ellipse(c, 19, -124, 4, 5, '#213b40');
    A.ellipse(c, 0, -124, 4, 5, '#213b40');
    A.line(c, [[-7, -136], [6, -131]], '#6a4434', 4);
    A.line(c, [[14, -133], [26, -139]], '#6a4434', 4);
    A.ellipse(c, 13, -106, 12, 7, '#784533');
    A.ellipse(c, 5, -109, 10, 5, '#8a583b', -.2);
    A.ellipse(c, 22, -109, 10, 5, '#8a583b', .2);
    A.box(c, -31, -156, 57, 24, 5, '#b77f45', '#604c35', 3);
    A.ellipse(c, -2, -136, 49, 8, '#d5aa66', 0, '#604c35', 3);
    A.box(c, -28, -144, 53, 9, 0, '#6c5140');
    A.line(c, [[-29, -86], [-57, -109], [-46, -131]], '#c17b52', 12);
    A.line(c, [[32, -86], [55, -110], [80, -111]], '#efb879', 13);
    A.line(c, [[77, -107], [112, -235]], '#c8a16a', 6);
    c.save();
    c.translate(115, -239);
    c.rotate(.35);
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
    A.line(c, [[-50, -129], [-78, -231]], '#bba578', 5);
    for (let i = 0; i < 3; i++)
        A.line(c, [[-78, -231], [-92 + i * 13, -252], [-94 + i * 13, -268]], '#d4d4b7', 3);
    if (stunned) {
        for (let i = 0; i < 3; i++) {
            const a = t * 3 + i * 2.1;
            A.text(c, '✦', Math.cos(a) * 38, -182 + Math.sin(a) * 11, 25, '#ffdf70', 'center', 2);
        }
        A.text(c, '?!', 0, -195, 23, '#ffe3a5', 'center', 3);
    }
    c.restore();
};
/** Render the real hazard's telegraph and active shape. */
GB.Art.hazard = function (c, h, s) {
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
                    A.path(c, [[x - 37 + i * 15, y], [x - 44 + i * 15, y - 20], [x - 30 + i * 15, y - 70 - z], [x - 23 + i * 15, y]], i % 2 ? '#ffdf73' : '#f38535');
                }
            else {
                A.text(c, '↑ HEAT ↑', x, y - 24, 16, '#ffe7ac', 'center', 3);
            }
            break;
        case 'gap':
            A.box(c, x - 65, y - 2, 130, 80, 5, '#142c32');
            A.path(c, [[x - 67, y - 1], [x - 45, y + 14], [x - 30, y], [x + 23, y + 7], [x + 42, y], [x + 67, y + 10]], '#171f25');
            A.line(c, [[x - 70, y], [x - 70, y - 43]], '#eac58c', 6);
            A.line(c, [[x + 70, y], [x + 70, y - 43]], '#eac58c', 6);
            A.text(c, 'GAP', x, y + 49, 18, '#d39c61', 'center');
            break;
    }
    if (x > 580 && x < 1230) {
        const label = { pumpkin: 'JUMP', knife: 'SLIDE', swing: 'SLIDE', oven: 'JUMP', vent: 'JUMP', gap: 'JUMP' }[h.type];
        const overlapsDecoyCard = x + HAZARD_PROMPT_HALF_WIDTH > HUD_DECOY_CARD_LEFT - HAZARD_PROMPT_CARD_GAP;
        const labelX = overlapsDecoyCard ? HUD_DECOY_CARD_LEFT - HAZARD_PROMPT_HALF_WIDTH - HAZARD_PROMPT_CARD_GAP : x;
        A.box(c, labelX - HAZARD_PROMPT_HALF_WIDTH, 619, HAZARD_PROMPT_HALF_WIDTH * 2, 23, 8, '#152d35b0');
        A.text(c, label, labelX, 635, 12, '#eac485', 'center');
    }
};
GB.Art.pickup = function (c, p, s) { const x = p.x - s.distance + GB.C.PLAYER_X, y = p.y + Math.sin(s.time * 4 + p.x) * 4; const glow = c.createRadialGradient(x, y, 1, x, y, 36); glow.addColorStop(0, p.type === 'corn' ? '#ffdf7950' : '#ade4b750'); glow.addColorStop(1, '#ffdf7900'); c.fillStyle = glow; c.fillRect(x - 36, y - 36, 72, 72); if (p.type === 'corn')
    this.corn(c, x, y, .7); if (p.type === 'shield') {
    this.pumpkin(c, x, y, 22);
    this.ellipse(c, x, y, 31, 31, '#b9ffbf10', 0, '#b9e6ae', 2);
    this.text(c, '+', x, y + 7, 22, '#fff6c6', 'center', 2);
} if (p.type === 'pie') {
    this.ellipse(c, x, y + 7, 27, 9, '#e6dbc3', 0, '#42606a', 2);
    this.path(c, [[x - 23, y + 4], [x - 19, y - 9], [x + 20, y - 9], [x + 24, y + 4]], '#cb763a', '#f7c874', 3);
    for (let i = 0; i < 4; i++)
        this.line(c, [[x - 19 + i * 10, y - 8], [x - 10 + i * 10, y + 2]], '#efc780', 3);
    this.text(c, '»', x, y - 15, 23, '#ffdb78', 'center', 3);
} };
GB.Art.particle = function (c, p) { c.globalAlpha = GB.clamp(p.life / p.max, 0, 1); if (p.kind === 'text') {
    this.text(c, p.label, p.x, p.y, p.size || 25, p.color, 'center', 4);
}
else {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    if (p.kind === 'feather') {
        this.ellipse(c, 0, 0, 4, 12, p.color, .3);
        this.line(c, [[0, -8], [0, 10]], '#ffefbc', 1);
    }
    else
        this.box(c, -p.size / 2, -p.size / 2, p.size, p.kind === 'dust' ? p.size : p.size * .5, 2, p.color);
    c.restore();
} c.globalAlpha = 1; };
