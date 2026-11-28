// Lullock session pacing: every number that makes the session slow lives here.
// Nothing in this file hurries: the piece turns at a gentle pace, the light and
// the sound fade over minutes, and the closing breath is long and unforced.

export const SESSION = {
  // How long the gentle time-based drift takes to fully dim and quiet the
  // garden even if the rings are never perfectly lined up. There is no fail
  // state: when this elapses the garden simply rests into the breathing cue.
  driftSeconds: 240,
  // The rings count as lined up when every gate sits within this many radians
  // of the shared beam. Generous on purpose: settling should feel easy.
  alignTolerance: 0.16,
  // A ring may never turn faster than this, however hard it is dragged.
  maxTurnRate: 0.28, // radians per second
  // How quickly a ring's turning eases toward the asked-for rate.
  turnEase: 2.2, // per second
};

export const BREATH = {
  inhaleSeconds: 4,
  holdSeconds: 2,
  exhaleSeconds: 6,
  restSeconds: 2,
  cycles: 3,
};

export const RINGS = [
  { radius: 0.30, petals: 9, gate: 0, hue: 42 },  // inner ring, warm amber
  { radius: 0.47, petals: 12, gate: 4, hue: 150 }, // middle ring, soft green
  { radius: 0.64, petals: 15, gate: 9, hue: 215 }, // outer ring, quiet blue
];

// The garden's two skies. The scene lerps from dusk to deep night as the
// session settles, so the dimming is a slow colour journey, never a switch.
export const SKY = {
  duskTop: [38, 48, 88],
  duskBottom: [88, 74, 110],
  nightTop: [4, 6, 18],
  nightBottom: [10, 14, 32],
};
