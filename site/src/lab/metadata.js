// What a file says about itself. Photos often give the place and the time where they were taken.
const TAGS = { 0x010f: "make", 0x0110: "model", 0x0131: "software", 0x013b: "artist", 0x0132: "date", 0x9003: "date", 0xa434: "lens" };
const MAGIC = [
  ["JPEG", [0xff, 0xd8, 0xff]], ["PNG", [0x89, 0x50, 0x4e, 0x47]], ["GIF", [0x47, 0x49, 0x46, 0x38]], ["PDF", [0x25, 0x50, 0x44, 0x46]], ["ZIP", [0x50, 0x4b, 3, 4]], ["ELF", [0x7f, 0x45, 0x4c, 0x46]],
  ["Windows program", [0x4d, 0x5a]], ["GZIP", [0x1f, 0x8b]], ["7-Zip", [0x37, 0x7a, 0xbc, 0xaf]], ["pcap", [0xd4, 0xc3, 0xb2, 0xa1]], ["pcapng", [0x0a, 0x0d, 0x0d, 0x0a]]
];

export function inspect(data) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const found = { type: MAGIC.find(([, start]) => start.every((byte, i) => data[i] === byte))?.[0] ?? null };
  const latin = (at, size) => new TextDecoder("latin1").decode(data.subarray(at, at + size));
  if (!found.type && latin(0, 4) === "RIFF" && latin(8, 4) === "WEBP") found.type = "WebP";
  try {
    if (found.type === "JPEG") {
      for (let at = 2; at + 4 < data.length && data[at] === 0xff;) {
        const mark = data[at + 1], size = view.getUint16(at + 2);
        if (mark === 0xda || size < 2) break;
        if (mark === 0xe1 && latin(at + 4, 4) === "Exif") exif(new DataView(data.buffer, data.byteOffset + at + 10, Math.min(size - 8, data.length - at - 10)), found);
        if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) { found.height = view.getUint16(at + 5); found.width = view.getUint16(at + 7); }
        at += 2 + size;
      }
    }
    if (found.type === "PNG") {
      found.width = view.getUint32(16); found.height = view.getUint32(20);
      for (let at = 8; at + 12 <= data.length;) {
        const size = view.getUint32(at), kind = latin(at + 4, 4);
        if (kind === "tEXt") { const [key, ...rest] = latin(at + 8, Math.min(size, 2000)).split("\0"); (found.notes ??= []).push([key, rest.join(" ")]); }
        if (kind === "eXIf") exif(new DataView(data.buffer, data.byteOffset + at + 8, size), found);
        at += 12 + size;
      }
    }
  } catch { /* A damaged file still shows what could be read. */ }
  return found;
}

function exif(view, found) {
  const little = view.getUint16(0) === 0x4949;
  const u16 = at => view.getUint16(at, little), u32 = at => view.getUint32(at, little);
  const each = (start, read) => {
    for (let i = 0, count = u16(start); i < count; i++) {
      const at = start + 2 + i * 12, kind = u16(at + 2), size = u32(at + 4) * ([0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8][kind] ?? 1);
      read(u16(at), size > 4 ? u32(at + 8) : at + 8, size);
    }
  };
  const text = (at, size) => {
    let word = "";
    for (let i = 0; i < Math.min(size, 200); i++) word += String.fromCharCode(view.getUint8(at + i));
    return word.replace(/\0.*$/s, "").trim();
  };
  const ratio = at => u32(at) / (u32(at + 4) || 1);
  const place = {};
  each(u32(4), (tag, at, size) => {
    if (TAGS[tag]) found[TAGS[tag]] = text(at, size);
    if (tag === 0x8769) each(u32(at), (inner, where, length) => { if (TAGS[inner]) found[TAGS[inner]] = text(where, length); });
    if (tag === 0x8825) each(u32(at), (inner, where) => {
      if (inner === 1 || inner === 3) place[inner] = text(where, 1);
      if (inner === 2 || inner === 4) place[inner] = ratio(where) + ratio(where + 8) / 60 + ratio(where + 16) / 3600;
    });
  });
  if (place[2] !== undefined && place[4] !== undefined && (place[2] || place[4])) {
    found.place = [(place[1] === "S" ? -1 : 1) * place[2], (place[3] === "W" ? -1 : 1) * place[4]].map(n => +n.toFixed(6));
  }
}
