// A few small drops behind the mouse, in pixels. Each one follows the one before it.
export const SIZES = [8.5, 7.5, 6.5, 5.5, 4.5, 3.5];

export const createTrail = () => SIZES.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
export const gather = (drops, x, y) => drops.forEach(d => Object.assign(d, { x, y, vx: 0, vy: 0 }));

export function follow(drops, x, y, dt) {
  drops.forEach((d, i) => {
    const lead = i ? drops[i - 1] : { x, y }, pull = 420 - i * 42, slow = Math.exp(-(26 - i * 2.4) * dt);
    d.vx = (d.vx + (lead.x - d.x) * pull * dt) * slow; d.vy = (d.vy + (lead.y - d.y) * pull * dt) * slow;
    d.x += d.vx * dt; d.y += d.vy * dt;
    // A short rope: the trail stays small, and close drops melt into each other. The last ones can come off.
    const rope = SIZES[i] * (i < 4 ? 1.9 : 3), dx = d.x - lead.x, dy = d.y - lead.y, far = Math.hypot(dx, dy);
    if (far > rope) { d.x = lead.x + dx / far * rope; d.y = lead.y + dy / far * rope; }
  });
}
