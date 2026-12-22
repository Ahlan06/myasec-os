import assert from "node:assert/strict";
import { test } from "node:test";
import { inside, PARTS, points, step } from "../src/logo/shape.js";

test("points fill the letter and the circle, and nothing between", () => {
  const list = points(4000);
  let letter = 0;
  for (let i = 0; i < 4000; i++) {
    const [x, y, , , , turn] = list.subarray(i * PARTS, i * PARTS + PARTS);
    assert.ok(Math.hypot(x, y) < 1.3 && Number.isFinite(x));
    if (!turn) { letter++; assert.ok(Math.hypot(x, y) < .8); }
  }
  assert.ok(letter > 2500);
  assert.ok(inside(-.5, 0) && !inside(0, .4) && !inside(0, -.4));
});

test("a touch moves the points, then they come home", () => {
  const homes = Float32Array.from([.1, 0, 0, -.9, 0, 0]), move = new Float32Array(12);
  for (let i = 0; i < 30; i++) step(homes, move, 1 / 60, { x: 0, y: 0 }, null);
  assert.ok(move[0] > .02 && Math.abs(move[6]) < .001);
  for (let i = 0; i < 600; i++) step(homes, move, 1 / 60, null, null);
  assert.ok(Math.abs(move[0]) < .001);
});
