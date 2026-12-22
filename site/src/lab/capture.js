// Reads and writes network captures. Everything happens in the page: a file opened here is never sent.

const bytes = (...parts) => Uint8Array.from(parts.flat(Infinity));
const u16 = n => [n >> 8 & 255, n & 255];
const u32 = n => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255];
const text = s => [...new TextEncoder().encode(s)];
const ip = s => s.split(".").map(Number);
const sum = data => {
  let total = 0;
  for (let i = 0; i < data.length; i += 2) total += (data[i] << 8) + (data[i + 1] ?? 0);
  while (total > 65535) total = (total & 65535) + (total >>> 16);
  return ~total & 65535;
};

// Addresses reserved for documentation (RFC 5737) and locally administered MACs.
const MAC = last => [2, 0, 0, 0, 0, last];
const mac = address => MAC(ip(address)[3]);
const GATEWAY = "192.0.2.1";
const ANY = [255, 255, 255, 255, 255, 255];

const arp = (op, from, to) => bytes(op === 1 ? ANY : mac(to), mac(from), u16(0x0806), u16(1), u16(0x0800), 6, 4, u16(op),
  mac(from), ip(from), op === 1 ? Array(6).fill(0) : mac(to), ip(to), Array(18).fill(0));

function packet(from, to, protocol, body) {
  const inside = address => address.startsWith("192.0.2.");
  const head = [0x45, 0, u16(20 + body.length), u16(0), 0x40, 0, 64, protocol, 0, 0, ip(from), ip(to)].flat();
  const check = sum(head);
  head[10] = check >> 8; head[11] = check & 255;
  const pseudo = [...ip(from), ...ip(to), 0, protocol, ...u16(body.length), ...body];
  const at = protocol === 6 ? 16 : 6, value = sum(pseudo);
  body[at] = value >> 8; body[at + 1] = value & 255;
  const frame = [mac(inside(to) ? to : GATEWAY), mac(inside(from) ? from : GATEWAY), u16(0x0800), head, body].flat(2);
  while (frame.length < 60) frame.push(0);
  return bytes(frame);
}
const udp = (from, fromPort, to, toPort, data) =>
  packet(from, to, 17, [...u16(fromPort), ...u16(toPort), ...u16(8 + data.length), 0, 0, ...data]);
const tcp = (from, fromPort, to, toPort, seq, ack, flags, data = []) =>
  packet(from, to, 6, [...u16(fromPort), ...u16(toPort), ...u32(seq), ...u32(ack), 0x50, flags, ...u16(64240), 0, 0, 0, 0, ...data]);
const FIN = 1, SYN = 2, RST = 4, PSH = 8, ACK = 16;

function write(frames) {
  const le = n => [n & 255, n >> 8 & 255, n >> 16 & 255, n >>> 24];
  return bytes(le(0xa1b2c3d4), 2, 0, 4, 0, le(0), le(0), le(65535), le(1),
    frames.map(([time, frame]) => [le(Math.floor(time)), le(Math.round(time % 1 * 1e6)), le(frame.length), le(frame.length), [...frame]]));
}

// The same three frames as example.pcap in the OS, built by sample() in packages/stage.py.
export const example = () => write([2, 3, 4].map((last, index) => [1700000000 + index, arp(1, GATEWAY, `192.0.2.${last}`)]));

