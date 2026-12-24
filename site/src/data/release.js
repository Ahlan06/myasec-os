import { REPO } from "./content.js";

// The image offered by the download page. For a new version, change this file only.
// digest: published by GitHub for the archive, see /actions/runs/<run>/artifacts in its API.
const run = 51659323831, artifact = 17799965429;
export const RELEASE = {
  version: "0.7 Beta",
  date: ["December 24, 2026", "24 décembre 2026"],
  file: "myasec-os-0.7-beta-x86_64.zip",
  iso: "myasec-os-0.7-beta-x86_64.iso",
  bytes: 3042771324,
  digest: "3d2790639234448e057ec6251a611b0025e5a7f5ef93465a440cac236a264b7a",
  url: `${REPO}/actions/runs/${run}/artifacts/${artifact}`,
  // GitHub gives this kind of file to signed-in visitors only. Set to false for a public address.
  account: true
};
