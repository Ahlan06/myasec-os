import catalog from "../../../packages/toolbox.json";
import Toolbox from "../components/Toolbox.jsx";
import { NEWS, REPO } from "../data/content.js";
import { FIELDS } from "../data/fields.js";
import { THEMES } from "../data/themes.js";
import installer from "../assets/installeur.webp";
import welcome from "../assets/welcome.webp";
import wireshark from "../assets/wireshark.webp";

export default function Home({ theme, setTheme }) {
  return (
    <>
      <section className="opening">
        <h1>Un bureau Arch Linux pour la sécurité, le DevOps et le cloud</h1>
        <div className="offer">
          <p>Myasec OS est une distribution avec KDE Plasma 6. La version 0.6 est une alpha, à essayer dans une machine virtuelle.</p>
          <p className="actions">
            <a className="button" href="#obtenir">Essayer en VM</a>
            <a href={REPO}>Voir le code source</a>
          </p>
        </div>
        <div className="themes" role="group" aria-label="Thème du bureau">
          {Object.entries(THEMES).map(([key, item]) => (
            <button key={key} aria-pressed={theme === key} onClick={() => setTheme(key)}>
              <img src={item.mini} width="176" height="99" alt="" />{item.name}
            </button>
          ))}
        </div>
      </section>
      <Toolbox theme={THEMES[theme]} />
      <p className="note under">
        Ceci est Toolbox, l’application qui lance les outils dans Myasec OS. Vous pouvez la parcourir ici ; les logiciels,
        eux, ne s’ouvrent que dans le système.
      </p>

      <section className="packages">
        <h2>71 paquets déjà dans l’image</h2>
        <dl>
          {Object.entries(catalog.base).map(([key, list]) => (
            <div key={key}><dt>{FIELDS[key]}</dt><dd>{list.join(", ")}</dd></div>
          ))}
        </dl>
        <p><a href="#outils">Chercher un paquet ou voir les sept profils à ajouter</a></p>
      </section>

      <section className="sample">
        <img src={wireshark} width="768" height="589" loading="lazy" alt="Wireshark ouvert sur trois trames ARP" />
        <div>
          <h2>Trois trames ARP pour commencer</h2>
          <p>
            Depuis Toolbox, Wireshark s’ouvre sur un fichier d’exemple. Vous apprenez à lire une capture sans réseau, sans
            droits supplémentaires et sans écouter personne.
          </p>
          <p className="note">Capture prise dans la VM, version 0.4.</p>
        </div>
      </section>

      <section className="install">
        <div className="lead">
          <h2>Votre langue, votre fuseau, votre clavier</h2>
          <p>
            L’installeur les demande avant de créer le compte. Le clavier choisi s’applique tout de suite, puis sur l’écran
            de connexion et dans le bureau.
          </p>
        </div>
        <img src={installer} width="1180" height="760" loading="lazy" alt="Page Emplacement de l’installeur, avec Paris choisi sur la carte du monde" />
        <p className="note">Aperçu de l’installeur 0.6, affiché hors de la VM.</p>
      </section>

      <section className="first">
        <div>
          <h2>Cinq écrans, ou dix si vous voulez tout régler</h2>
          <p>
            Welcome s’ouvre à la première connexion. L’express règle la langue, le clavier, les profils et le thème. La
            personnalisée ajoute l’accessibilité, la région, le réseau, le matériel et la confidentialité.
          </p>
          <p>Fermez la fenêtre quand vous voulez : elle reprend au même endroit la fois suivante.</p>
          <p className="note">Capture prise dans la VM, version 0.5.1.</p>
        </div>
        <img src={welcome} width="926" height="594" loading="lazy" alt="Welcome, choix entre configuration express et personnalisée" />
      </section>

      <section className="recovery">
        <h2>Une mise à jour casse le système ? Vous revenez au point d’avant.</h2>
        <p>
          Recovery crée un point de restauration avant chaque mise à jour ou retrait de paquets. Pour restaurer, démarrez
          sur l’ISO et choisissez une date.
        </p>
        <dl>
          <div><dt>Revient en arrière</dt><dd>Le système, le noyau et les paquets</dd></div>
          <div><dt>Ne bouge pas</dt><dd>Votre dossier personnel</dd></div>
          <div><dt>Reste disponible</dt><dd>Le système remplacé, gardé comme point supplémentaire</dd></div>
        </dl>
        <p className="note">
          Sur une installation neuve en 0.6. Les points sont sur le même disque : gardez une sauvegarde ailleurs.
        </p>
      </section>

      <section className="limits">
        <h2>Ce qui manque encore</h2>
        <ul>
          <li>Aucune image à télécharger : il faut construire l’ISO soi-même.</li>
          <li>Machine virtuelle UEFI x86-64 uniquement, avec Secure Boot désactivé.</li>
          <li>Ni dual boot, ni chiffrement, ni installation sur un SSD physique.</li>
          <li>Les ports publiés par Docker ne passent pas par les règles du pare-feu.</li>
          <li>Les applications Myasec ne sont traduites qu’en français et en anglais.</li>
        </ul>
        <p className="actions"><a className="button" href="#obtenir">Préparer la VM</a></p>
      </section>

      <section className="versions">
        <h2>Versions</h2>
        <ul>
          {NEWS.map(item => (
            <li key={item.version}>
              <a href={item.link}>{item.version}</a><span>{item.title}</span><time>{item.date}</time>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
