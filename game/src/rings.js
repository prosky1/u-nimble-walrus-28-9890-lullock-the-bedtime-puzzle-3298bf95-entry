// The puzzle itself: three slow rings of petals around a small moon. Each
// ring carries one glowing firefly gate. The player turns a ring — never
// faster than a gentle pace — until the three gates share one radial beam.
// There is no score and nothing to lose; a ring that is nearly home simply
// glows a little warmer.

import { RINGS, SESSION } from './config.js';

const TAU = Math.PI * 2;

function wrapAngle(a) {
  let x = a % TAU;
  if (x > Math.PI) x -= TAU;
  if (x < -Math.PI) x += TAU;
  return x;
}

// A tiny seeded generator so a screenshot seed always shows the same garden.
function seeded(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class Rings {
  constructor(seed = 1) {
    const rand = seeded(seed * 7919 + 13);
    this.rings = RINGS.map((spec) => {
      // Start each gate a calm distance from the beam: never already home,
      // never more than half a turn away.
      const offset = (0.55 + rand() * 1.7) * (rand() < 0.5 ? -1 : 1);
      return {
        spec,
        angle: offset,
        velocity: 0,
        settled: false,
        wasSettled: false,
      };
    });
    this.selected = 0;
  }

  // The angle a ring's gate points at, in canvas radians (0 = upward).
  gateAngle(ring) {
    const step = TAU / ring.spec.petals;
    return wrapAngle(ring.angle + ring.spec.gate * step);
  }

  // How far a ring's gate is from the beam, 0 = home.
  gateError(ring) {
    return Math.abs(this.gateAngle(ring));
  }

  // 0 when the gates are scattered, 1 when they share the beam.
  closeness() {
    const worst = Math.max(...this.rings.map((r) => this.gateError(r)));
    const span = Math.PI * 0.9;
    return Math.max(0, Math.min(1, 1 - worst / span));
  }

  aligned() {
    return this.rings.every((r) => this.gateError(r) <= SESSION.alignTolerance);
  }

  // Ask the selected ring to turn at `rate` radians per second for `dt`
  // seconds. The rate is capped and eased, so the ring can only ever drift.
  turnSelected(rate, dt) {
    const ring = this.rings[this.selected];
    const capped = Math.max(-SESSION.maxTurnRate, Math.min(SESSION.maxTurnRate, rate));
    const ease = Math.min(1, SESSION.turnEase * dt);
    ring.velocity += (capped - ring.velocity) * ease;
    ring.angle = wrapAngle(ring.angle + ring.velocity * dt);
  }

  // Let every ring coast to rest and note which ones have settled home.
  // Returns the indexes of rings that settled on this step (for a soft chime).
  settle(dt) {
    const newly = [];
    for (const [i, ring] of this.rings.entries()) {
      if (ring !== this.rings[this.selected]) {
        ring.velocity *= Math.max(0, 1 - 3 * dt);
        ring.angle = wrapAngle(ring.angle + ring.velocity * dt);
      }
      ring.settled = this.gateError(ring) <= SESSION.alignTolerance;
      if (ring.settled && !ring.wasSettled) newly.push(i);
      ring.wasSettled = ring.settled;
    }
    return newly;
  }
}