// A made-up incident on a made-up network. The answers are in ANSWERS.
export const ANSWERS = ["192.0.2.66", ["22", "80"], "sunflower7"];
export function mission() {
  const frames = [];
  let now = 1766400000;
  const add = (wait, frame) => frames.push([now += wait, frame]);
  const user = "192.0.2.10", server = "192.0.2.20", other = ANSWERS[0], web = "203.0.113.80";
  const talk = (from, port, to, toPort, request, answer) => {
    const a = 1000 * port, b = 7000 * toPort, q = text(request), r = text(answer);
    add(.02, tcp(from, port, to, toPort, a, 0, SYN));
    add(.004, tcp(to, toPort, from, port, b, a + 1, SYN | ACK));
    add(.001, tcp(from, port, to, toPort, a + 1, b + 1, ACK));
    add(.002, tcp(from, port, to, toPort, a + 1, b + 1, PSH | ACK, q));
    add(.012, tcp(to, toPort, from, port, b + 1, a + 1 + q.length, PSH | ACK, r));
    add(.003, tcp(from, port, to, toPort, a + 1 + q.length, b + 1 + r.length, FIN | ACK));
  };
  const name = host => host.split(".").flatMap(part => [part.length, ...text(part)]).concat(0);
  add(0, arp(1, user, GATEWAY)); add(.001, arp(2, GATEWAY, user));
  add(.2, udp(user, 53124, GATEWAY, 53, [...u16(0x1a2b), 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, ...name("intranet.example"), 0, 1, 0, 1]));
  add(.018, udp(GATEWAY, 53, user, 53124, [...u16(0x1a2b), 0x81, 0x80, 0, 1, 0, 1, 0, 0, 0, 0, ...name("intranet.example"), 0, 1, 0, 1,
    0xc0, 12, 0, 1, 0, 1, ...u32(300), 0, 4, ...ip(web)]));
  talk(user, 49210, web, 80, "GET /news HTTP/1.1\r\nHost: intranet.example\r\n\r\n", "HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: 13\r\n\r\n<h1>News</h1>");
  now += 2.4;
  for (let last = 1; last <= 40; last++) {
    add(.011, arp(1, other, `192.0.2.${last}`));
    if ([1, 10, 20].includes(last)) add(.001, arp(2, `192.0.2.${last}`, other));
    if (last === 23) talk(user, 49211, web, 80, "GET /menu HTTP/1.1\r\nHost: intranet.example\r\n\r\n", "HTTP/1.1 200 OK\r\nContent-Length: 4\r\n\r\nSoup");
  }
  now += 1.1;
  [21, 22, 23, 25, 53, 80, 110, 143, 443, 445, 3306, 3389, 5900, 8080].forEach((port, index) => {
    const from = 41000 + index;
    add(.013, tcp(other, from, server, port, 5000 + index, 0, SYN));
    if (ANSWERS[1].includes(String(port))) {
      add(.001, tcp(server, port, other, from, 9000 + index, 5001 + index, SYN | ACK));
      add(.001, tcp(other, from, server, port, 5001 + index, 0, RST));
    } else add(.001, tcp(server, port, other, from, 0, 5001 + index, RST | ACK));
  });
  now += 3;
  ["admin", "welcome1", ANSWERS[2]].forEach((password, index) => {
    const form = `user=admin&password=${password}`;
    talk(other, 42000 + index, server, 80, `POST /login HTTP/1.1\r\nHost: 192.0.2.20\r\nContent-Type: application/x-www-form-urlencoded\r\nContent-Length: ${form.length}\r\n\r\n${form}`,
      password === ANSWERS[2] ? "HTTP/1.1 302 Found\r\nLocation: /admin\r\nContent-Length: 0\r\n\r\n" : "HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n");
    now += 1.7;
  });
  return write(frames);
}

const MOST = 20000;

// Classic pcap and pcapng, the two formats Wireshark saves.
export function read(buffer) {
  const data = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (data.length < 24) throw new Error("format");
  const magic = view.getUint32(0, true), found = [];
  const keep = (time, frame, link) => found.length < MOST && found.push({ time, frame, link });
  const classic = { 0xa1b2c3d4: [true, 1e6], 0xd4c3b2a1: [false, 1e6], 0xa1b23c4d: [true, 1e9], 0x4d3cb2a1: [false, 1e9] }[magic];
  if (classic) {
    const [little, scale] = classic, link = view.getUint32(20, little) & 0xffff;
    for (let at = 24; at + 16 <= data.length;) {
      const size = view.getUint32(at + 8, little);
      if (at + 16 + size > data.length) break;
      keep(view.getUint32(at, little) + view.getUint32(at + 4, little) / scale, data.subarray(at + 16, at + 16 + size), link);
      at += 16 + size;
    }
  } else if (magic === 0x0a0d0d0a) {
    let little = true, ports = [];
    for (let at = 0; at + 12 <= data.length;) {
      if (view.getUint32(at, true) === 0x0a0d0d0a) { little = view.getUint32(at + 8, true) === 0x1a2b3c4d; ports = []; }
      const kind = view.getUint32(at, little), size = view.getUint32(at + 4, little);
      if (size < 12 || at + size > data.length) break;
      if (kind === 1) {
        let scale = 1e6;
        for (let o = at + 16; o + 4 <= at + size - 4;) {
          const code = view.getUint16(o, little), length = view.getUint16(o + 2, little);
          if (!code) break;
          if (code === 9) scale = data[o + 4] & 128 ? 2 ** (data[o + 4] & 127) : 10 ** data[o + 4];
          o += 4 + Math.ceil(length / 4) * 4;
        }
        ports.push({ link: view.getUint16(at + 8, little), scale });
      }
      if (kind === 6) {
        const port = ports[view.getUint32(at + 8, little)], length = view.getUint32(at + 20, little);
        if (port && 32 + length <= size) {
          keep((view.getUint32(at + 12, little) * 2 ** 32 + view.getUint32(at + 16, little)) / port.scale, data.subarray(at + 28, at + 28 + length), port.link);
        }
      }
      at += size;
    }
  } else throw new Error("format");
  if (!found.length) throw new Error("empty");
  return found.map((item, index) => decode(item, index + 1, found[0].time));
}

