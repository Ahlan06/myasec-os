// The mark in units where the circle has a radius of 1. The drawn logo and the moving one share it.
export const M = [[-.56, -.5], [-.56, .5], [-.4, .5], [0, .07], [.4, .5], [.56, .5], [.56, -.5], [.39, -.5], [.39, .24], [0, -.18], [-.39, .24], [-.39, -.5]];
const DEPTH = .1;

export function inside(x, y) {
  let hit = false;
  for (let i = 0, j = M.length - 1; i < M.length; j = i++) {
    const [ax, ay] = M[i], [bx, by] = M[j];
    if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

// Each point: x, y, z, size, light, turn. "turn" is its speed around the circle, 0 for the letter.
export const PARTS = 6;
export function points(count, random = Math.random) {
  const list = new Float32Array(count * PARTS), sides = M.map((a, i) => [a, M[(i + 1) % M.length]]);
  const lengths = sides.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])), around = lengths.reduce((a, b) => a + b);
  const normal = () => (random() + random() + random() - 1.5) / 1.5;
  const put = (i, ...values) => list.set(values, i * PARTS);
  // The circle is traffic: packets of different lengths, on three lanes that turn at their own speed.
  const packets = Array.from({ length: 60 }, (_, i) => ({ at: (i + random() * .5) / 60 * Math.PI * 2, size: .05 + random() * .1, lane: i % 3 }));
  for (let i = 0; i < count; i++) {
    const kind = i / count;
    if (kind < .36) { // Outline of the letter, front and back.
      let at = random() * around, side = 0;
      while (at > lengths[side]) at -= lengths[side++];
      const [a, b] = sides[side], t = at / lengths[side];
      put(i, a[0] + (b[0] - a[0]) * t + normal() * .006, a[1] + (b[1] - a[1]) * t + normal() * .006, random() < .8 ? DEPTH * (random() < .72 ? 1 : -1) : (random() * 2 - 1) * DEPTH, 1.5 + random() * .9, .7 + random() * .3, 0);
    } else if (kind < .64) { // Its surface.
      let x, y;
      do { x = random() * 1.12 - .56; y = random() - .5; } while (!inside(x, y));
      put(i, x, y, DEPTH * (random() * 2 - 1), 1.2 + random() * .8, .26 + random() * .5, 0);
    } else if (kind < .95) { // The circle.
      const { at, size, lane } = packets[Math.floor(random() * packets.length)], angle = at + (random() - .5) * 2 * size, away = .97 + lane * .034 + normal() * .007;
      put(i, Math.cos(angle) * away, Math.sin(angle) * away, (lane - 1) * .05 + normal() * .01, 1.5 + random() * 1, .6 + random() * .4, [.085, -.055, .035][lane]);
    } else { // A little dust between the two.
      const angle = random() * Math.PI * 2, away = .74 + random() * .5;
      put(i, Math.cos(angle) * away, Math.sin(angle) * away, normal() * .3, .8 + random() * .6, .12 + random() * .25, (random() - .5) * .12);
    }
  }
  return list;
}

// Pushes points away from the finger, sends a wave on a press, and brings everything home.
export function step(homes, move, dt, pointer, wave) {
  const count = homes.length / 3, pull = 34 * dt, slow = Math.exp(-5.2 * dt);
  for (let i = 0; i < count; i++) {
    const h = i * 3, m = i * 6, x = homes[h] + move[m], y = homes[h + 1] + move[m + 1];
    let vx = move[m + 3] - move[m] * pull, vy = move[m + 4] - move[m + 1] * pull, vz = move[m + 5] - move[m + 2] * pull;
    if (pointer) {
      const dx = x - pointer.x, dy = y - pointer.y, d = Math.hypot(dx, dy) + 1e-4;
      if (d < .34) { const f = (1 - d / .34) ** 2 * 26 * dt / d; vx += dx * f; vy += dy * f; vz += f * d * .7 * (i % 2 ? 1 : -1); }
    }
    if (wave) {
      const dx = x - wave.x, dy = y - wave.y, d = Math.hypot(dx, dy) + 1e-4, front = Math.exp(-(((d - wave.age * 2.6) / .13) ** 2));
      if (front > .01) { const f = front * 30 * dt * Math.exp(-wave.age * 1.6) * (.6 + i % 7 / 9) / d; vx += dx * f; vy += dy * f; vz += f * d * (i % 5 - 2) * .4; }
    }
    vx *= slow; vy *= slow; vz *= slow;
    move[m + 3] = vx; move[m + 4] = vy; move[m + 5] = vz;
    move[m] += vx * dt; move[m + 1] += vy * dt; move[m + 2] += vz * dt;
  }
}
