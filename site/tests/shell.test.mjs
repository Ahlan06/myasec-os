import assert from "node:assert/strict";
import { test } from "node:test";
import { createShell } from "../src/lab/shell.js";
import * as mission from "../src/lab/mission.js";

const asked = [];
globalThis.fetch = async url => {
  asked.push(String(url));
  if (String(url).includes("blocked")) throw new TypeError("Failed to fetch");
  const data = String(url).includes("dns.google") ? { Status: 0, AD: true, Answer: [{ name: "example.com.", type: 15, TTL: 60, data: "0 ." }] }
    : String(url).includes("rdap.org") ? { ldhName: "EXAMPLE.ORG", events: [{ eventAction: "registration", eventDate: "1995-08-31T04:00:00Z" }], entities: [{ roles: ["registrar"], vcardArray: ["vcard", [["fn", {}, "text", "Registry"]]] }] } : { ip: "203.0.113.9" };
  return { ok: true, status: 200, headers: new Map([["content-type", "application/json"]]), json: async () => data, text: async () => JSON.stringify(data) };
};
const opened = [];
const shell = createShell({ open: (...args) => opened.push(args) });
const run = async line => (await shell.run(line)).text;

test("files, pipes and redirections", async () => {
  assert.match(await run("ls"), /example\.pcap {2}mission\.pcap/);
  assert.equal(await run("echo b > n.txt; echo a >> n.txt && sort n.txt | head -n 1"), "a");
  assert.equal(await run("echo 'one two' | wc -w"), "2");
  assert.equal(await run("printf | cat"), (await run("printf")));
  assert.match(await run("cat nothing && echo no"), /^cat: nothing: No such file$/);
  assert.match(await run("echo x > example.pcap"), /cannot write/);
  assert.match(await run("echo 'open"), /quote is missing/);
  assert.equal(await run("rm n.txt; ls | grep -c n.txt"), "0");
});

test("hashes and encodings", async () => {
  // SHA-256 of "abc" and a line break, as sha256sum gives it.
  assert.equal(await run("echo abc > h.txt; sha256sum h.txt; rm h.txt"), "edeaaff3f1774ad2888673770c6d64097e391bc362d7d6fb34982ddf0efd18cb  h.txt");
  assert.equal(await run("echo Myasec | base64 | base64 -d"), "Myasec");
  assert.match(await run("openssl rand -hex 8"), /^[0-9a-f]{16}$/);
});

test("Internet commands", async () => {
  assert.match(await run("dig example.com MX"), /status: NOERROR[\s\S]*example\.com\. +60 +IN {2}MX +0 \./);
  assert.match(asked.at(-1), /dns\.google\/resolve\?name=example\.com&type=MX$/);
  assert.equal(await run("dig +short example.com MX"), "0 .");
  await run("dig -x 192.0.2.7"); assert.match(asked.at(-1), /name=7\.2\.0\.192\.in-addr\.arpa&type=PTR/);
  assert.match(await run("whois example.org"), /Registrar: +Registry\nCreated: +1995-08-31/);
  assert.equal(await run("curl -s https://api.test/ | jq -r .ip"), "203.0.113.9");
  assert.match(await run("curl https://blocked.test"), /does not let other web pages read it/);
  assert.match(await run("curl file:///etc/passwd"), /only http and https/);
});

test("captures and the case", async () => {
  mission.restart();
  assert.equal((await run("tshark -r example.pcap")).split("\n").length, 3);
  assert.equal(await run("tshark -r mission.pcap -Y 'arp.opcode == 1' -T fields -e arp.src.proto_ipv4 | sort | uniq -c | sort -rn | head -n 1"), "     40 192.0.2.66");
  assert.match(await run("tshark -i eth0"), /cannot listen/);
  assert.match(await run("tshark -r README.txt"), /not a capture/);
  assert.match(await run("answer 192.0.2.10"), /Not that one/);
  assert.match(await run("answer 192.0.2.66"), /ARP scan/);
  assert.match(await run("answer 80 and 22"), /SSH/);
  assert.match(await run("answer sunflower7"), /Case solved/);
});

test("tools of the OS stay honest", async () => {
  assert.match(await run("docker --version"), /^docker \d+\.\d+.*package in the 0\.6\.1 ISO/);
  assert.match(await run("docker ps"), /cannot run in a web page/);
  assert.match(await run("nmap localhost"), /command not found/);
  assert.match(await run("constructor"), /command not found/);
  assert.match(await run("sudo rm -rf /"), /Nothing was deleted/);
  assert.deepEqual(opened.at(-1), ["recovery"]);
  assert.equal(shell.complete("tsh").line, "tshark ");
  assert.equal(shell.complete("tshark -r mis").line, "tshark -r mission.pcap ");
});
