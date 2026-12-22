import source from "../../../apps/toolbox/web/icons.js?raw";
import { THEMES } from "../data/themes.js";
import { useT } from "../i18n.jsx";

// The stroke icons drawn for the OS, read from its own file.
const paths = Object.fromEntries([...source.matchAll(/(\w+):\s*"([^"]+)"/g)].map(m => [m[1], m[2]]));

export const Icon = ({ name }) => (
  <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>
);

export const Logo = () => (
  <svg className="logo" viewBox="0 0 64 64" aria-hidden="true">
    <path fill="currentColor" d="M2 51 12 9 32 28 52 9 62 51 43 38 32 51 21 38Z" />
  </svg>
);

const Clock = () => (
  <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.4 7.1M3 5v6h6M12 7v5l3 2" /></svg>
);

const Drive = () => (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M12 34 18 14h28l6 20z" fill="#e9ebef" />
    <rect x="9" y="33" width="46" height="19" rx="5" fill="#c3c8d1" />
    <circle cx="47" cy="42.500" r="2.300" fill="#2fb457" />
    <path d="M32 6v19m-7-7 7 7 7-7" fill="none" stroke="#1675e0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Folder = () => (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M4 16q0-5 5-5h14l6 6h26q5 0 5 5v26H4z" fill="#3b95e8" />
    <path d="M4 25q0-4 4-4h48q4 0 4 4v24q0 5-5 5H9q-5 0-5-5z" fill="#74bcfa" />
  </svg>
);

const Thirds = () => (
  <span className="thirds">
    {Object.values(THEMES).map(t => <i key={t.name} style={{ backgroundImage: `url("${t.mini}")` }} />)}
  </span>
);

const Globe = () => (
  <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m0 0h18M12 3c3 3 3.600 6 3.600 9s-.6 6-3.600 9c-3-3-3.600-6-3.600-9s.6-6 3.600-9" /></svg>
);

const Hello = () => <b>{useT()("Hello", "Salut")}</b>;

export const APP_ICONS = {
  accueil: <span className="tile ink"><Logo /></span>,
  outils: <span className="tile blue"><Icon name="workspace" /></span>,
  terminal: <span className="tile night"><Icon name="terminal" /></span>,
  internet: <span className="tile globe"><Globe /></span>,
  wireshark: <span className="tile shore"><Icon name="wave" /></span>,
  welcome: <span className="tile sky"><Hello /></span>,
  recovery: <span className="tile green"><Clock /></span>,
  apparence: <span className="tile"><Thirds /></span>,
  obtenir: <span className="tile steel"><Drive /></span>,
  actualites: <span className="tile paper"><b>0.6</b></span>,
  documentation: <span className="tile bare"><Folder /></span>
};
