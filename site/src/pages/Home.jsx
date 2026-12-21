import { useState } from "react";
import catalog from "../../../packages/toolbox.json";
import Toolbox from "../components/Toolbox.jsx";
import { NEWS } from "../data/content.js";
import { FIELDS } from "../data/fields.js";
import eclipse from "../assets/eclipse.jpg";
import azur from "../assets/azur.jpg";
import aurore from "../assets/aurore.jpg";
import profiles from "../assets/profiles-light.webp";
import welcome from "../assets/welcome-dark.webp";
import recovery from "../assets/recovery-light.webp";

const HERO = { wallpaper: eclipse, dark: true };
const THEMES = [["eclipse", "Éclipse", eclipse], ["azur", "Azur", azur], ["aurore", "Aurore", aurore]];

export default function Home() {
  const [theme, setTheme] = useState("azur");
  return (
    <>
      <section className="hero">
        <h1>Myasec OS</h1>
        <div>
          <p className="lead">Un bureau Arch Linux avec les outils de sécurité, de DevOps et de cloud déjà installés.</p>
          <p className="muted">Version 0.6 alpha, à essayer dans une machine virtuelle.</p>
          <p className="actions">
            <a className="button" href="#obtenir">Obtenir Myasec</a>
            <a href="#outils">Voir les outils</a>
          </p>
        </div>
      </section>
      <Toolbox theme={HERO} />

      <section className="toolbox">
        <div>
          <h2>Toolbox range vos outils par métier</h2>
          <p>
            C’est l’application affichée plus haut, et vous pouvez la parcourir dans cette page. Dans le système, elle ouvre
            les logiciels en un clic.
          </p>
        </div>
        <dl>
          {Object.entries(catalog.base).map(([key, list]) => (
            <div key={key}><dt>{FIELDS[key]}</dt><dd>{list.join(", ")}</dd></div>
          ))}
        </dl>
      </section>

      <section className="profiles">
        <img src={profiles} width="1517" height="982" loading="lazy" alt="Les sept profils de Toolbox" />
        <div>
          <h2>Ajoutez seulement ce qu’il vous faut</h2>
          <p>Sept profils complètent l’image de base. Vous vérifiez la liste et la taille avant de télécharger.</p>
          <p><a href="#outils">Voir le contenu des profils</a></p>
        </div>
      </section>

      <section className="welcome">
        <div>
          <h2>Cinq écrans au premier démarrage, et c’est réglé</h2>
          <p>Welcome demande la langue, le clavier, les profils et le thème. Tout fonctionne hors ligne.</p>
        </div>
        <img src={welcome} width="1517" height="982" loading="lazy" alt="Choix du thème dans Myasec Welcome" />
      </section>

      <section className="recovery">
        <h2>Une mise à jour tourne mal{"\u00a0"}? Revenez en arrière.</h2>
        <div className="side">
          <p>
            Recovery crée un point avant chaque mise à jour ou retrait de paquets. Pour restaurer, démarrez sur l’ISO et
            choisissez une date. Vos fichiers personnels ne changent pas.
          </p>
          <h3>Pare-feu actif</h3>
          <p>
            Sur le système installé, les connexions entrantes sont refusées. Les ports publiés par Docker ne passent pas par
            ces règles.
          </p>
        </div>
        <img src={recovery} width="1517" height="982" loading="lazy" alt="Liste des points de restauration, avec des données d’exemple" />
      </section>

      <section className="themes">
        <h2>Trois thèmes pour le bureau</h2>
        <div role="group" aria-label="Thèmes du bureau">
          {THEMES.map(([key, name, wall]) => (
            <button key={key} aria-pressed={key === theme} onClick={() => setTheme(key)}
              style={{ backgroundImage: `url(${wall})` }}><span>{name}</span></button>
          ))}
        </div>
      </section>

      <section className="news">
        <h2>Quoi de neuf</h2>
        <ul>
          {NEWS.slice(0, 3).map(item => (
            <li key={item.version}>
              <time>{item.date}</time>
              <div><h3><a href="#actualites">{item.title}</a></h3><p>Myasec OS {item.version}</p></div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
