import { DOCS, REPO } from "../data/content.js";
import Icon from "../components/Icon.jsx";

const LOOK = [["get", "#28a04a"], ["toolbox", "#0a7cff"], ["code", "#4a4a4f"]];

export function Docs() {
  return (
    <>
      <section className="tile light title">
        <h1>Documentation.</h1>
        <p className="lead">Les guides vivent dans le dépôt, à côté du code.</p>
      </section>
      <section className="column narrow">
        {DOCS.map(([title, items], group) => (
          <div className="settings" key={title}>
            <h2>{title}</h2>
            <ul>
              {items.map(([name, path, text]) => (
                <li key={path}>
                  <a href={`${REPO}/blob/main/${path}`}>
                    <Icon name={LOOK[group][0]} color={LOOK[group][1]} size={32} />
                    <span><b>{name}</b><small>{text}</small></span>
                  </a>
                </li>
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
