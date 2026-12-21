import { DOCS, REPO } from "../data/content.js";

function Group({ title, items }) {
  return (
    <>
      <h2>{title}</h2>
      <ul className="settings">
        {items.map(([name, href, text]) => (
          <li key={name}><a href={href}><b>{name}</b><span>{text}</span></a></li>
        ))}
      </ul>
    </>
  );
}

export function Docs() {
  return (
    <div className="page">
      <h1>Documentation</h1>
      <p className="intro">Les guides sont dans le dépôt, à côté du code.</p>
      {DOCS.map(([title, items]) => (
        <Group key={title} title={title}
          items={items.map(([name, path, text]) => [name, `${REPO}/blob/main/${path}`, text])} />
      ))}
    </div>
  );
}

const WAYS = [
  ["Signaler un problème", `${REPO}/issues`, "Ce que vous avez fait, ce que vous attendiez, ce qui s’est passé."],
  ["Proposer un changement", `${REPO}/pulls`, "Une tâche, une branche, une pull request relue avant la fusion."],
  ["Lire le code", REPO, "L’installeur, l’ISO et les applications sont ouverts."]
];

export function Community() {
  return (
    <div className="page">
      <h1>Communauté</h1>
      <p className="intro">Le projet démarre et tout se passe sur GitHub.</p>
      <Group title="Participer" items={WAYS} />
    </div>
  );
}
