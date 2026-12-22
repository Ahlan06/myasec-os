import assert from "node:assert/strict";
import { test } from "node:test";
import { createTrail, follow, gather } from "../src/trail/drops.js";

test("drops stay close to the mouse and catch it up", () => {
  const drops = createTrail();
  gather(drops, 100, 100);
  for (let i = 0; i < 200; i++) {
    const x = 100 + i * 37 % 1400, y = 100 + i * 53 % 800;
    follow(drops, x, y, 1 / 60);
    for (const d of drops) assert.ok(Math.hypot(d.x - x, d.y - y) <= 145);
  }
  for (let i = 0; i < 400; i++) follow(drops, 500, 300, 1 / 60);
  for (const d of drops) assert.ok(Math.hypot(d.x - 500, d.y - 300) < 1);
});
