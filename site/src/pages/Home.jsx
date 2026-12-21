import { useState } from "react";
import { NEWS } from "../data/content.js";
import Desktop from "../components/Desktop.jsx";
import eclipse from "../assets/eclipse.webp";
import azur from "../assets/azur.webp";
import aurore from "../assets/aurore.webp";
import toolbox from "../assets/toolbox-dark.webp";
import toolboxGrid from "../assets/toolbox-grid.webp";
import recovery from "../assets/recovery-dark.webp";
import welcomeDark from "../assets/welcome-dark.webp";
import welcomeLight from "../assets/welcome-light.webp";
import welcomeAurore from "../assets/welcome-aurore.webp";
import themesDetail from "../assets/detail-themes.webp";
import profilesDetail from "../assets/detail-profiles.webp";
import recoveryDetail from "../assets/detail-recovery.webp";

const THEMES = {
  eclipse: ["Éclipse", eclipse, welcomeDark, "#6a4df4"],
  azur: ["Azur", azur, welcomeLight, "#0a84d8"],
  aurore: ["Aurore", aurore, welcomeAurore, "#ee7450"]
};

function Links({ primary, secondary }) {
  return (
    <p className="links">
      <a className="pill" href={primary[1]}>{primary[0]}</a>
      <a className="pill outline" href={secondary[1]}>{secondary[0]}</a>
    </p>
  );
}

const Window = ({ src, alt, className = "" }) =>
  <img className={`window ${className}`} src={src} width="2086" height="1351" alt={alt} />;

export default function Home() {
  const [theme, setTheme] = useState("eclipse");
  const [name, wall, screen] = THEMES[theme];
  return (
    <>
      <section className="tile dark hero">
        <h1>Myasec OS</h1>
        <p className="lead">Sécurité, DevOps et cloud. Prêts au démarrage.</p>
        <Links primary={["Obtenir Myasec", "#obtenir"]} secondary={["Voir les outils", "#outils"]} />
        <Desktop wallpaper={eclipse} app="Myasec Toolbox" dock>
          <Window src={recovery} alt="" className="back" />
          <Window src={toolbox} alt="Myasec Toolbox ouvert sur le bureau Éclipse" className="front" />
        </Desktop>
      </section>

      <section className="tile light">
        <h2>Toolbox.</h2>
        <p className="lead">Vos outils, rangés par métier.</p>
        <Links primary={["Parcourir", "#outils"]} secondary={["Essayer", "#obtenir"]} />
        <img className="shot" src={toolboxGrid} width="2086" height="1351" loading="lazy"
          alt="Tous les outils de Toolbox, affichés en grille" />
      </section>

      <div className="grid">
        <section className="tile dark">
          <header><h2>Welcome.</h2><p className="lead">Cinq écrans et c’est réglé.</p></header>
          <img className="detail" src={themesDetail} width="1080" height="536" loading="lazy" alt="Le choix du thème dans Welcome" />
        </section>
        <section className="tile light">
          <header><h2>Profils.</h2><p className="lead">Ajoutez seulement ce qu’il vous faut.</p></header>
          <img className="detail bleed" src={profilesDetail} width="1064" height="776" loading="lazy" alt="Les profils proposés par Toolbox" />
        </section>
        <section className="tile light">
          <header><h2>Recovery.</h2><p className="lead">Une mise à jour tourne mal ? Revenez en arrière.</p></header>
          <img className="detail" src={recoveryDetail} width="1088" height="444" loading="lazy" alt="Trois points de restauration" />
        </section>
        <section className="tile dark">
          <header><h2>Pare-feu.</h2><p className="lead">Les connexions entrantes sont refusées.</p></header>
          <figure className="terminal">
            <div className="titlebar"><i /><i /><i /><span>Konsole</span></div>
            <pre>{"$ sudo ufw status verbose\n"}<b>Status: active</b>{"\nDefault: deny (incoming), allow (outgoing)"}</pre>
            <figcaption>Exemple abrégé, sur le système installé. Les ports publiés par Docker ne passent pas par ces règles.</figcaption>
          </figure>
        </section>
      </div>

      <section className="tile dark themes">
        <h2>Trois ambiances.</h2>
        <p className="lead">{name}</p>
        <Desktop wallpaper={wall} app="Myasec Welcome">
          <Window src={screen} alt={`Choix du thème ${name} dans Welcome`} className="solo" />
        </Desktop>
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