const hex = (data, sep = "") => [...data].map(b => b.toString(16).padStart(2, "0")).join(sep);
const v6 = data => {
  const groups = Array.from({ length: 8 }, (_, i) => (data[2 * i] << 8 | data[2 * i + 1]).toString(16));
  const gap = groups.join(":").match(/(?:^|:)0(?::0)+(?=:|$)/g)?.sort((a, b) => b.length - a.length)[0];
  return gap ? groups.join(":").replace(gap, "::").replace(/:{3,}/, "::") : groups.join(":");
};
const FLAGS = [[2, "SYN", "syn"], [1, "FIN", "fin"], [4, "RST", "reset"], [8, "PSH", "push"], [16, "ACK", "ack"], [32, "URG", "urg"]];
const TYPES = { 1: "A", 2: "NS", 5: "CNAME", 6: "SOA", 12: "PTR", 15: "MX", 16: "TXT", 28: "AAAA", 33: "SRV", 65: "HTTPS" };
const PORTS = { 67: "DHCP", 68: "DHCP", 123: "NTP", 1900: "SSDP", 443: "QUIC" };

function decode({ time, frame, link }, no, first) {
  const p = { no, time: time - first, length: frame.length, frame, src: "", dst: "", protocol: "DATA", info: "", layers: [], fields: {} };
  const get16 = at => frame[at] << 8 | frame[at + 1];
  const get32 = at => get16(at) * 65536 + get16(at + 2);
  const set = (key, value) => (p.fields[key] ??= []).push(value);
  const layer = (key, name, start, end, rows) => { set(key, true); p.layers.push({ name, start, end: Math.min(end, frame.length), rows }); };
  set("frame.number", no); set("frame.len", frame.length);
  try {
    let at = 0, kind = 0;
    if (link === 1) {
      const to = hex(frame.subarray(0, 6), ":"), from = hex(frame.subarray(6, 12), ":");
      kind = get16(12); at = 14;
      if (kind === 0x8100) { kind = get16(16); at = 18; }
      p.src = from; p.dst = to === "ff:ff:ff:ff:ff:ff" ? "Broadcast" : to; p.protocol = "ETH"; p.info = `Type 0x${kind.toString(16).padStart(4, "0")}`;
      set("eth.src", from); set("eth.dst", to); set("eth.addr", from); set("eth.addr", to);
      layer("eth", "Ethernet II", 0, at, [["Destination", to, 0, 6], ["Source", from, 6, 12], ["Type", `0x${kind.toString(16).padStart(4, "0")}`, at - 2, at]]);
    } else if (link === 113) { kind = get16(14); at = 16; } else if (link === 276) { kind = get16(0); at = 20; }
    else if (link === 101 || link === 12) kind = frame[0] >> 4 === 6 ? 0x86dd : 0x0800;
    else { p.info = `Link type ${link}`; return p; }

    if (kind === 0x0806) {
      const op = get16(at + 6), from = [...frame.subarray(at + 14, at + 18)].join("."), to = [...frame.subarray(at + 24, at + 28)].join(".");
      const owner = hex(frame.subarray(at + 8, at + 14), ":");
      p.protocol = "ARP"; p.info = op === 1 ? `Who has ${to}? Tell ${from}` : `${from} is at ${owner}`;
      set("arp.opcode", op); set("arp.src.proto_ipv4", from); set("arp.dst.proto_ipv4", to); set("arp.src.hw_mac", owner);
      layer("arp", "Address Resolution Protocol", at, at + 28, [["Opcode", op === 1 ? "request (1)" : `reply (${op})`, at + 6, at + 8],
        ["Sender MAC address", owner, at + 8, at + 14], ["Sender IP address", from, at + 14, at + 18],
        ["Target MAC address", hex(frame.subarray(at + 18, at + 24), ":"), at + 18, at + 24], ["Target IP address", to, at + 24, at + 28]]);
      return p;
    }
    let next, end = frame.length;
    if (kind === 0x0800) {
      const size = (frame[at] & 15) * 4;
      p.src = [...frame.subarray(at + 12, at + 16)].join("."); p.dst = [...frame.subarray(at + 16, at + 20)].join(".");
      next = frame[at + 9]; end = Math.min(end, at + get16(at + 2) || end);
      set("ip.src", p.src); set("ip.dst", p.dst); set("ip.addr", p.src); set("ip.addr", p.dst); set("ip.ttl", frame[at + 8]);
      layer("ip", "Internet Protocol Version 4", at, at + size, [["Total length", get16(at + 2), at + 2, at + 4], ["Time to live", frame[at + 8], at + 8, at + 9],
        ["Protocol", { 1: "ICMP (1)", 6: "TCP (6)", 17: "UDP (17)" }[next] ?? next, at + 9, at + 10], ["Source address", p.src, at + 12, at + 16], ["Destination address", p.dst, at + 16, at + 20]]);
      at += size;
    } else if (kind === 0x86dd) {
      p.src = v6(frame.subarray(at + 8, at + 24)); p.dst = v6(frame.subarray(at + 24, at + 40)); next = frame[at + 6];
      set("ipv6.src", p.src); set("ipv6.dst", p.dst); set("ipv6.addr", p.src); set("ipv6.addr", p.dst);
      layer("ipv6", "Internet Protocol Version 6", at, at + 40, [["Hop limit", frame[at + 7], at + 7, at + 8], ["Source address", p.src, at + 8, at + 24], ["Destination address", p.dst, at + 24, at + 40]]);
      at += 40;
    } else return p;

    if (next === 1 || next === 58) {
      const type = frame[at];
      p.protocol = next === 1 ? "ICMP" : "ICMPv6";
      p.info = { 0: "Echo (ping) reply", 3: "Destination unreachable", 8: "Echo (ping) request", 11: "Time-to-live exceeded", 128: "Echo (ping) request",
        129: "Echo (ping) reply", 135: "Neighbor Solicitation", 136: "Neighbor Advertisement" }[type] ?? `Type ${type}`;
      set("icmp.type", type);
      layer(p.protocol.toLowerCase(), "Internet Control Message Protocol", at, end, [["Type", type, at, at + 1], ["Code", frame[at + 1], at + 1, at + 2]]);
      return p;
    }
    if (next !== 6 && next !== 17) { p.protocol = "IP"; p.info = `Protocol ${next}`; return p; }

    const from = get16(at), to = get16(at + 2), which = next === 6 ? "tcp" : "udp";
    for (const [key, value] of [["srcport", from], ["dstport", to], ["port", from], ["port", to]]) set(`${which}.${key}`, value);
    let start;
    if (next === 6) {
      const flags = frame[at + 13], on = FLAGS.filter(([bit]) => flags & bit);
      start = at + (frame[at + 12] >> 4) * 4;
      for (const [bit, , key] of FLAGS) set(`tcp.flags.${key}`, flags & bit ? 1 : 0);
      set("tcp.len", Math.max(0, end - start));
      p.protocol = "TCP"; p.info = `${from} → ${to} [${on.map(([, name]) => name).join(", ")}] Seq=${get32(at + 4)} Ack=${get32(at + 8)} Win=${get16(at + 14)} Len=${Math.max(0, end - start)}`;
      layer("tcp", "Transmission Control Protocol", at, start, [["Source port", from, at, at + 2], ["Destination port", to, at + 2, at + 4], ["Sequence number", get32(at + 4), at + 4, at + 8],
        ["Acknowledgment number", get32(at + 8), at + 8, at + 12], ["Flags", on.map(([, name]) => name).join(", "), at + 13, at + 14], ["Window", get16(at + 14), at + 14, at + 16]]);
    } else {
      start = at + 8;
      p.protocol = "UDP"; p.info = `${from} → ${to} Len=${end - start}`;
      layer("udp", "User Datagram Protocol", at, start, [["Source port", from, at, at + 2], ["Destination port", to, at + 2, at + 4], ["Length", get16(at + 4), at + 4, at + 6]]);
    }
    if (start < end) payload(p, frame, start, end, which, from, to, { get16, set, layer });
  } catch { p.info ||= "Malformed packet"; }
  return p;
}

