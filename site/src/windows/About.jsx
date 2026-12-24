import catalog from "../../../packages/toolbox.json";
import { REPO } from "../data/content.js";
import { RELEASE } from "../data/release.js";
import { useT } from "../i18n.jsx";

const total = Object.values(catalog.base).flat().length;

export default function About({ open }) {
  const t = useT();
  const facts = [
    ["Version", RELEASE.version],
    [t("System", "Système"), "Arch Linux, KDE Plasma 6"],
    [t("Software", "Logiciels"), t(`${total} packages included`, `${total} paquets inclus`)],
    [t("Hardware", "Matériel"), t("UEFI virtual machine", "Machine virtuelle UEFI")]
  ];
  return (
    <div className="about">
      <h2>Myasec OS</h2>
      <p>{t("A Linux desktop for security, DevOps and cloud work. You are on it now: open an app, change the theme.",
        "Un bureau Linux pour la sécurité, le DevOps et le cloud. Vous êtes dessus\u00a0: ouvrez une application, changez de thème.")}</p>
      <p className="buttons">
        <button className="primary" onClick={() => open("obtenir")}>{t("Try it in a VM", "Essayer en VM")}</button>
        <a className="button" href={REPO}>{t("Source code", "Code source")}</a>
      </p>
      <dl>{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      <p className="small">{t("Toolbox, Welcome and Recovery are the real apps, with sample data. Nothing gets installed here.",
        "Toolbox, Welcome et Recovery sont les vraies applications, avec des données d’exemple. Rien ne s’installe ici.")}</p>
    </div>
  );
}
