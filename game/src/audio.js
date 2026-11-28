// Entirely synthesized effects and a light banjo/bass barn-folk sequencer.
'use strict';
GB.Audio = class BarnAudio {
  /** Initialize the silent sequencer before audio is unlocked. */
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.note = 0;
    this.next = 0;
    this.intense = false;
    this.music = null;
  }
  /** Unlock audio only after a trusted interaction. */
  start() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = .22;
      this.master.connect(this.ctx.destination);
      this.music = this.ctx.createGain();
      this.music.gain.value = GB.C.MUSIC_NORMAL_GAIN;
      this.music.connect(this.master);
    }
    if (this.ctx.state === 'suspended')
      this.ctx.resume();
  }
  /** Smoothly mute or restore the master audio bus. */
  toggle() {
    this.muted = !this.muted;
    if (this.master)
      this.master.gain.setTargetAtTime(this.muted ? 0 : .22, this.ctx.currentTime, .03);
  }
  /** Raise or relax the music when the farmer closes in or is stunned. */
  setIntensity(intense) {
    if (this.intense === intense)
      return;
    this.intense = intense;
    if (this.music)
      this.music.gain.setTargetAtTime(intense ? GB.C.MUSIC_INTENSE_GAIN : GB.C.MUSIC_NORMAL_GAIN,
        this.ctx.currentTime, .25);
  }
  /** Synthesize one enveloped pitched note. */
  tone(f, d = .12, type = 'triangle', volume = .3, delay = 0, bend = 1, bus = null) {
    if (!this.ctx)
      return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(25, f * bend), t + d);
    g.gain.setValueAtTime(.001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + .008);
    g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g);
    g.connect(bus || this.master);
    o.start(t);
    o.stop(t + d + .02);
  }
  /** Create a short filtered noise burst. */
  noise(d = .2, volume = .3, delay = 0) {
    if (!this.ctx)
      return;
    const n = this.ctx.sampleRate * d, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), data = b.getChannelData(0);
    for (let i = 0; i < n; i++)
      data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = b;
    f.type = 'lowpass';
    f.frequency.value = 1300;
    g.gain.value = volume;
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(this.ctx.currentTime + delay);
  }
  /** Play a named, short feedback sound. */
  sfx(name) {
    switch (name) {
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
      case 'scarecrow':
        this.noise(.28, .3);
        this.tone(140, .3, 'sawtooth', .12, 0, .6);
        this.tone(190, .22, 'triangle', .18, .1, 1.4);
        break;
      case 'cart':
        this.noise(.4, .25);
        this.tone(95, .35, 'sawtooth', .16, 0, 1.6);
        this.tone(65, .3, 'triangle', .2, .12, .8);
        break;
      case 'pot':
        for (let i = 0; i < 5; i++)
          this.tone(300 + Math.random() * 420, .07, 'sine', .2, i * .07, 1.5);
        this.noise(.3, .18);
        break;
      case 'door':
        this.tone(60, .3, 'square', .4, 0, .4);
        this.noise(.22, .45);
        this.tone(1200, .12, 'square', .12, .02, .5);
        break;
      case 'magnet':
        this.tone(180, .35, 'sine', .3, 0, 4.5);
        this.tone(540, .2, 'triangle', .18, .1, 2);
        break;
      case 'goldenCorn':
        [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, .18, 'sine', .22, i * .06));
        break;
      case 'bucket':
        this.tone(700, .1, 'square', .25, 0, .4);
        this.tone(420, .14, 'square', .22, .09, .6);
        this.noise(.2, .3);
        break;
      case 'wheelbarrow':
        for (let i = 0; i < 4; i++) {
          this.tone(80, .12, 'square', .25, i * .11, .9);
          this.noise(.08, .18, i * .11);
        }
        break;
      case 'finale':
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, .28, 'triangle', .35, i * .1));
        break;
      case 'win':
        [392, 494, 587, 784, 988, 1174, 1568].forEach((f, i) => this.tone(f, .3, 'triangle', .4, i * .13));
        break;
      case 'caught':
        [330, 294, 220, 147].forEach((f, i) => this.tone(f, .3, 'triangle', .4, i * .2));
        break;
      case 'frenzy':
        [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, .16, 'square', .3, i * .07, 1.2));
        this.noise(.35, .3);
        this.tone(1047, .5, 'triangle', .35, .42, 1.5);
        break;
      case 'frenzyReady':
        this.tone(880, .12, 'sine', .3);
        this.tone(1319, .18, 'sine', .3, .1);
        break;
      case 'smash':
        this.noise(.16, .5);
        this.tone(90, .22, 'square', .4, 0, .35);
        this.tone(660, .1, 'triangle', .25, .02, .5);
        break;
      case 'thunder':
        this.noise(1.2, .35);
        this.tone(55, 1.1, 'sine', .32, 0, .45);
        this.tone(38, 1.4, 'triangle', .2, .15, .6);
        break;
      case 'crow':
        this.tone(920, .09, 'square', .3, 0, .55);
        this.tone(760, .12, 'square', .28, .11, .5);
        break;
    }
  }
  /** Schedule music ahead using audio time, avoiding timer drift. */
  update(active) {
    if (!this.ctx)
      return;
    const t = this.ctx.currentTime;
    if (!active) {
      this.next = t;
      return;
    }
    if (this.next < t)
      this.next = t;
    const melody = [
      0, 4, 7, 12, 7, 4, 2, 7, 0, 4, 9, 12, 9, 7, 4, 2, 5, 9, 12, 14, 12, 9, 7, 4, 7, 11, 14, 12, 11, 7, 2, 4
    ];
    const step = this.intense ? GB.C.MUSIC_INTENSE_STEP : GB.C.MUSIC_NORMAL_STEP;
    const lead = this.intense ? .22 : .16, bass = this.intense ? .28 : .2;
    while (this.next < t + .12) {
      const delay = this.next - t, n = this.note++ % 32, f = 196 * 2 ** (melody[n] / 12);
      this.tone(f, .13, 'triangle', lead, delay, 1, this.music);
      this.tone(f * 2, .05, 'sine', .07, delay, 1, this.music);
      if (n % 4 === 0)
        this.tone(n < 16 ? 98 : n < 24 ? 131 : 147, .24, 'triangle', bass, delay, 1, this.music);
      if (n % 2 === 1)
        this.tone(70, .04, 'square', .025, delay, 1, this.music);
      if (this.intense && n % 2 === 0)
        this.tone(55, .06, 'square', .06, delay, 1, this.music);
      this.next += step;
    }
  }
};
