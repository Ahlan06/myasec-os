// SHA-256 in pieces: the browser's own function wants the whole file in memory, too much for an ISO.
// Its constants are the first bits of the roots of prime numbers, found with whole numbers: rounding differs between browsers.
const K = new Uint32Array(64), START = new Uint32Array(8);
const root = (number, power) => {
  const wanted = BigInt(number) << BigInt(32 * power);
  let low = 0n, high = 1n << 40n;
  while (high - low > 1n) { const middle = (low + high) / 2n; if (middle ** BigInt(power) <= wanted) low = middle; else high = middle; }
  return Number(low & 0xffffffffn);
};
for (let n = 2, found = 0; found < 64; n++) {
  let prime = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
  if (!prime) continue;
  if (found < 8) START[found] = root(n, 2);
  K[found++] = root(n, 3);
}

export function sha256() {
  const state = START.slice(), w = new Uint32Array(64), rest = new Uint8Array(64);
  let held = 0, total = 0;
  const blocks = (data, from, to) => {
    for (let at = from; at < to; at += 64) {
      for (let i = 0, p = at; i < 16; i++, p += 4) w[i] = data[p] << 24 | data[p + 1] << 16 | data[p + 2] << 8 | data[p + 3];
      for (let i = 16; i < 64; i++) {
        const x = w[i - 15], y = w[i - 2];
        w[i] = w[i - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + w[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10) | 0;
      }
      let a = state[0] | 0, b = state[1] | 0, c = state[2] | 0, d = state[3] | 0, e = state[4] | 0, f = state[5] | 0, g = state[6] | 0, h = state[7] | 0;
      for (let i = 0; i < 64; i++) {
        const one = h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[i] + w[i] | 0;
        const two = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0;
        h = g; g = f; f = e; e = d + one | 0; d = c; c = b; b = a; a = one + two | 0;
      }
      state[0] += a; state[1] += b; state[2] += c; state[3] += d; state[4] += e; state[5] += f; state[6] += g; state[7] += h;
    }
  };
  return {
    add(data) {
      total += data.length;
      let at = 0;
      if (held) {
        at = Math.min(64 - held, data.length);
        rest.set(data.subarray(0, at), held); held += at;
        if (held < 64) return;
        blocks(rest, 0, 64); held = 0;
      }
      const end = at + Math.floor((data.length - at) / 64) * 64;
      blocks(data, at, end);
      rest.set(data.subarray(end)); held = data.length - end;
    },
    end() {
      const tail = new Uint8Array(held < 56 ? 64 : 128), view = new DataView(tail.buffer);
      tail.set(rest.subarray(0, held)); tail[held] = 128;
      view.setUint32(tail.length - 8, Math.floor(total / 2 ** 29)); view.setUint32(tail.length - 4, total * 8 >>> 0);
      blocks(tail, 0, tail.length);
      return [...state].map(n => n.toString(16).padStart(8, "0")).join("");
    }
  };
}
