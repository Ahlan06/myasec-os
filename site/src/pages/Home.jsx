import { useState } from "react";
import { NEWS } from "../data/content.js";
import eclipse from "../assets/eclipse.jpg";
import azur from "../assets/azur.jpg";
import aurore from "../assets/aurore.jpg";
import toolboxDark from "../assets/toolbox-dark.webp";
import toolboxLight from "../assets/toolbox-light.webp";
import profiles from "../assets/profiles-light.webp";
import welcome from "../assets/welcome-dark.webp";
import recovery from "../assets/recovery-light.webp";
import recoveryDark from "../assets/recovery-dark.webp";

const THEMES = {
  eclipse: ["Éclipse", eclipse, toolboxDark, "#6a4df4"],
  azur: ["Azur", azur, toolboxLight, "#0a84d8"],
  aurore: ["Aurore", aurore, recovery, "#ee7450"]
};

function Links({ primary, secondary }) {
  return (
    <p className="links">
      <a className="pill" href={primary[1]}>{primary[0]}</a>
      <a className="pill outline" href={secondary[1]}>{secondary[0]}</a>
    </p>
  );
}

export default function Home() {
  const [theme, setTheme] = useState("eclipse");
  const [name, wall, screen] = THEMES[theme];
  return (
    <>
      <section className="tile dark hero">
        <h1>Myasec OS</h1>
        <p className="lead">Sécurité, DevOps et cloud. Prêts au démarrage.</p>
        <Links primary={["Obtenir Myasec", "#obtenir"]} secondary={["Voir les outils", "#outils"]} />
        <div className="desk" style={{ backgroundImage: `url(${eclipse})` }}>
          <img src={toolboxDark} width="1517" height="982" alt="Myasec Toolbox ouvert sur le bureau Éclipse" />
        </div>
      </section>

      <section className="tile light">
        <h2>Toolbox.</h2>
        <p className="lead">Vos outils, rangés par métier.</p>
        <Links primary={["Parcourir", "#outils"]} secondary={["Essayer", "#obtenir"]} />
        <img className="shot" src={toolboxLight} width="1517" height="982" loading="lazy" alt="Toolbox en thème clair" />
      </section>

      <div className="grid">
        <section className="tile dark">
          <h2>Welcome.</h2>
          <p className="lead">Cinq écrans et c’est réglé.</p>
          <img className="shot" src={welcome} width="1517" height="982" loading="lazy" alt="Choix du thème dans Myasec Welcome" />
        </section>
        <section className="tile light">
          <h2>Profils.</h2>
          <p className="lead">Ajoutez seulement ce qu’il vous faut.</p>
          <img className="shot" src={profiles} width="1517" height="982" loading="lazy" alt="Les sept profils de Toolbox" />
        </section>
        <section className="tile light">
          <h2>Recovery.</h2>
          <p className="lead">Une mise à jour tourne mal ? Revenez en arrière.</p>
          <img className="shot" src={recoveryDark} width="1517" height="982" loading="lazy" alt="Liste des points de restauration" />
        </section>
        <section className="tile dark firewall">
          <h2>Pare-feu.</h2>
          <p className="lead">Sur le système installé, les connexions entrantes sont refusées.</p>
          <p className="small">Les ports publiés par Docker ne passent pas par ces règles.</p>
        </section>
      </div>

      <section className="tile dark themes">
        <h2>Trois ambiances.</h2>
        <p className="lead">{name}</p>
        <div className="desk" style={{ backgroundImage: `url(${wall})` }}>
          <img src={screen} width="1517" height="982" loading="lazy" alt={`Une fenêtre sur le bureau ${name}`} />
        </div>
        <div className="swatches" role="group" aria-label="Thème du bureau">
          {Object.entries(THEMES).map(([key, [label, , , color]]) => (
            <button key={key} style={{ background: color }} aria-pressed={key === theme} aria-label={label} title={label}
              onClick={() => setTheme(key)} />
          ))}
        </div>
      </section>

      <section className="tile light news">
        <h2>Quoi de neuf.</h2>
        <div className="cards">
          {NEWS.slice(0, 3).map(item => (
            <a key={item.version} href="#actualites">
              <span>{item.date}</span>
              <h3>{item.title}</h3>
              <p>Myasec OS {item.version}</p>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
