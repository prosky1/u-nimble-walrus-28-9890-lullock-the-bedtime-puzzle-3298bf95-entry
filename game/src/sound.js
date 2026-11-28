// The garden's sound: a soft WebAudio pad that starts on the first touch or
// key (browsers ask for a gesture) and then quiets itself as the session
// settles. The master gain and a low-pass filter both glide down with the
// session's progress, so the quieting is one smooth slope — no step, no jump.
// No audio files: every tone is made here, offline.

export class GardenSound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.filter = null;
    this.muted = false;
  }

  // Call from a user gesture. Safe to call again; it only starts once.
  wake() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 900;
    this.filter.Q.value = 0.4;

    this.master = ctx.createGain();
    this.master.gain.value = 0.0001;
    this.filter.connect(this.master);
    this.master.connect(ctx.destination);

    // Two slow, detuned tones a fifth apart: a pad you feel more than hear.
    const padGain = ctx.createGain();
    padGain.gain.value = 0.5;
    padGain.connect(this.filter);
    for (const [type, freq, detune] of [['sine', 130.81, 0], ['triangle', 196.0, 4], ['sine', 261.63, -3]]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = type === 'triangle' ? 0.18 : 0.32;
      osc.connect(g);
      g.connect(padGain);
      osc.start();
    }

    // A very slow swell so the pad breathes instead of sitting still.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.08;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    lfo.start();

    // Fade in over a few seconds: the session never starts with a sound jolt.
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.34, ctx.currentTime, 1.6);
  }

  // progress 0..1: the further the session settles, the quieter and darker
  // the sound. setTargetAtTime keeps every change a glide.
  quieten(progress) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const level = this.muted ? 0 : 0.34 * Math.pow(1 - progress, 1.4) + 0.015;
    this.master.gain.setTargetAtTime(level, t, 0.8);
    this.filter.frequency.setTargetAtTime(900 - 660 * progress, t, 0.8);
  }

  // One soft bell when a ring settles home. Quiet, and quieter as night falls.
  chime(progress) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 523.25;
    const g = ctx.createGain();
    const peak = 0.12 * (1 - progress * 0.7);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.001), ctx.currentTime + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);
    osc.connect(g);
    g.connect(this.filter);
    osc.start();
    osc.stop(ctx.currentTime + 2.6);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.2, this.ctx.currentTime, 0.4);
    }
    return this.muted;
  }
}
