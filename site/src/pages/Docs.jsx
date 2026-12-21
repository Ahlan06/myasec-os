import { DOCS, REPO } from "../data/content.js";

export function Docs() {
  return (
    <>
      <section className="tile light title">
        <h1>Documentation.</h1>
        <p className="lead">Les guides vivent dans le dépôt, à côté du code.</p>
      </section>
      <section className="column">
        {DOCS.map(([title, items]) => (
          <div className="docs" key={title}>
            <h2>{title}</h2>
            <ul>
              {items.map(([name, path, text]) => (
                <li key={path}><a href={`${REPO}/blob/main/${path}`}>{name}</a><p>{text}</p></li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}

const WAYS = [
  ["Signaler un problème", "Décrivez ce que vous avez fait, ce que vous attendiez et ce qui s’est passé.", "issues"],
  ["Proposer un changement", "Une tâche, une branche, une pull request relue avant la fusion.", "pulls"],
  ["Lire le code", "L’installeur, l’ISO et les applications sont ouverts.", ""]
];

export function Community() {
  return (
    <>
      <section className="tile dark title">
        <h1>Communauté.</h1>
        <p className="lead">Le projet démarre. Tout se passe sur GitHub.</p>
      </section>
      <section className="column">
        <div className="choices">
          {WAYS.map(([name, text, path]) => (
            <article key={name}>
              <h2>{name}</h2>
              <p>{text}</p>
              <a className="pill" href={`${REPO}/${path}`}>Ouvrir GitHub</a>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
