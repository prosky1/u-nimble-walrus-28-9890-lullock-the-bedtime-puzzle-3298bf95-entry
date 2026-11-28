// Drawing the garden: a dusk sky that deepens into night, three petal rings
// around a small moon, fireflies at each ring's gate, and stars that appear
// as the light goes. The dimming is drawn as a slow colour journey plus a
// soft veil, so a screenshot early in the session is clearly brighter than
// one near the end — and nothing ever flashes or jumps.

import { SKY } from './config.js';

const TAU = Math.PI * 2;

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}

// Fixed star field (seeded once) so the sky is calm, not twinkling noise.
const STARS = (() => {
  let s = 424243;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return Array.from({ length: 90 }, () => ({ x: rand(), y: rand() * 0.85, r: 0.6 + rand() * 1.4, a: 0.35 + rand() * 0.65 }));
})();

// `still` freezes the fireflies' slow glow for reduced-motion players.
export function drawGarden(ctx, view, rings, progress, timeSeconds, still = false) {
  const { width, height } = view;
  const cx = width / 2;
  const cy = height / 2;
  const unit = Math.min(width, height);

  // Sky: dusk easing into deep night.
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, mix(SKY.duskTop, SKY.nightTop, progress));
  sky.addColorStop(1, mix(SKY.duskBottom, SKY.nightBottom, progress));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Stars fade in as the garden dims.
  if (progress > 0.15) {
    const alpha = Math.min(1, (progress - 0.15) / 0.6);
    for (const star of STARS) {
      ctx.globalAlpha = alpha * star.a * 0.8;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The shared beam the gates are drifting toward: a faint upward path of
  // light, stronger as the rings line up.
  const beam = rings.closeness();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 2);
  const beamGrad = ctx.createLinearGradient(0, 0, unit * 0.72, 0);
  beamGrad.addColorStop(0, `rgba(255, 236, 180, ${0.05 + beam * 0.22})`);
  beamGrad.addColorStop(1, 'rgba(255, 236, 180, 0)');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, -unit * 0.035, unit * 0.72, unit * 0.07);
  ctx.restore();

  // Rings of petals. The selected ring carries a soft halo so the player
  // always knows which one their hands are on.
  rings.rings.forEach((ring, index) => {
    const radius = ring.spec.radius * unit;
    const step = TAU / ring.spec.petals;
    const selected = index === rings.selected;
    if (selected) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TAU);
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.16)';
      ctx.lineWidth = unit * 0.055;
      ctx.stroke();
    }
    for (let p = 0; p < ring.spec.petals; p++) {
      const a0 = ring.angle + p * step + step * 0.14 - Math.PI / 2;
      const a1 = ring.angle + (p + 1) * step - step * 0.14 - Math.PI / 2;
      const isGate = p === ring.spec.gate;
      const light = isGate ? 72 : 46;
      const sat = isGate ? 85 : 45;
      const alpha = isGate ? 0.95 : 0.55;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, a0, a1);
      ctx.strokeStyle = `hsla(${ring.spec.hue}, ${sat}%, ${light}%, ${alpha})`;
      ctx.lineWidth = unit * (isGate ? 0.045 : 0.038);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    // The firefly at the gate: a small warm glow that breathes very slowly.
    const ga = rings.gateAngle(ring) - Math.PI / 2;
    const fx = cx + Math.cos(ga) * radius;
    const fy = cy + Math.sin(ga) * radius;
    const glow = still ? 0.85 : 0.75 + 0.25 * Math.sin(timeSeconds * 0.7 + index * 2.1);
    const r = unit * 0.02 * glow;
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, r * 3.2);
    g.addColorStop(0, 'rgba(255, 240, 190, 0.95)');
    g.addColorStop(0.35, 'rgba(255, 220, 140, 0.45)');
    g.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fx, fy, r * 3.2, 0, TAU);
    ctx.fill();
  });

  // The small moon at the centre.
  const moonR = unit * 0.085;
  const moon = ctx.createRadialGradient(cx - moonR * 0.3, cy - moonR * 0.3, moonR * 0.1, cx, cy, moonR);
  moon.addColorStop(0, '#fdf6dd');
  moon.addColorStop(1, '#d9cfa8');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(cx, cy, moonR, 0, TAU);
  ctx.fill();

  // The veil: the scene's own dimmer, deepening with progress. Text drawn
  // after this stays readable; the garden beneath it rests.
  ctx.fillStyle = `rgba(3, 5, 14, ${progress * 0.42})`;
  ctx.fillRect(0, 0, width, height);
}

// Calm words, large and unhurried. Drawn last so they stay readable at night.
export function drawWords(ctx, view, lines) {
  const { width, height } = view;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const base = Math.min(width, height);
  lines.forEach((line, i) => {
    ctx.font = `${line.size ? line.size * base : base * 0.032}px Georgia, 'Times New Roman', serif`;
    ctx.fillStyle = line.color || 'rgba(238, 240, 248, 0.92)';
    ctx.fillText(line.text, width / 2, line.y * height + i * base * 0.055);
  });
}
