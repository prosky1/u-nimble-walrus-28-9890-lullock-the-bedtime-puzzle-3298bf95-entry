// Hands on the rings. Dragging turns the ring under the pointer by the
// angle swept around the centre; arrow keys turn the selected ring; Tab or
// 1/2/3 choose a ring; M mutes. Every path asks the rings for a rate, and
// the rings themselves cap it — fast hands still move the garden slowly.

export class GentleInput {
  constructor(canvas, rings, onGesture, onMute) {
    this.canvas = canvas;
    this.rings = rings;
    this.onGesture = onGesture;
    this.onMute = onMute;
    this.dragging = false;
    this.lastAngle = 0;
    this.keyRate = 0;
    this.pointerRate = 0;
    this.attach();
  }

  centreAngle(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    return { angle: Math.atan2(y, x), dist: Math.hypot(x, y), unit: Math.min(rect.width, rect.height) };
  }

  attach() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      this.onGesture();
      const { angle, dist, unit } = this.centreAngle(e);
      // Pick the ring nearest the touch, then turn that one.
      let best = 0;
      let bestGap = Infinity;
      this.rings.rings.forEach((ring, i) => {
        const gap = Math.abs(dist - ring.spec.radius * unit);
        if (gap < bestGap) { bestGap = gap; best = i; }
      });
      this.rings.selected = best;
      this.dragging = true;
      this.lastAngle = angle;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const { angle } = this.centreAngle(e);
      let delta = angle - this.lastAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      this.lastAngle = angle;
      // Convert the swept angle into a requested rate; rings cap it.
      this.pointerRate = delta * 6;
    });
    const release = () => { this.dragging = false; this.pointerRate = 0; };
    c.addEventListener('pointerup', release);
    c.addEventListener('pointercancel', release);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { this.keyRate = -0.22; this.onGesture(); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { this.keyRate = 0.22; this.onGesture(); e.preventDefault(); }
      else if (e.key === 'Tab') {
        this.rings.selected = (this.rings.selected + 1) % this.rings.rings.length;
        e.preventDefault();
      } else if (e.key === '1' || e.key === '2' || e.key === '3') {
        this.rings.selected = Number(e.key) - 1;
      } else if (e.key === 'm' || e.key === 'M') {
        this.onMute();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this.keyRate = 0;
    });
  }

  // The rate the player is asking for right now (radians per second).
  requestedRate() {
    return this.dragging ? this.pointerRate : this.keyRate;
  }
}
