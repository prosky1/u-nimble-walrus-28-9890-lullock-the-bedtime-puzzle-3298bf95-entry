// The closing cue: after the garden has dimmed and quieted, one slow circle
// breathes with the player — in for four, hold for two, out for six — three
// times, then rests. The words are few and the pace never changes: this is
// the last thing the session asks of anyone, and it asks very little.

import { BREATH } from './config.js';

export class BreathingCue {
  constructor() {
    this.elapsed = 0;
    const cycle = BREATH.inhaleSeconds + BREATH.holdSeconds + BREATH.exhaleSeconds + BREATH.restSeconds;
    this.cycleSeconds = cycle;
    this.totalSeconds = cycle * BREATH.cycles;
  }

  get done() {
    return this.elapsed >= this.totalSeconds;
  }

  // Advance the cue; returns { phase, radius01, words } for the renderer.
  // radius01 eases 0..1 with the breath so the circle grows and shrinks
  // exactly as the words say.
  step(dt) {
    this.elapsed = Math.min(this.totalSeconds, this.elapsed + dt);
    const t = this.elapsed % this.cycleSeconds;
    const { inhaleSeconds: inn, holdSeconds: hold, exhaleSeconds: out } = BREATH;
    const ease = (x) => x * x * (3 - 2 * x); // smoothstep: no sudden start or stop
    if (t < inn) return { phase: 'in', radius01: ease(t / inn), words: 'breathe in…' };
    if (t < inn + hold) return { phase: 'hold', radius01: 1, words: 'hold, softly…' };
    if (t < inn + hold + out) return { phase: 'out', radius01: 1 - ease((t - inn - hold) / out), words: 'and let it go…' };
    return { phase: 'rest', radius01: 0, words: 'rest…' };
  }
}

// Draw the breathing circle: a soft disc that grows and shrinks with the
// breath, over the fully dimmed garden.
export function drawBreathingCircle(ctx, view, radius01) {
  const { width, height } = view;
  const base = Math.min(width, height);
  const r = base * (0.10 + radius01 * 0.16);
  const cx = width / 2;
  const cy = height * 0.46;
  const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  g.addColorStop(0, 'rgba(220, 230, 255, 0.55)');
  g.addColorStop(0.7, 'rgba(170, 190, 240, 0.22)');
  g.addColorStop(1, 'rgba(170, 190, 240, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 238, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();
}
