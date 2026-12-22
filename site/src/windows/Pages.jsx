import { DOCS, NEWS, REPO, inEnglish } from "../data/content.js";
import { THEMES } from "../data/themes.js";
import { useT } from "../i18n.jsx";

export function News({ version }) {
  const t = useT();
  const item = NEWS.find(entry => entry.version === version);
  return (
    <article className="content" key={version}>
      <time>{t(...item.date)}</time>
      <h2>{t(...item.title)}</h2>
      <p>{t(...item.text)}</p>
      <p><a href={t(inEnglish(item.link), item.link)}>{t("View on GitHub", "Voir sur GitHub")}</a></p>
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
  const t = useT();
  return (
    <ul className="files">
      {DOCS.find(item => item.id === group).files.map(([path, name, text]) => (
        <li key={path}><a href={`${REPO}/blob/main/${t(inEnglish(path), path)}`}><Sheet /><b>{t(...name)}</b><span>{t(...text)}</span></a></li>
      ))}
      {t(<li className="small wide">The specification is written in French.</li>, null)}
    </ul>
  );
}

const WAYS = [
  [["Report a problem", "Signaler un problème"], ["What you did, what you expected, what happened.", "Ce que vous avez fait, ce que vous attendiez, ce qui s’est passé."], `${REPO}/issues`],
  [["Suggest a change", "Proposer un changement"], ["One task, one branch, one pull request reviewed before merging.", "Une tâche, une branche, une pull request relue avant la fusion."], `${REPO}/pulls`],
  [["Read the code", "Lire le code"], ["The installer, the ISO and the apps are open.", "L’installeur, l’ISO et les applications sont ouverts."], REPO]
];

export function Community() {
  const t = useT();
  return (
    <div className="content">
      <ul className="ways">{WAYS.map(([name, text, href]) => <li key={href}><a href={href}>{t(...name)}</a><span>{t(...text)}</span></li>)}</ul>
      <p className="small">
        {t("Code licensed under GPL-3.0-only. Third-party software and artwork keep their own licenses. Independent project, not affiliated with Apple or Kali Linux.",
          "Code sous licence GPL-3.0-only. Les logiciels et visuels tiers gardent leurs licences. Projet indépendant, sans lien avec Apple ni avec Kali Linux.")}
      </p>
    </div>
  );
}

export function Appearance({ theme, setTheme }) {
  const t = useT();
  return (
    <div className="content looks" role="group" aria-label={t("Desktop theme", "Thème du bureau")}>
      {Object.entries(THEMES).map(([key, item]) => (
        <button key={key} aria-pressed={key === theme} onClick={() => setTheme(key)}>
          <img src={item.mini} width="420" height="236" alt="" />{item.name}
        </button>
      ))}
    </div>
  );
}