function payload(p, frame, start, end, which, from, to, { get16, set, layer }) {
  if ([from, to].some(port => port === 53 || port === 5353) && which === "udp") {
    const name = at => {
      const parts = [];
      let next = 0;
      for (let hops = 0; frame[at] && at < end && hops < 64; hops++) {
        if (frame[at] >= 192) { next ||= at + 2; at = start + (get16(at) & 0x3fff); continue; }
        parts.push(new TextDecoder().decode(frame.subarray(at + 1, at + 1 + frame[at]))); at += 1 + frame[at];
      }
      return [parts.join("."), next || at + 1];
    };
    const reply = Boolean(frame[start + 2] & 128), rows = [["Transaction ID", `0x${hex(frame.subarray(start, start + 2))}`, start, start + 2]];
    let at = start + 12, answers = [], [host, after] = name(at);
    const type = TYPES[get16(after)] ?? get16(after);
    rows.push(["Query", `${host} ${type}`, at, after + 4]); set("dns.qry.name", host); set("dns.flags.response", reply ? 1 : 0);
    at = after + 4;
    for (let i = 0; reply && i < Math.min(get16(start + 6), 20) && at < end; i++) {
      const [, body] = name(at), kind = get16(body), size = get16(body + 8), data = body + 10;
      const value = kind === 1 ? [...frame.subarray(data, data + 4)].join(".") : kind === 28 ? v6(frame.subarray(data, data + 16)) : [2, 5, 12].includes(kind) ? name(data)[0] : hex(frame.subarray(data, data + Math.min(size, 16)));
      answers.push(`${TYPES[kind] ?? kind} ${value}`); rows.push(["Answer", `${TYPES[kind] ?? kind} ${value}`, at, data + size]);
      if (kind === 1) set("dns.a", value);
      at = data + size;
    }
    p.protocol = "DNS"; p.info = `Standard query ${reply ? "response " : ""}${rows[0][1]} ${type} ${host}${answers.length ? " " + answers.join(" ") : ""}`;
    return layer("dns", "Domain Name System", start, end, rows);
  }
  const words = new TextDecoder("latin1").decode(frame.subarray(start, Math.min(end, start + 4096)));
  if (which === "tcp" && /^(GET|POST|PUT|HEAD|DELETE|OPTIONS|PATCH) \S+ HTTP\/|^HTTP\/1\.[01] \d{3}/.test(words)) {
    const [head, body = ""] = words.split("\r\n\r\n"), lines = head.split("\r\n"), rows = [];
    let at = start;
    for (const line of lines) { rows.push([rows.length ? line.split(": ")[0] : "Line", rows.length ? line.split(": ").slice(1).join(": ") : line, at, at + line.length]); at += line.length + 2; }
    if (body) rows.push(["Body", body.slice(0, 600), at + 2, end]);
    const request = lines[0].match(/^([A-Z]+) (\S+) HTTP/), code = lines[0].match(/^HTTP\/\S+ (\d+)/);
    if (request) { set("http.request", true); set("http.request.method", request[1]); set("http.request.uri", request[2]); }
    if (code) { set("http.response", true); set("http.response.code", +code[1]); }
    const host = lines.find(line => /^host:/i.test(line)); if (host) set("http.host", host.slice(5).trim());
    set("http.file_data", body); p.protocol = "HTTP"; p.info = lines[0] + (body && request ? `  (${body.length} bytes)` : "");
    return layer("http", "Hypertext Transfer Protocol", start, end, rows);
  }
  if (which === "tcp" && frame[start] === 22 && frame[start + 1] === 3) {
    const rows = [["Content type", "Handshake (22)", start, start + 1]];
    p.protocol = "TLS"; p.info = frame[start + 5] === 1 ? "Client Hello" : frame[start + 5] === 2 ? "Server Hello" : "Handshake";
    if (frame[start + 5] === 1) {
      let at = start + 43; at += 1 + frame[at]; at += 2 + get16(at); at += 1 + frame[at];
      const last = Math.min(end, at + 2 + get16(at));
      for (at += 2; at + 4 <= last; at += 4 + get16(at + 2)) {
        if (get16(at)) continue;
        const host = new TextDecoder().decode(frame.subarray(at + 9, at + 9 + get16(at + 7)));
        p.info += ` (SNI=${host})`; rows.push(["Server name", host, at + 9, at + 9 + get16(at + 7)]); set("tls.handshake.extensions_server_name", host);
      }
    }
    return layer("tls", "Transport Layer Security", start, end, rows);
  }
  if (which === "tcp" && frame[start] === 23 && frame[start + 1] === 3) {
    p.protocol = "TLS"; p.info = "Application Data";
    return layer("tls", "Transport Layer Security", start, end, [["Content type", "Application Data (23), encrypted", start, start + 1]]);
  }
  if (which === "udp" && (PORTS[from] || PORTS[to])) { p.protocol = PORTS[to] ?? PORTS[from]; set(p.protocol.toLowerCase(), true); }
  layer("data", "Data", start, end, [["Length", end - start, start, end]]);
}

