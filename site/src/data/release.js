import { REPO } from "./content.js";

// The image offered by the download page. For a new version, change this file only.
// digest: published by GitHub for the archive, see /actions/runs/<run>/artifacts in its API.
const run = 51093288852, artifact = 17563489429;
export const RELEASE = {
  version: "0.6.1 Alpha",
  date: ["December 22, 2026", "22 décembre 2026"],
  file: "myasec-os-0.6.1-alpha-x86_64.zip",
  iso: "myasec-os-0.6.1-alpha-x86_64.iso",
  bytes: 2818353541,
  digest: "d04c4c168b9980ded9d36576f7bea2e9c1ab6dba436440da56934a8d9f446019",
  url: `${REPO}/actions/runs/${run}/artifacts/${artifact}`,
  // GitHub gives this kind of file to signed-in visitors only. Set to false for a public address.
  account: true
};
