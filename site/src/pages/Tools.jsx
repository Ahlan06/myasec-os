import { useMemo, useState } from "react";
import catalog from "../../../packages/toolbox.json";
import { FIELDS } from "../data/fields.js";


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
    <div className="page">
      <h1>Outils</h1>
      <p className="lead">71 paquets dans l’image de base, et sept profils pour aller plus loin.</p>
      <div className="filters">
        <div className="seg" role="group" aria-label="Ensemble de paquets">
          <button aria-pressed={set === "base"} onClick={() => choose("base")}>Image de base</button>
          <button aria-pressed={set === "profiles"} onClick={() => choose("profiles")}>Profils optionnels</button>
        </div>
        <select aria-label="Domaine" value={field} onChange={e => setField(e.target.value)}>
          <option value="all">Tous les domaines</option>
          {Object.keys(catalog[set]).map(key => <option key={key} value={key}>{FIELDS[key]}</option>)}
        </select>
        <input type="search" aria-label="Rechercher un paquet" placeholder="Rechercher un paquet"
          value={query} onChange={e => setQuery(e.target.value)} />
      </div>
      {groups.length === 0 && <p className="empty">Aucun paquet ne correspond à «{"\u00a0"}{query}{"\u00a0"}».</p>}
      {groups.map(([key, list]) => (
        <section className="row" key={key}>
          <h2>{FIELDS[key]}</h2>
          <ul className="names">{list.map(name => <li key={name}>{name}</li>)}</ul>
        </section>
      ))}
      <p className="muted">Les noms sont ceux des paquets Arch Linux.</p>
    </div>
  );
}
