import assert from "node:assert/strict";
import { test } from "node:test";
import { burst, createDrops, moveDrops } from "../src/fluid/drops.js";

test("drops stay in the picture, even after many presses", () => {
  const drops = createDrops(15, 1.28);
  for (let i = 1; i < 6000; i++) {
    if (i % 90 === 0) burst(drops, 0, 0);
    moveDrops(drops, i / 60, 1 / 60, .9, i % 300 < 100 ? { x: .3, y: .1 } : null);
    for (const d of drops) assert.ok(Math.abs(d.x) + d.r * 1.3 <= .9 && Math.abs(d.y) + d.r * 1.3 <= .5);
  }
});
