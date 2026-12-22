import assert from "node:assert/strict";
import { test } from "node:test";
import { inspect } from "../src/lab/metadata.js";

// A JPEG header with a device, a date and a place, written by hand.
function photo() {
  const u16 = n => [n >> 8, n & 255], u32 = n => [0, 0, n >> 8, n & 255], text = s => [...Buffer.from(s + "\0")];
  const entry = (tag, kind, count, value) => [...u16(tag), ...u16(kind), ...u32(count), ...value];
  const date = 8 + 2 + 3 * 12 + 4, gps = date + 20, spots = gps + 2 + 4 * 12 + 4;
  const angle = (...parts) => parts.flatMap(n => [...u32(n), ...u32(1)]);
  const tiff = [0x4d, 0x4d, 0, 42, ...u32(8), ...u16(3), ...entry(0x010f, 2, 4, text("Lab")), ...entry(0x0132, 2, 20, u32(date)), ...entry(0x8825, 4, 1, u32(gps)), ...u32(0), ...text("2026:12:20 10:11:12"),
    ...u16(4), ...entry(1, 2, 2, [83, 0, 0, 0]), ...entry(2, 5, 3, u32(spots)), ...entry(3, 2, 2, [87, 0, 0, 0]), ...entry(4, 5, 3, u32(spots + 24)), ...u32(0), ...angle(33, 30, 0), ...angle(70, 15, 36)];
  const body = [...Buffer.from("Exif\0\0"), ...tiff];
  return Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, ...u16(body.length + 2), ...body, 0xff, 0xc0, 0, 11, 8, ...u16(480), ...u16(640), 1, 1, 0x11, 0, 0xff, 0xd9]);
}

test("a photo gives its device, date and place", () => {
  assert.deepEqual(inspect(photo()), { type: "JPEG", make: "Lab", date: "2026:12:20 10:11:12", place: [-33.5, -70.26], height: 480, width: 640 });
});

test("damaged and unknown files are survived", () => {
  const whole = photo();
  for (let size = 0; size < whole.length; size++) inspect(whole.subarray(0, size));
  assert.equal(inspect(new Uint8Array(20)).type, null);
});