// The everyday part of Wireshark's display filters.
export function filter(source) {
  const tokens = source.match(/"[^"]*"|&&|\|\||[!=<>]=|[()!<>]|[^\s()!=<>&|"]+/g) ?? [];
  if (!tokens.length) return () => true;
  let at = 0;
  const fail = () => { throw new Error("filter"); };
  const take = (...words) => (words.includes(tokens[at]) ? tokens[at++] : null);
  const any = () => { let left = all(); while (take("||", "or")) { const a = left, b = all(); left = p => a(p) || b(p); } return left; };
  const all = () => { let left = one(); while (take("&&", "and")) { const a = left, b = one(); left = p => a(p) && b(p); } return left; };
  const one = () => {
    if (take("!", "not")) { const test = one(); return p => !test(p); }
    if (take("(")) { const test = any(); if (!take(")")) fail(); return test; }
    const field = tokens[at++];
    if (!field || !/^[a-z][\w.]*$/i.test(field)) fail();
    const key = field.toLowerCase(), sign = take("==", "eq", "!=", "ne", ">", "gt", "<", "lt", ">=", "ge", "<=", "le", "contains");
    if (!sign) return p => key in p.fields && p.fields[key].some(Boolean);
    let wanted = tokens[at++];
    if (wanted === undefined || /^[()&|]/.test(wanted)) fail();
    wanted = wanted.replace(/^"|"$/g, "").toLowerCase();
    const test = {
      "==": v => String(v).toLowerCase() === wanted, "!=": v => String(v).toLowerCase() !== wanted, contains: v => String(v).toLowerCase().includes(wanted),
      ">": v => v > +wanted, "<": v => v < +wanted, ">=": v => v >= +wanted, "<=": v => v <= +wanted
    }[{ eq: "==", ne: "!=", gt: ">", lt: "<", ge: ">=", le: "<=" }[sign] ?? sign];
    if (test === undefined) fail();
    return p => key in p.fields && (["!=", "ne"].includes(sign) ? p.fields[key].every(test) : p.fields[key].some(test));
  };
  const test = any();
  if (at < tokens.length) fail();
  return test;
}

export const dump = (data, start = 0) => {
  const lines = [];
  for (let at = 0; at < data.length; at += 16) {
    const row = data.subarray(at, at + 16);
    lines.push(`${(start + at).toString(16).padStart(8, "0")}  ${hex(row.subarray(0, 8), " ").padEnd(23)}  ${hex(row.subarray(8), " ").padEnd(23)}  |${[...row].map(b => (b > 31 && b < 127 ? String.fromCharCode(b) : ".")).join("")}|`);
  }
  return lines.join("\n");
};
