import { useState } from "react";
import catalog from "../../../packages/toolbox.json";
import Icon from "../components/Icon.jsx";

const FIELDS = {
  cyber: ["Cybersécurité", "shield", "#e0453a"], blue: ["Blue Team", "shield", "#0a7cff"],
  devops: ["DevOps", "code", "#5e5ce6"], cloud: ["Cloud", "cloud", "#1c9bd8"],
  devsecops: ["DevSecOps", "box", "#8944ab"], developer: ["Développement", "terminal", "#4a4a4f"],
  lab: ["Home Lab", "lab", "#28a04a"]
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
      <section className="tile light title">
        <h1>Les outils.</h1>
        <p className="lead">71 paquets dans l’image de base, et sept profils pour aller plus loin.</p>
      </section>
      <section className="column finder-wrap">
        <div className="finder">
          <aside>
            <div className="lights" aria-hidden="true"><i /><i /><i /></div>
            <p>Domaines</p>
            <ul>
              <li>
                <button aria-pressed={field === "all"} onClick={() => setField("all")}>
                  <Icon name="toolbox" color="#8e8e93" size={20} />Tous
                </button>
              </li>
              {Object.keys(catalog[set]).map(key => (
                <li key={key}>
                  <button aria-pressed={field === key} onClick={() => setField(key)}>
                    <Icon name={FIELDS[key][1]} color={FIELDS[key][2]} size={20} />{FIELDS[key][0]}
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
                  <Icon name={FIELDS[key][1]} color={FIELDS[key][2]} size={22} />
                  <span>{name}</span><small>{FIELDS[key][0]}</small>
                </li>
              ))}
            </ul>
            {rows.length === 0 && <p className="empty">Aucun paquet ne correspond à « {query} ».</p>}
            <p className="status" aria-live="polite">{rows.length} élément{rows.length > 1 ? "s" : ""}</p>
          </div>
        </div>
      </section>
    </>
  );
}
