import { useState } from "react";
import catalog from "../../../packages/toolbox.json";
import { FIELDS } from "../data/fields.js";

const SETS = [["base", "Dans l’image"], ["profiles", "Profils à ajouter"]];

export default function Tools() {
  const [set, setSet] = useState("base");
  const [query, setQuery] = useState("");

  const needle = query.trim().toLowerCase();
  const groups = Object.entries(catalog[set])
    .map(([key, list]) => [key, list.filter(name => name.includes(needle))])
    .filter(([, list]) => list.length);
  // A package can belong to several profiles: count it once.
  const count = new Set(groups.flatMap(([, list]) => list)).size;

  return (
    <div className="page">
      <h1>Outils</h1>
      <p className="intro">
        {set === "base"
          ? "Ces paquets Arch Linux sont dans l’ISO, sans rien à télécharger. Les dépendances ne sont pas comptées."
          : "Ces profils s’installent depuis Toolbox, avec une connexion. Vous pouvez en combiner plusieurs."}
      </p>
      <div className="filter">
        <div className="switch" role="group" aria-label="Ensemble de paquets">
          {SETS.map(([key, label]) => (
            <button key={key} aria-pressed={set === key} onClick={() => setSet(key)}>{label}</button>
          ))}
        </div>
        <input type="search" aria-label="Chercher un paquet" placeholder="Chercher un paquet"
          value={query} onChange={e => setQuery(e.target.value)} />
        <span className="note" aria-live="polite">{count} paquet{count > 1 ? "s" : ""}</span>
      </div>
      {groups.map(([key, list]) => (
        <section className="group" key={key}>
          <h2>{FIELDS[key]}</h2>
          <ul>{list.map(name => <li key={name}>{name}</li>)}</ul>
        </section>
      ))}
      {!groups.length && (
        <p className="empty">
          Aucun paquet ne correspond à « {query} ». <button className="link" onClick={() => setQuery("")}>Effacer la recherche</button>
        </p>
      )}
    </div>
  );
}
