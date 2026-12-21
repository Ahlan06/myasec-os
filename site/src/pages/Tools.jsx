import { useMemo, useState } from "react";
import catalog from "../../../packages/toolbox.json";

const NAMES = { cyber: "Cybersécurité", blue: "Blue Team", devops: "DevOps", cloud: "Cloud",
  devsecops: "DevSecOps", developer: "Développement", lab: "Home Lab" };

export default function Tools() {
  const [set, setSet] = useState("base");
  const [field, setField] = useState("all");
  const [query, setQuery] = useState("");

  const groups = useMemo(() => Object.entries(catalog[set])
    .filter(([key]) => field === "all" || key === field)
    .map(([key, list]) => [key, list.filter(name => name.includes(query.trim().toLowerCase()))])
    .filter(([, list]) => list.length), [set, field, query]);

  const choose = next => { setSet(next); setField("all"); };

  return (
    <>
      <section className="tile dark title">
        <h1>Les outils.</h1>
        <p className="lead">71 paquets dans l’image de base, et sept profils pour aller plus loin.</p>
      </section>
      <section className="column">
        <div className="filters">
          <div className="seg" role="group" aria-label="Ensemble de paquets">
            <button aria-pressed={set === "base"} onClick={() => choose("base")}>Image de base</button>
            <button aria-pressed={set === "profiles"} onClick={() => choose("profiles")}>Profils optionnels</button>
          </div>
          <label>
            <span className="hidden">Domaine</span>
            <select value={field} onChange={e => setField(e.target.value)}>
              <option value="all">Tous les domaines</option>
              {Object.keys(catalog[set]).map(key => <option key={key} value={key}>{NAMES[key]}</option>)}
            </select>
          </label>
          <label>
            <span className="hidden">Rechercher un paquet</span>
            <input type="search" placeholder="Rechercher un paquet" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
        </div>
        <p className="muted">Les noms sont ceux des paquets Arch Linux.</p>
        {groups.length === 0 && <p className="empty">Aucun paquet ne correspond à « {query} ».</p>}
        {groups.map(([key, list]) => (
          <div className="group" key={key}>
            <h2>{NAMES[key]}</h2>
            <ul>{list.map(name => <li key={name}>{name}</li>)}</ul>
          </div>
        ))}
      </section>
    </>
  );
}
