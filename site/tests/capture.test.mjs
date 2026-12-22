// node --test tests/   The last test compares with the real TShark when it is installed.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ANSWERS, example, filter, mission, read } from "../src/lab/capture.js";

const FILTERS = ["arp", "dns", "http", "tcp", "udp", "ip.addr == 192.0.2.66", "ip.src == 192.0.2.66 && tcp.flags.syn == 1", "arp.opcode == 2",
  "tcp.port == 80 and not http", "http.request.method == POST", "tcp.flags.syn == 1 && tcp.flags.ack == 1", "arp.src.proto_ipv4 == 192.0.2.66",
  "(dns || arp) && frame.number < 10", "http.response.code >= 400", "ip.addr != 192.0.2.66", "http.request.uri contains login", "!(tcp || arp)", "tcp.dstport == 443"];

test("the mission can be solved with filters", () => {
  const packets = read(mission()), find = rule => packets.filter(filter(rule));
  const asked = Map.groupBy(find("arp.opcode == 1"), p => p.fields["arp.src.proto_ipv4"][0]);
  assert.equal([...asked].sort((a, b) => b[1].length - a[1].length)[0][0], ANSWERS[0]);
  assert.deepEqual([...new Set(find("tcp.flags.syn == 1 && tcp.flags.ack == 1 && ip.dst == 192.0.2.66").map(p => String(p.fields["tcp.srcport"][0])))], ANSWERS[1]);
  const last = find("http.request.method == POST").at(-1);
  assert.match(last.fields["http.file_data"][0], new RegExp(`password=${ANSWERS[2]}$`));
});

test("bad files and filters are refused", () => {
  assert.throws(() => read(new Uint8Array(100)), /format/);
  assert.throws(() => read(example().subarray(0, 24)), /empty/);
  for (const rule of ["tcp &&", "(arp", "ip.src ==", "== 3", "tcp udp"]) assert.throws(() => filter(rule), /filter/, rule);
  // Any cut must be survived: captures from elsewhere can be damaged.
  const whole = mission();
  for (let size = 41; size < whole.length; size += 97) read(whole.subarray(0, size + 200));
  const noise = whole.slice();
  for (let at = 60; at < noise.length; at += 13) noise[at] ^= at & 255;
  try { read(noise); } catch (error) { assert.match(error.message, /format|empty/); }
});

test("same reading as TShark", { skip: spawnSync("tshark", ["--version"]).error && "TShark is not installed" }, () => {
  const folder = mkdtempSync(join(tmpdir(), "lab-"));
  for (const [name, data] of Object.entries({ example: example(), mission: mission() })) {
    const file = join(folder, name + ".pcap"), again = join(folder, name + ".pcapng");
    writeFileSync(file, data);
    const run = (...args) => execFileSync("tshark", ["-n", "-r", file, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").filter(Boolean);
    const packets = read(data);
    assert.deepEqual(packets.map(p => `${p.no}\t${p.protocol}\t${p.length}`), run("-T", "fields", "-e", "frame.number", "-e", "_ws.col.Protocol", "-e", "frame.len"));
    for (const rule of FILTERS) assert.deepEqual(packets.filter(filter(rule)).map(p => String(p.no)), run("-Y", rule, "-T", "fields", "-e", "frame.number"), rule);
    run("-F", "pcapng", "-w", again);
    assert.deepEqual(read(execFileSync("cat", [again])).map(p => p.info), packets.map(p => p.info));
  }
});
