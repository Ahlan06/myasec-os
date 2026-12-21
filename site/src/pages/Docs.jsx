import { DOCS, REPO } from "../data/content.js";

function Links({ items }) {
  return (
    <ul className="links">
      {items.map(([name, text, href]) => <li key={name}><a href={href}>{name}</a><p>{text}</p></li>)}
    </ul>
  );
}

export function Docs() {
  return (
    <div className="page">
      <h1>Documentation</h1>
      <p className="lead">Les guides sont dans le dépôt, à côté du code.</p>
      {DOCS.map(([title, items]) => (
        <section className="row" key={title}>
          <h2>{title}</h2>
          <Links items={items.map(([name, path, text]) => [name, text, `${REPO}/blob/main/${path}`])} />
        </section>
      ))}
    </div>
  );
}

const WAYS = [
  ["Signaler un problème", "Décrivez ce que vous avez fait, ce que vous attendiez et ce qui s’est passé.", `${REPO}/issues`],
  ["Proposer un changement", "Une tâche, une branche, une pull request relue avant la fusion.", `${REPO}/pulls`],
  ["Lire le code", "L’installeur, l’ISO et les applications sont ouverts.", REPO]
];

export function Community() {
  return (
    <div className="page">
      <h1>Communauté</h1>
      <p className="lead">Le projet démarre et tout se passe sur GitHub.</p>
      <section className="row">
        <h2>Participer</h2>
        <Links items={WAYS} />
      </section>
    </div>
  );
}
