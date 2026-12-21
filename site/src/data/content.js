export const REPO = "https://github.com/Ahlan06/myasec-os";

// Dates taken from the commit history of the repository.
export const NEWS = [
  { date: "21 décembre 2026", version: "0.6 Alpha", title: "Recovery, pare-feu et nouvelle barre du haut",
    text: "Points de restauration avant les changements de paquets, sous-volumes Btrfs à l’installation, pare-feu actif sur le système installé et barre du haut revue.",
    link: `${REPO}/pull/1` },
  { date: "20 décembre 2026", version: "0.5.1 Alpha", title: "Une configuration Express ou personnalisée",
    text: "Myasec Welcome propose deux parcours, en français ou en anglais, et reprend là où vous l’avez laissé.",
    link: `${REPO}/blob/main/docs/welcome.md` },
  { date: "19 décembre 2026", version: "0.4 Alpha", title: "Outils hors ligne et sept profils",
    text: "Une base utilisable sans réseau, des profils à ajouter selon votre métier et une présentation guidée du système.",
    link: `${REPO}/blob/main/docs/logiciels-0.4.md` },
  { date: "18 décembre 2026", version: "0.1 à 0.3.5 Alpha", title: "Premiers démarrages et premiers thèmes",
    text: "ISO Live UEFI, installation avec Calamares sur un disque virtuel et trois thèmes Plasma.",
    link: `${REPO}/commits/main` }
];

export const DOCS = [
  ["Commencer", [
    ["Construire l’ISO", "iso/README.md", "Préparer l’image et la démarrer dans une VM."],
    ["Installer dans une VM", "docs/installation-vm.md", "Disque virtuel vierge, UEFI, Calamares."],
    ["Premier démarrage", "docs/welcome.md", "Langue, clavier, profils et thème."]
  ]],
  ["Utiliser", [
    ["Interface", "docs/interface.md", "Le bureau, les raccourcis et la présentation guidée."],
    ["Apparence", "docs/apparence.md", "Éclipse, Azur et Aurore."],
    ["Logiciels et profils", "docs/logiciels-0.4.md", "Ce qui est inclus et ce qui s’ajoute."],
    ["Recovery", "docs/recovery.md", "Points système et restauration."]
  ]],
  ["Développer", [
    ["Cahier des charges", "docs/cahier-des-charges.md", "Périmètre et critères de la version finale."],
    ["Contribuer", "CONTRIBUTING.md", "Conventions du projet et vérifications."],
    ["Tests", "tests/README.md", "Démarrage, installation et restauration en VM."]
  ]]
];
