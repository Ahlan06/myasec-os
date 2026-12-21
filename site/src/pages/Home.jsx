import { useState } from "react";
import { NEWS, REPO } from "../data/content.js";
import toolbox from "../assets/vm-toolbox.webp";
import welcome from "../assets/vm-welcome.webp";
import wireshark from "../assets/vm-wireshark.webp";
import eclipse from "../assets/vm-eclipse.webp";
import azur from "../assets/vm-azur.webp";
import aurore from "../assets/vm-aurore.webp";
import control from "../assets/vm-control.webp";

// Every image on this page is a capture of the system running in a VM.
function Capture({ src, alt, children, eager }) {
  return (
    <figure>
      <a href={src} target="_blank" rel="noreferrer" aria-label={`${alt}, en taille réelle`}>
        <img src={src} width="1280" height="800" alt={alt} loading={eager ? "eager" : "lazy"} />
      </a>
      <figcaption>{children}</figcaption>
    </figure>
  );
}

const DESKTOP = [
  ["Éclipse", eclipse], ["Azur", azur], ["Aurore", aurore], ["Centre de contrôle", control]
];

export default function Home() {
  const [view, setView] = useState(0);
  const [label, shot] = DESKTOP[view];
  return (
    <div className="page">
      <h1>Myasec OS</h1>
      <p className="intro">
        Une distribution Arch Linux avec un bureau KDE Plasma 6, pour la cybersécurité, le DevOps et le cloud.
      </p>
      <p>
        La version 0.6 est une alpha. Il n’y a pas encore d’image à télécharger : l’ISO se construit depuis le dépôt
        et s’essaie dans une machine virtuelle.
      </p>
      <p className="actions">
        <a className="button" href="#obtenir">Essayer en VM</a>
        <a href={REPO}>Voir le code sur GitHub</a>
      </p>
      <Capture src={toolbox} alt="Toolbox ouvert sur le bureau Éclipse" eager>
        Toolbox sur le bureau Éclipse, capturé en 0.4. La barre du haut a changé depuis, en 0.6.
      </Capture>

      <h2>Au premier démarrage</h2>
      <p>
        Welcome s’ouvre après l’installation. La configuration express tient en cinq écrans. La personnalisée en ajoute
        cinq : accessibilité, région, réseau, matériel et confidentialité. Les deux fonctionnent hors ligne.
      </p>
      <Capture src={welcome} alt="Welcome, configuration personnalisée sélectionnée">
        Welcome en français, capturé en 0.5.1.
      </Capture>

      <h2>Essayer Wireshark sans réseau</h2>
      <p>
        Dans Toolbox, « Ouvrir » en face de Wireshark charge un fichier d’exemple : trois requêtes ARP synthétiques.
        Aucune capture réelle ni permission supplémentaire n’est nécessaire.
      </p>
      <Capture src={wireshark} alt="Wireshark affichant trois requêtes ARP">
        Le fichier d’exemple ouvert dans la VM, en 0.4.
      </Capture>

      <h2>Le bureau</h2>
      <p>
        Trois thèmes au choix. Le centre de contrôle s’ouvre avec <kbd>Méta</kbd> <kbd>Maj</kbd> <kbd>C</kbd>,
        la recherche avec <kbd>Alt</kbd> <kbd>Espace</kbd>.
      </p>
      <div className="seg" role="group" aria-label="Capture du bureau">
        {DESKTOP.map(([name], index) => (
          <button key={name} aria-pressed={index === view} onClick={() => setView(index)}>{name}</button>
        ))}
      </div>
      <Capture src={shot} alt={`Bureau Myasec : ${label}`}>{label}, capturé en 0.4.</Capture>

      <h2>Revenir en arrière</h2>
      <p>
        Sur une installation neuve en 0.6, Recovery crée un point de restauration avant une mise à jour ou un retrait de
        paquets. Pour restaurer, on démarre sur l’ISO et on choisit un point. Les fichiers personnels restent tels
        qu’ils sont.
      </p>

      <h2>Ce qui manque encore</h2>
      <ul className="plain">
        <li>Aucune image publiée : il faut construire l’ISO soi-même.</li>
        <li>Machine virtuelle UEFI x86-64 uniquement, avec Secure Boot désactivé.</li>
        <li>Ni dual boot, ni chiffrement, ni installation sur un SSD physique.</li>
        <li>Les points de restauration restent sur le même disque : ils ne remplacent pas une sauvegarde.</li>
        <li>Les ports publiés par Docker ne passent pas par les règles du pare-feu.</li>
        <li>Les applications Myasec ne sont traduites qu’en français et en anglais.</li>
      </ul>

      <h2>Versions</h2>
      <table>
        <tbody>
          {NEWS.map(item => (
            <tr key={item.version}>
              <th scope="row">{item.version}</th>
              <td><a href={item.link}>{item.title}</a></td>
              <td>{item.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
