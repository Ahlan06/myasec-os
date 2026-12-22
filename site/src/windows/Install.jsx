import installer from "../assets/installeur.webp";
import { REPO } from "../data/content.js";

export const STEPS = [["vm", "Machine virtuelle"], ["iso", "Construire l’ISO"], ["disque", "Installer"], ["limites", "Compatibilité"]];
const VM = [["Micrologiciel", "UEFI x86-64"], ["Secure Boot", "Désactivé"], ["Processeur", "2 cœurs"], ["Mémoire", "4 Gio"], ["Disque virtuel", "48 Gio, vierge"]];
const guide = (path, label) => <a href={`${REPO}/blob/main/${path}`}>{label}</a>;

const PAGES = {
  vm: (
    <>
      <h2>Réglez la machine virtuelle</h2>
      <dl className="rows">{VM.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      <p>{guide("docs/installation-vm.md", "Lire le guide complet")}</p>
    </>
  ),
  iso: (
    <>
      <h2>Construisez l’ISO</h2>
      <p>Il n’y a pas encore d’image à télécharger. L’ISO se construit depuis le dépôt, puis démarre sans rien installer.</p>
      <p>{guide("iso/README.md", "Suivre les étapes de construction")}</p>
    </>
  ),
  disque: (
    <>
      <h2>Installez sur le disque virtuel</h2>
      <img src={installer} width="1180" height="760" alt="Choix du fuseau horaire sur la carte du monde, avec Paris sélectionné" />
      <p>L’installeur demande la langue, le fuseau horaire et le clavier. Il efface tout le disque choisi.</p>
      <p className="small">Aperçu de l’installeur, affiché hors de la machine virtuelle.</p>
    </>
  ),
  limites: (
    <>
      <h2>Ce qui n’est pas encore possible</h2>
      <p>PC physique, clé USB, ARM, WSL, conteneurs, cloud et mobile ne sont ni proposés ni testés.</p>
      <p>Le dual boot et le chiffrement du disque ne sont pas disponibles.</p>
      <p>Les ports publiés par Docker ne passent pas par les règles du pare-feu.</p>
    </>
  )
};

export default function Install({ step, choose }) {
  const index = STEPS.findIndex(([key]) => key === step);
  return (
    <>
      <div className="content" key={step}>{PAGES[step]}</div>
      <div className="foot">
        <span>Étape {index + 1} sur {STEPS.length}</span>
        {index > 0 && <button className="button" onClick={() => choose(STEPS[index - 1][0])}>Retour</button>}
        {index < STEPS.length - 1 && <button className="primary" onClick={() => choose(STEPS[index + 1][0])}>Continuer</button>}
      </div>
    </>
  );
}
