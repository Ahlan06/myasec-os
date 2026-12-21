import { useState } from "react";
import catalog from "../../../packages/toolbox.json";
import Glyph from "../components/Glyph.jsx";

const FIELDS = {
  cyber: "Cybersécurité", blue: "Blue Team", devops: "DevOps", cloud: "Cloud",
  devsecops: "DevSecOps", developer: "Développement", lab: "Home Lab"
};
const SETS = [["base", "Image de base"], ["profiles", "Profils"]];

// The catalogue, presented as a Finder window.
export default function Tools() {
  const [set, setSet] = useState("base");
  const [field, setField] = useState("all");
  const [query, setQuery] = useState("");

  const needle = query.trim().toLowerCase();
  const rows = Object.entries(catalog[set])
    .filter(([key]) => field === "all" || key === field)
    .flatMap(([key, list]) => list.filter(name => name.includes(needle)).map(name => [name, key]));

  const choose = next => { setSet(next); setField("all"); };

  return (
    <>
      <div className="page wide">
        <h1>Outils</h1>
        <p className="intro">71 paquets dans l’image de base, et sept profils à ajouter.</p>
        <div className="finder">
          <aside>
            <div className="lights" aria-hidden="true"><i /><i /><i /></div>
            <p>Domaines</p>
            <ul>
              <li>
                <button aria-pressed={field === "all"} onClick={() => setField("all")}>
                  <Glyph name="all" />Tous
                </button>
              </li>
              {Object.keys(catalog[set]).map(key => (
                <li key={key}>
                  <button aria-pressed={field === key} onClick={() => setField(key)}>
                    <Glyph name={key} />{FIELDS[key]}
                  </button>
                </li>
              ))}
            </ul>
          </aside>
          <div className="pane">
            <div className="toolbar">
              <div className="seg" role="group" aria-label="Ensemble de paquets">
                {SETS.map(([key, label]) => <button key={key} aria-pressed={set === key} onClick={() => choose(key)}>{label}</button>)}
              </div>
              <input type="search" aria-label="Rechercher un paquet" placeholder="Rechercher"
                value={query} onChange={e => setQuery(e.target.value)} />
            </div>
            <div className="heading" aria-hidden="true"><span>Paquet Arch Linux</span><span>Domaine</span></div>
            <ul className="files">
              {rows.map(([name, key]) => (
                <li key={key + name}>
                  <span>{name}</span><small>{FIELDS[key]}</small>
                </li>
              ))}
            </ul>
            {rows.length === 0 && <p className="empty">Aucun paquet ne correspond à « {query} ».</p>}
            <p className="status" aria-live="polite">{rows.length} élément{rows.length > 1 ? "s" : ""}</p>
          </div>
        </div>
      </div>
    </>
  );
}
