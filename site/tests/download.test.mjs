import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { test } from "node:test";
import { mine } from "../src/data/computers.js";
import { sha256 } from "../src/download/sha256.js";

test("same checksum as Node, whatever the pieces", () => {
  for (const size of [0, 1, 55, 56, 63, 64, 65, 119, 120, 128, 1000, 300001]) {
    const data = randomBytes(size), hash = sha256();
    for (let at = 0, step = 1; at < size; at += step, step = step * 3 % 701 + 1) hash.add(data.subarray(at, at + step > size ? size : at + step));
    assert.equal(hash.end(), createHash("sha256").update(data).digest("hex"), String(size));
  }
});

test("files over 512 MiB keep a right length", () => {
  const piece = randomBytes(8 * 1024 * 1024), hash = sha256(), node = createHash("sha256");
  for (let i = 0; i < 70; i++) { hash.add(piece); node.update(piece); }
  assert.equal(hash.end(), node.digest("hex"));
});

test("the visitor's computer is recognised", () => {
  assert.equal(mine("Mozilla/5.0 (Windows NT 10.0; Win64; x64)", 0), "windows");
  assert.equal(mine("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0), "apple");
  assert.equal(mine("Mozilla/5.0 (X11; Linux x86_64)", 0), "linux");
  assert.equal(mine("Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)", 5), null);
  assert.equal(mine("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5), null);
});
