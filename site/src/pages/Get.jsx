import { REPO } from "../data/content.js";

// A real sequence, hence the numbers.
const STEPS = [
  ["Préparer la machine virtuelle", "UEFI x86-64, 2 cœurs, 4 Gio de mémoire, Secure Boot désactivé.", "docs/installation-vm.md", "Réglages de la VM"],
  ["Construire l’ISO", "Elle démarre sans rien installer, réseau débranché si vous le souhaitez.", "iso/README.md", "Guide de construction"],
  ["Installer", "Sur un disque virtuel vierge de 48 Gio, qui sera effacé. L’installeur demande la langue, le fuseau horaire et le clavier.", "docs/installation-vm.md", "Guide d’installation"]
];

export default function Get() {
  return (
    <div className="page">
      <h1>Obtenir Myasec</h1>
      <p className="lead">Il n’y a pas encore d’image publiée{"\u00a0"}: l’ISO se construit depuis le dépôt.</p>
      <ol className="steps">
        {STEPS.map(([name, text, path, action]) => (
          <li key={name}>
            <h2>{name}</h2>
            <p>{text}</p>
            <a href={`${REPO}/blob/main/${path}`}>{action}</a>
          </li>
        ))}
      </ol>
      <section className="row">
        <h2>Pas encore pris en charge</h2>
        <p>PC physique, clé USB, ARM, WSL, conteneurs, cloud et mobile ne sont ni proposés ni testés aujourd’hui.</p>
      </section>
    </div>
  );
}
