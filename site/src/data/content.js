export const REPO = "https://github.com/Ahlan06/myasec-os";

// These guides also exist as <name>.en.md. Use t(inEnglish(link), link).
export const inEnglish = link => link.replace(/(docs\/(?:installation-vm|welcome|recovery|interface|apparence|logiciels-0\.4|vm-0\.7))\.md$/, "$1.en.md");

// Every text is [English, French]. Read it with t(...pair).
// Dates taken from the commit history of the repository.
export const NEWS = [
  { version: "0.7 Beta", date: ["December 24, 2026", "24 décembre 2026"],
    title: ["The Brave browser, and published measurements", "Le navigateur Brave, et des mesures publiées"],
    text: ["Brave is in the dock and updates every day from its signed files. Memory, start-up time and the virtual machines tried are published. In VirtualBox, choose the VMSVGA display.",
      "Brave est dans le dock et se met à jour chaque jour à partir de ses fichiers signés. La mémoire, les temps de démarrage et les machines virtuelles essayées sont publiés. Sous VirtualBox, choisissez l’écran VMSVGA."],
    link: `${REPO}/blob/main/docs/vm-0.7.md` },
  { version: "0.6.1 Alpha", date: ["December 22, 2026", "22 décembre 2026"],
    title: ["AppArmor, a fallback kernel and safer updates", "AppArmor, un noyau de secours et des mises à jour plus sûres"],
    text: ["Security profiles active on the installed system, a long-term kernel in the boot menu, and package updates that stop when disk space runs low.",
      "Profils de sécurité actifs sur le système installé, un noyau à support long dans le menu de démarrage, et des mises à jour qui s’arrêtent quand la place manque."],
    link: `${REPO}/blob/main/docs/recovery.md` },
  { version: "0.6 Alpha", date: ["December 21, 2026", "21 décembre 2026"],
    title: ["Recovery, firewall and a new top bar", "Recovery, pare-feu et nouvelle barre du haut"],
    text: ["Restore points before package changes, Btrfs subvolumes at install time, a firewall active on the installed system and a reworked top bar.",
      "Points de restauration avant les changements de paquets, sous-volumes Btrfs à l’installation, pare-feu actif sur le système installé et barre du haut revue."],
    link: `${REPO}/pull/1` },
  { version: "0.5.1 Alpha", date: ["December 20, 2026", "20 décembre 2026"],
    title: ["Express or custom setup", "Une configuration Express ou personnalisée"],
    text: ["Myasec Welcome offers two routes, in English or French, and picks up where you left off.",
      "Myasec Welcome propose deux parcours, en français ou en anglais, et reprend là où vous l’avez laissé."],
    link: `${REPO}/blob/main/docs/welcome.md` },
  { version: "0.4 Alpha", date: ["December 19, 2026", "19 décembre 2026"],
    title: ["Offline tools and seven profiles", "Outils hors ligne et sept profils"],
    text: ["A base that works without a network, profiles to add for your job and a guided tour of the system.",
      "Une base utilisable sans réseau, des profils à ajouter selon votre métier et une présentation guidée du système."],
    link: `${REPO}/blob/main/docs/logiciels-0.4.md` },
  { version: "0.1–0.3.5 Alpha", date: ["December 18, 2026", "18 décembre 2026"],
    title: ["First boots and first themes", "Premiers démarrages et premiers thèmes"],
    text: ["UEFI live ISO, installation with Calamares on a virtual disk and three Plasma themes.",
      "ISO Live UEFI, installation avec Calamares sur un disque virtuel et trois thèmes Plasma."],
    link: `${REPO}/commits/main` }
];

export const DOCS = [
  { id: "start", title: ["Get started", "Commencer"], files: [
    ["iso/README.md", ["Build the ISO", "Construire l’ISO"], ["Prepare the image and boot it in a VM.", "Préparer l’image et la démarrer dans une VM."]],
    ["docs/installation-vm.md", ["Install in a VM", "Installer dans une VM"], ["Blank virtual disk, UEFI, Calamares.", "Disque virtuel vierge, UEFI, Calamares."]],
    ["docs/welcome.md", ["First start", "Premier démarrage"], ["Language, keyboard, profiles and theme.", "Langue, clavier, profils et thème."]]
  ] },
  { id: "use", title: ["Use", "Utiliser"], files: [
    ["docs/interface.md", ["Interface", "Interface"], ["The desktop, shortcuts and guided tour.", "Le bureau, les raccourcis et la présentation guidée."]],
    ["docs/apparence.md", ["Appearance", "Apparence"], ["Éclipse, Azur and Aurore.", "Éclipse, Azur et Aurore."]],
    ["docs/logiciels-0.4.md", ["Software and profiles", "Logiciels et profils"], ["What is included and what you can add.", "Ce qui est inclus et ce qui s’ajoute."]],
    ["docs/recovery.md", ["Recovery", "Recovery"], ["System points and restore.", "Points système et restauration."]]
  ] },
  { id: "build", title: ["Develop", "Développer"], files: [
    ["docs/cahier-des-charges.md", ["Specification", "Cahier des charges"], ["Scope and criteria for the final version.", "Périmètre et critères de la version finale."]],
    ["CONTRIBUTING.md", ["Contribute", "Contribuer"], ["Project conventions and checks.", "Conventions du projet et vérifications."]],
    ["tests/README.md", ["Tests", "Tests"], ["Boot, install and restore in a VM.", "Démarrage, installation et restauration en VM."]]
  ] }
];
