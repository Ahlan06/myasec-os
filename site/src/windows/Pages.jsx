import { DOCS, NEWS, REPO } from "../data/content.js";
import { THEMES } from "../data/themes.js";

export function News({ version }) {
  const item = NEWS.find(entry => entry.version === version);
  return (
    <article className="content" key={version}>
      <time>{item.date}</time>
      <h2>{item.title}</h2>
      <p>{item.text}</p>
      <p><a href={item.link}>Voir sur GitHub</a></p>
    </article>
  );
}

const Sheet = () => (
  <svg viewBox="0 0 48 60" aria-hidden="true">
    <path d="M3 4q0-3 3-3h26l13 13v42q0 3-3 3H6q-3 0-3-3z" fill="#fff" stroke="#0002" />
    <path d="M32 1v10q0 3 3 3h10z" fill="#dfe3ea" />
    <path d="M11 25h26M11 32h26M11 39h26M11 46h16" stroke="#b4bac5" strokeWidth="2" />
  </svg>
);

export function Docs({ group }) {
  return (
    <ul className="files">
      {DOCS.find(([title]) => title === group)[1].map(([name, path, text]) => (
        <li key={path}><a href={`${REPO}/blob/main/${path}`}><Sheet /><b>{name}</b><span>{text}</span></a></li>
      ))}
    </ul>
  );
}

const WAYS = [
  ["Signaler un problème", "Ce que vous avez fait, ce que vous attendiez, ce qui s’est passé.", `${REPO}/issues`],
  ["Proposer un changement", "Une tâche, une branche, une pull request relue avant la fusion.", `${REPO}/pulls`],
  ["Lire le code", "L’installeur, l’ISO et les applications sont ouverts.", REPO]
];

export function Community() {
  return (
    <div className="content">
      <ul className="ways">{WAYS.map(([name, text, href]) => <li key={name}><a href={href}>{name}</a><span>{text}</span></li>)}</ul>
      <p className="small">
        Code sous licence GPL-3.0-only. Les logiciels et visuels tiers gardent leurs licences. Projet indépendant, sans lien
        avec Apple ni avec Kali Linux.
      </p>
    </div>
  );
}

export function Appearance({ theme, setTheme }) {
  return (
    <div className="content looks" role="group" aria-label="Thème du bureau">
      {Object.entries(THEMES).map(([key, item]) => (
        <button key={key} aria-pressed={key === theme} onClick={() => setTheme(key)}>
          <img src={item.mini} width="420" height="236" alt="" />{item.name}
        </button>
      ))}
    </div>
  );
}
