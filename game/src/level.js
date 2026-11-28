// Seeded obstacle phrases with generous recovery windows and three narrative biomes.
'use strict';
GB.Level = {
    names: ['THE BARNYARD', 'PUMPKIN PATCH', 'THE LAST SUPPER'],
    subtitles: ['A very bad day to be delicious.', 'Orange you glad you kept running?', 'Out of the frying pan. Past the oven.'],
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
            const choices = biome === 0 ? ['pumpkin', 'knife', 'gap', 'oven'] : biome === 1 ? ['pumpkin', 'gap', 'swing', 'vent', 'knife'] : ['oven', 'knife', 'vent', 'swing', 'gap', 'pumpkin'];
            const type = choices[Math.floor(rand() * choices.length)], h = GB.Entities.hazard(type, x, rand() * 6.28);
            hazards.push(h);
            for (let i = 0; i < 4; i++)
                pickups.push(GB.Entities.pickup('corn', x - 180 + i * 95, type === 'knife' || type === 'swing' ? 550 : 420 - Math.sin(i / 3 * Math.PI) * 30));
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
        return { hazards, pickups };
    },
    /** Short set-pieces also refill one feather and clear the farmer's pressure. */
    checkpoint(s, next) { s.biome = next; s.lives = Math.min(GB.C.MAX_LIVES, s.lives + 1); s.farmer.stun = next === 1 ? 3.5 : 2; s.farmer.trip = next === 1 ? 3.5 : 0; s.farmer.gap = 275; s.banner = 4; s.event = next === 1 ? 'BUCKET: 1  ·  FARMER: 0' : 'OVEN DOOR OPEN. DIGNITY CLOSED.'; s.eventTime = 4; s.shake = next === 1 ? 5 : 11; s.audio.sfx(next === 1 ? 'gobble' : 'oven'); GB.Particles.popup(s, 650, 315, next === 1 ? 'A CLEAN GETAWAY!' : 'KITCHEN NIGHTMARE', GB.P.gold, 34); }
};
