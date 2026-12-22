// Drops that wander, lean towards the pointer and fly apart on a press. No drawing here, so it can be tested.
export const MOST = 16;

export function createDrops(count, scale = 1, random = Math.random) {
  return Array.from({ length: count }, (_, i) => ({
    x: 0, y: 0, vx: 0, vy: 0, r: (.055 + random() ** 1.6 * .1) * scale, wide: .25 + random() * .75, high: .3 + random() * .7,
    a: random() * 6.283, b: random() * 6.283, fast: .22 + random() * .3, slow: .17 + random() * .28, late: i * .035
  }));
}

// The frame has soft walls: a drop slows down, touches and comes back, whole.
export function keep(d, half) {
  const room = d.r * 1.32 + .02, x = Math.max(0, half - room), y = Math.max(0, .5 - room);
  if (Math.abs(d.x) > x) { d.x = Math.sign(d.x) * x; d.vx *= -.45; }
  if (Math.abs(d.y) > y) { d.y = Math.sign(d.y) * y; d.vy *= -.45; }
}

// The unit is the height of the picture. "half" is half of its width.
export function moveDrops(drops, time, dt, half, pointer) {
  const reach = Math.min(half * .86, 1.05), slow = Math.exp(-3.1 * dt);
  for (const d of drops) {
    const out = Math.min(1, Math.max(0, (time - d.late) / 1.6)), open = 1 - (1 - out) ** 3;
    const wantX = Math.sin(time * d.fast + d.a) * reach * d.wide * open, wantY = Math.sin(time * d.slow + d.b) * .34 * d.high * open;
    d.vx += (wantX - d.x) * 7 * dt; d.vy += (wantY - d.y) * 7 * dt;
    if (pointer) {
      const dx = pointer.x - d.x, dy = pointer.y - d.y, far = Math.hypot(dx, dy);
      if (far < .42) { const f = (1 - far / .42) * 9 * dt; d.vx += dx * f; d.vy += dy * f; }
    }
    d.vx *= slow; d.vy *= slow; d.x += d.vx * dt; d.y += d.vy * dt;
    keep(d, half);
  }
}

export function burst(drops, x, y) {
  for (const d of drops) {
    const dx = d.x - x, dy = d.y - y, far = Math.hypot(dx, dy) || .001, push = Math.max(0, 1 - far / .75) * 2.6;
    d.vx += dx / far * push; d.vy += dy / far * push;
  }
}
