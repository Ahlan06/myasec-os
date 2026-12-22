import { example, mission } from "./capture.js";

// A small home folder, shared by the terminal, Kate and Wireshark. Texts are kept in this browser only.
const KEY = "myasec-files";
const files = new Map();
const watchers = new Set();
const captures = { "example.pcap": example, "mission.pcap": mission };

const README = `Myasec OS lab

This folder lives in your browser. Try:
  tshark -r example.pcap
  dig example.com MX
  whois example.com
  mission
`;
files.set("README.txt", README);
try {
  for (const [name, text] of Object.entries(JSON.parse(localStorage.getItem(KEY)) ?? {})) if (typeof text === "string") files.set(name, text);
} catch { /* Private browsing: files last for this visit. */ }

const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...files].filter(([, data]) => typeof data === "string" && data !== README)))); } catch { /* Same. */ }
  watchers.forEach(tell => tell());
};

export const names = () => [...new Set([...Object.keys(captures), ...files.keys()])].sort();
export const read = name => files.get(name) ?? captures[name]?.();
export const write = (name, data) => {
  if (!/^[\w][\w .-]{0,60}$/.test(name) || name in captures) throw new Error("name");
  if (data.length > 200000) throw new Error("size");
  files.set(name, data); save();
};
export const remove = name => { const known = files.delete(name); if (known) save(); return known; };
export const watch = tell => { watchers.add(tell); return () => watchers.delete(tell); };
export const bytes = data => (typeof data === "string" ? new TextEncoder().encode(data) : data);
