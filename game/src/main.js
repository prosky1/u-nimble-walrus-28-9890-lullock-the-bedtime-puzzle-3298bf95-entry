// Lullock: one slow session. The player turns three petal rings until their
// firefly gates share one beam of light; all the while the garden dims and
// quiets on a single smooth slope; then a short breathing cue closes the
// session. No score, no timer, no fail state, no fast action — a wind-down
// for an adult who plays to switch off.
//
// Session flow: "settle" (the puzzle) -> "breathe" (the cue) -> "rest"
// (good night). Progress blends how lined-up the rings are with a slow
// time drift, so the dimming always deepens gently even if the rings are
// left alone — and when the rings do line up, the garden simply rests.

import { SESSION } from './config.js';
import { Rings } from './rings.js';
import { GardenSound } from './sound.js';
import { drawGarden, drawWords } from './scene.js';
import { BreathingCue, drawBreathingCircle } from './breathing.js';
import { GentleInput } from './input.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

// Runtime guard: without a 2d context there is nothing calm to show, so say
// so plainly instead of failing silently.
if (!ctx) {
  status.textContent = 'Lullock needs a browser with canvas support to open its garden.';
  throw new Error('Lullock: canvas 2d context unavailable');
}

// Players who ask their system for reduced motion get an even stiller
// garden: the firefly glow stops breathing and every fade takes twice as
// long. The puzzle itself is unchanged — it was never in a hurry.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const calmScale = reducedMotion ? 0.5 : 1;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = params.get('shot'); // start | dim | breath — still frames for screenshots

const rings = new Rings(seed);
const sound = new GardenSound();
const cue = new BreathingCue();

let phase = 'settle';
let progress = 0;
let elapsed = 0;
let lastStatus = '';

function say(words) {
  if (words !== lastStatus) {
    lastStatus = words;
    status.textContent = words;
  }
}

const input = new GentleInput(
  canvas,
  rings,
  () => sound.wake(),
  () => { sound.toggleMute(); },
);

// Screenshot stills: place the garden at a named moment of the session and
// hold it there, so the pictures show the session as it goes. "Home" for a
// ring is the angle that puts its gate on the beam: -(gate * step).
function ringsHome() {
  rings.rings.forEach((ring) => {
    ring.angle = -(ring.spec.gate * (Math.PI * 2)) / ring.spec.petals;
    ring.settled = true;
    ring.wasSettled = true;
  });
}
if (shot === 'dim') {
  ringsHome();
  progress = 0.78;
  elapsed = SESSION.driftSeconds * 0.78;
} else if (shot === 'breath') {
  ringsHome();
  progress = 1;
  elapsed = SESSION.driftSeconds;
  phase = 'breathe';
  cue.elapsed = 2.2; // mid-inhale, circle part-grown
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
addEventListener('resize', resize);

let last = performance.now();
function frame(now) {
  // Hidden tabs stop the clock entirely: when the player returns, the
  // garden is exactly where they left it — the dimming never jumps.
  if (document.hidden) {
    last = now;
    requestAnimationFrame(frame);
    return;
  }
  const dt = Math.min(0.05, (now - last) / 1000) * calmScale;
  last = now;
  const view = { width: innerWidth, height: innerHeight };

  if (!shot) {
    if (phase === 'settle') {
      elapsed += dt;
      rings.turnSelected(input.requestedRate(), dt);
      const settledNow = rings.settle(dt);
      for (const _ of settledNow) sound.chime(progress);
      const drift = Math.min(1, elapsed / SESSION.driftSeconds);
      const target = Math.max(rings.closeness() * 0.72, drift);
      progress += (target - progress) * Math.min(1, dt * 0.35); // one slow slope
      if (rings.aligned() || drift >= 1) {
        phase = 'breathe';
        progress = Math.max(progress, 0.92);
      }
      say('Turn each ring slowly. Let the fireflies line up.');
    }
    if (phase === 'breathe') {
      progress += (1 - progress) * Math.min(1, dt * 0.3);
      if (cue.done) phase = 'rest';
    }
  }
  sound.quieten(progress);

  drawGarden(ctx, view, rings, progress, now / 1000, reducedMotion);

  if (phase === 'settle') {
    drawWords(ctx, view, [
      { text: 'Lullock', y: 0.08, size: 0.045 },
      { text: 'turn each ring slowly — let the fireflies line up', y: 0.135, size: 0.026, color: 'rgba(230, 234, 246, 0.75)' },
      { text: 'drag a ring, or use ← → · Tab chooses a ring · M mutes', y: 0.93, size: 0.022, color: 'rgba(220, 226, 242, 0.55)' },
    ]);
  } else if (phase === 'breathe') {
    const breath = shot ? cue.step(0) : cue.step(dt);
    drawBreathingCircle(ctx, view, breath.radius01);
    drawWords(ctx, view, [
      { text: breath.words, y: 0.72, size: 0.04 },
    ]);
    say(breath.words);
  } else {
    drawWords(ctx, view, [
      { text: 'good night.', y: 0.47, size: 0.05 },
      { text: 'the garden is asleep — so can you be', y: 0.55, size: 0.026, color: 'rgba(226, 232, 246, 0.7)' },
    ]);
    say('Good night. The session is over.');
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
