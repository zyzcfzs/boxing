'use strict';
// Synthesized transients and filtered noise. Browsers require a gesture to unlock audio.
const Sound = {
  ctx: null, ambience: 0,
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      const a = this.ctx = new Context();
      this.master = a.createGain();
      this.master.connect(a.destination);
      this.sfx = a.createGain();
      this.sfx.connect(this.master);
      this.crowd = a.createGain();
      this.crowd.gain.value = 0;
      this.crowd.connect(this.master);
      this.buffer = a.createBuffer(1, 3*a.sampleRate, a.sampleRate);
      const pcm = this.buffer.getChannelData(0);
      for (let i = 0; i < pcm.length; i++) pcm[i] = Math.random()*2-1;
      for (const hz of [330, 850, 1330]) {
        const src = a.createBufferSource(), f = a.createBiquadFilter();
        src.buffer = this.buffer;
        src.loop = true;
        f.type = 'bandpass';
        f.frequency.value = hz;
        f.Q.value = .87;
        src.connect(f);
        f.connect(this.crowd);
        src.start();
      }
      this.adjust();
    } catch (err) { this.ctx = null; }
  },
  adjust() {
    if (!this.ctx) return;
    const s = Store.data.settings, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.master*.008, t, .015);
    this.sfx.gain.setTargetAtTime(s.sfx/100, t, .015);
    this.crowd.gain.setTargetAtTime(this.ambience*s.crowd/100, t, .2);
  },
  audience(v) {
    this.ambience = v;
    this.adjust();
  },
  hit(hz, end, vol, len, noise=false, delay=0) {
    const a = this.ctx;
    if (!a || Store.data.settings.muted) return;
    const time = a.currentTime+delay, g = a.createGain();
    let src;
    if (noise) {
      src = a.createBufferSource();
      src.buffer = this.buffer;
      const f = a.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = hz;
      src.connect(f);
      f.connect(g);
    } else {
      src = a.createOscillator();
      src.frequency.setValueAtTime(hz, time);
      src.frequency.exponentialRampToValueAtTime(end, time+len);
      src.connect(g);
    }
    g.connect(this.sfx);
    g.gain.setValueAtTime(.0001, time);
    g.gain.exponentialRampToValueAtTime(vol, time+.005);
    g.gain.exponentialRampToValueAtTime(.0001, time+len);
    src.start(time);
    src.stop(time+len+.01);
  },
  bell() {
    for (const h of [830, 1267, 1721, 2450]) this.hit(h, h*.992, .17, 1.65);
    this.hit(5500, 0, .36, .087, true);
  },
  tap() {
    this.hit(530, 372, .07, .075);
    this.hit(1800, 0, .11, .05, true);
  },
  step() { this.hit(570, 0, .24, .13, true); },
  swish() { this.hit(1450, 0, .18, .2, true); },
  impact(block, heavy) {
    this.hit(block ? 380 : 185, block ? 125 : 46, heavy ? .53 : .34, .17);
    this.hit(block ? 1550 : 3500, 0, block ? .41 : .75, .15, true);
    if (heavy) {
      this.hit(90, 35, .48, .33);
      this.hit(900, 0, .51, .29, true, .02);
    }
    if (this.ctx && heavy && this.ambience) {
      const g = this.crowd.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(this.ambience*Store.data.settings.crowd*.027, t, .09);
      g.setTargetAtTime(this.ambience*Store.data.settings.crowd*.01, t+.35, .61);
    }
  }
};
