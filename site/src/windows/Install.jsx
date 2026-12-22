import english from "../assets/installeur-en.webp";
import french from "../assets/installeur-fr.webp";
import { REPO, inEnglish } from "../data/content.js";
import { useT } from "../i18n.jsx";

export const STEPS = [
  ["vm", ["Virtual machine", "Machine virtuelle"]], ["iso", ["Download the ISO", "Télécharger l’ISO"]],
  ["disk", ["Install", "Installer"]], ["limits", ["Compatibility", "Compatibilité"]]
];
const guide = (path, label) => <a href={`${REPO}/blob/main/${path}`}>{label}</a>;

const pages = {
  vm: t => (
    <>
      <h2>{t("Set up the virtual machine", "Réglez la machine virtuelle")}</h2>
      <dl className="rows">
        {[
          [t("Firmware", "Micrologiciel"), "UEFI x86-64"], ["Secure Boot", t("Off", "Désactivé")],
          [t("Processor", "Processeur"), t("2 cores", "2 cœurs")], [t("Memory", "Mémoire"), t("4 GiB", "4 Gio")],
          [t("Virtual disk", "Disque virtuel"), t("48 GiB, blank", "48 Gio, vierge")]
        ].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl>
      <p>{guide(t(inEnglish("docs/installation-vm.md"), "docs/installation-vm.md"), t("Read the full guide", "Lire le guide complet"))}</p>
    </>
  ),
  iso: t => (
    <>
      <h2>{t("Download the ISO", "Téléchargez l’ISO")}</h2>
      <p>{t("The ISO starts without installing anything. Its page has the file, the settings for your computer and a way to check the download.",
        "L’ISO démarre sans rien installer. Sa page donne le fichier, les réglages pour votre ordinateur et de quoi vérifier le téléchargement.")}</p>
      <p><a className="primary" href="#telecharger">{t("Open the download page", "Ouvrir la page Télécharger")}</a></p>
      <p className="small">{guide("iso/README.md", t("Or build it from the source code", "Ou la construire depuis le code source"))}</p>
    </>
  ),
  disk: t => (
    <>
      <h2>{t("Install to the virtual disk", "Installez sur le disque virtuel")}</h2>
      <img src={t(english, french)} width="1180" height="760" alt={t("Choosing a time zone on the world map, with Paris selected", "Choix du fuseau horaire sur la carte du monde, avec Paris sélectionné")} />
      <p>{t("The installer asks for your language, time zone and keyboard. It erases the whole disk you choose.",
        "L’installeur demande la langue, le fuseau horaire et le clavier. Il efface tout le disque choisi.")}</p>
      <p className="small">{t("Preview of the installer, shown outside the virtual machine.", "Aperçu de l’installeur, affiché hors de la machine virtuelle.")}</p>
    </>
  ),
  limits: t => (
    <>
      <h2>{t("What is not possible yet", "Ce qui n’est pas encore possible")}</h2>
      <p>{t("Physical PCs, USB sticks, ARM, WSL, containers, cloud and mobile are neither offered nor tested.",
        "PC physique, clé USB, ARM, WSL, conteneurs, cloud et mobile ne sont ni proposés ni testés.")}</p>
      <p>{t("Dual boot and disk encryption are not available.", "Le dual boot et le chiffrement du disque ne sont pas disponibles.")}</p>
      <p>{t("Ports published by Docker bypass the firewall rules.", "Les ports publiés par Docker ne passent pas par les règles du pare-feu.")}</p>
    </>
  )
};

export default function Install({ step, choose }) {
  const t = useT();
  const index = STEPS.findIndex(([key]) => key === step);
  return (
    <>
      <div className="content" key={step}>{pages[step](t)}</div>
      <div className="foot">
        <span>{t(`Step ${index + 1} of ${STEPS.length}`, `Étape ${index + 1} sur ${STEPS.length}`)}</span>
        {index > 0 && <button className="button" onClick={() => choose(STEPS[index - 1][0])}>{t("Back", "Retour")}</button>}
        {index < STEPS.length - 1 && <button className="primary" onClick={() => choose(STEPS[index + 1][0])}>{t("Continue", "Continuer")}</button>}
      </div>
    </>
  );
}
