import { REPO } from "../data/content.js";

const READY = [
  ["Machine virtuelle", "UEFI x86-64, 2 cœurs, 4 Gio de mémoire, Secure Boot désactivé.", "iso/README.md", "Préparer la VM"],
  ["ISO Live", "Démarrez sans installer, réseau débranché si vous le souhaitez.", "iso/README.md", "Construire l’ISO"],
  ["Installation", "Sur un disque virtuel vierge de 48 Gio, avec Calamares.", "docs/installation-vm.md", "Suivre le guide"]
];
const LATER = ["PC physique", "Clé USB", "ARM", "WSL", "Conteneurs", "Cloud", "Mobile"];

export default function Get() {
  return (
    <>
      <section className="tile light title">
        <h1>Obtenir Myasec.</h1>
        <p className="lead">Il n’y a pas encore d’image publiée : l’ISO se construit depuis le dépôt.</p>
      </section>
      <section className="column">
        <div className="choices">
          {READY.map(([name, text, path, action]) => (
            <article key={name}>
              <h2>{name}</h2>
              <p>{text}</p>
              <a className="pill" href={`${REPO}/blob/main/${path}`}>{action}</a>
            </article>
          ))}
        </div>
        <h2 className="sub">Pas encore pris en charge</h2>
        <p className="muted">Ces formats ne sont ni proposés ni testés aujourd’hui.</p>
        <ul className="chips">{LATER.map(item => <li key={item}>{item}</li>)}</ul>
      </section>
    </>
  );
}
