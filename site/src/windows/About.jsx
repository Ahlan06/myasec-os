import catalog from "../../../packages/toolbox.json";
import { REPO } from "../data/content.js";

const total = Object.values(catalog.base).flat().length;
const FACTS = [
  ["Version", "0.6 alpha"],
  ["Système", "Arch Linux, KDE Plasma 6"],
  ["Logiciels", `${total} paquets inclus`],
  ["Matériel", "Machine virtuelle UEFI"]
];

export default function About({ open }) {
  return (
    <div className="about">
      <h2>Myasec OS</h2>
      <p>Un bureau Linux pour la sécurité, le DevOps et le cloud. Vous êtes dessus{"\u00a0"}: ouvrez une application, changez de thème.</p>
      <p className="buttons">
        <button className="primary" onClick={() => open("obtenir")}>Essayer en VM</button>
        <a className="button" href={REPO}>Code source</a>
      </p>
      <dl>{FACTS.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      <p className="small">Toolbox, Welcome et Recovery sont les vraies applications, avec des données d’exemple. Rien ne s’installe ici.</p>
    </div>
  );
}
