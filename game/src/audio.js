// Entirely synthesized effects and a light banjo/bass barn-folk sequencer.
'use strict';
GB.Audio = class BarnAudio {
    /** Initialize the silent sequencer before audio is unlocked. */
    constructor() { this.ctx = null; this.muted = false; this.note = 0; this.next = 0; this.playing = false; }
    /** Unlock audio only after a trusted interaction. */
    start() { if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.ctx.createGain();
        this.master.gain.value = .22;
        this.master.connect(this.ctx.destination);
    } if (this.ctx.state === 'suspended')
        this.ctx.resume(); }
    /** Smoothly mute or restore the master audio bus. */
    toggle() { this.muted = !this.muted; if (this.master)
        this.master.gain.setTargetAtTime(this.muted ? 0 : .22, this.ctx.currentTime, .03); }
    /** Synthesize one enveloped pitched note. */
    tone(f, d = .12, type = 'triangle', volume = .3, delay = 0, bend = 1) { if (!this.ctx)
        return; const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(25, f * bend), t + d); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(volume, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + .02); }
    /** Create a short filtered noise burst. */
    noise(d = .2, volume = .3) { if (!this.ctx)
        return; const n = this.ctx.sampleRate * d, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), data = b.getChannelData(0); for (let i = 0; i < n; i++)
        data[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 1300; g.gain.value = volume; s.connect(f); f.connect(g); g.connect(this.master); s.start(); }
    /** Play a named, short feedback sound. */
    sfx(name) { switch (name) {
        case 'jump':
            this.tone(220, .16, 'triangle', .55, 0, 2.3);
            break;
        case 'flap':
            this.noise(.12, .28);
            this.tone(330, .13, 'sine', .22, 0, .6);
            break;
        case 'corn':
            this.tone(880, .1, 'triangle', .25);
            this.tone(1320, .12, 'triangle', .2, .07);
            break;
        case 'knife':
            this.noise(.15, .2);
            break;
        case 'oven':
            this.noise(.5, .55);
            this.tone(70, .45, 'sawtooth', .15, 0, .5);
            break;
        case 'gobble':
            for (let i = 0; i < 4; i++)
                this.tone(210 - i * 21, .09, 'triangle', .45, i * .085, .7);
            break;
        case 'hit':
            this.noise(.18, .4);
            this.tone(160, .25, 'square', .17, 0, .3);
            break;
        case 'decoy':
            this.tone(620, .2, 'sine', .35, 0, .35);
            break;
        case 'win':
            [392, 494, 587, 784, 988, 1174, 1568].forEach((f, i) => this.tone(f, .3, 'triangle', .4, i * .13));
            break;
        case 'caught':
            [330, 294, 220, 147].forEach((f, i) => this.tone(f, .3, 'triangle', .4, i * .2));
            break;
    } }
    /** Schedule music ahead using audio time, avoiding timer drift. */
    update(active) { if (!this.ctx)
        return; const t = this.ctx.currentTime; if (!active) {
        this.next = t;
        return;
    } if (this.next < t)
        this.next = t; const melody = [0, 4, 7, 12, 7, 4, 2, 7, 0, 4, 9, 12, 9, 7, 4, 2, 5, 9, 12, 14, 12, 9, 7, 4, 7, 11, 14, 12, 11, 7, 2, 4]; while (this.next < t + .12) {
        const delay = this.next - t, n = this.note++ % 32, f = 196 * 2 ** (melody[n] / 12);
        this.tone(f, .13, 'triangle', .16, delay);
        this.tone(f * 2, .05, 'sine', .07, delay);
        if (n % 4 === 0)
            this.tone(n < 16 ? 98 : n < 24 ? 131 : 147, .24, 'triangle', .2, delay);
        if (n % 2 === 1)
            this.tone(70, .04, 'square', .025, delay);
        this.next += .205;
    } }
};
