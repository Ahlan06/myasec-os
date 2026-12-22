import { sha256 } from "./sha256.js";

// Reads the file away from the page, so that the page stays quick.
const STEP = 8 * 1024 * 1024;
self.onmessage = async ({ data: file }) => {
  try {
    const hash = sha256();
    for (let at = 0; at < file.size; at += STEP) {
      hash.add(new Uint8Array(await file.slice(at, at + STEP).arrayBuffer()));
      self.postMessage({ done: Math.min(1, (at + STEP) / file.size) });
    }
    self.postMessage({ digest: hash.end() });
  } catch { self.postMessage({ failed: true }); }
};
