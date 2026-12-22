import { REPO } from "./content.js";

// How to run the image on each computer. Only write what was tried, and say what was not.
const VIRTUALBOX = {
  app: "VirtualBox 7.2", link: "https://www.virtualbox.org/wiki/Downloads",
  steps: [
    ["Install VirtualBox, then choose New.", "Installez VirtualBox, puis choisissez Nouvelle."],
    ["Select the ISO. Choose Linux, then Arch Linux 64-bit, and turn off unattended installation.", "Sélectionnez l’ISO. Choisissez Linux, puis Arch Linux 64 bits, et désactivez l’installation automatique."],
    ["Copy the settings shown here, then start the machine.", "Recopiez les réglages indiqués ici, puis démarrez la machine."]
  ],
  settings: [[["Display", "Écran"], ["VMSVGA, no 3D", "VMSVGA, sans 3D"]]]
};
export const COMPUTERS = {
  windows: { name: ["Windows", "Windows"], ...VIRTUALBOX,
    note: ["The ISO starts in our VirtualBox 7.2 tests, run on Linux. We have not tried it from Windows yet. Shutting down can take more than a minute.",
      "L’ISO démarre dans nos essais avec VirtualBox 7.2, faits sous Linux. Nous ne l’avons pas encore essayée depuis Windows. L’extinction peut prendre plus d’une minute."] },
  apple: { name: ["Mac, Apple chip", "Mac, puce Apple"], app: "UTM", link: "https://mac.getutm.app/",
    steps: [
      ["Install UTM, then choose Create a New Virtual Machine.", "Installez UTM, puis choisissez Créer une nouvelle machine virtuelle."],
      ["Choose Emulate, then Linux, and select the ISO.", "Choisissez Émuler, puis Linux, et sélectionnez l’ISO."],
      ["Choose the x86_64 architecture, copy the settings shown here, then start the machine.", "Choisissez l’architecture x86_64, recopiez les réglages indiqués ici, puis démarrez la machine."]
    ],
    settings: [[["Architecture", "Architecture"], ["x86_64, Q35", "x86_64, Q35"]], [["Display", "Écran"], ["VirtIO, no 3D", "VirtIO, sans 3D"]]],
    note: ["For M1 and later. The system is made for Intel and AMD, so your Mac has to translate it: expect it to be slow. Not tested in UTM yet.",
      "Pour les M1 et suivants. Le système est fait pour Intel et AMD\u00a0: votre Mac doit le traduire, il sera donc lent. Pas encore testé dans UTM."] },
  intel: { name: ["Mac, Intel", "Mac, Intel"], ...VIRTUALBOX,
    note: ["The ISO starts in our VirtualBox 7.2 tests, run on Linux. We have not tried it from a Mac yet. Shutting down can take more than a minute.",
      "L’ISO démarre dans nos essais avec VirtualBox 7.2, faits sous Linux. Nous ne l’avons pas encore essayée depuis un Mac. L’extinction peut prendre plus d’une minute."] },
  linux: { name: ["Linux", "Linux"], app: "virt-manager", link: "https://virt-manager.org/",
    steps: [
      ["Install virt-manager with your package manager, then create a new virtual machine.", "Installez virt-manager avec votre gestionnaire de paquets, puis créez une machine virtuelle."],
      ["Choose local install media and select the ISO.", "Choisissez un média d’installation local et sélectionnez l’ISO."],
      ["Before finishing, tick Customize and copy the settings shown here.", "Avant de terminer, cochez la personnalisation et recopiez les réglages indiqués ici."]
    ],
    settings: [[["Chipset", "Chipset"], ["Q35", "Q35"]], [["Disk and display", "Disque et écran"], ["VirtIO", "VirtIO"]]],
    note: ["Every version is installed and started in QEMU with these settings before it is offered. virt-manager uses QEMU.",
      "Chaque version est installée et démarrée dans QEMU avec ces réglages avant d’être proposée. virt-manager utilise QEMU."] }
};
export const COMMON = [
  [["Processor", "Processeur"], ["2 cores", "2 cœurs"]], [["Memory", "Mémoire"], ["4 GiB", "4 Gio"]], [["New virtual disk", "Disque virtuel neuf"], ["48 GiB", "48 Gio"]],
  [["Firmware", "Démarrage"], ["UEFI (EFI)", "UEFI (EFI)"]], [["Secure Boot", "Secure Boot"], ["Off", "Désactivé"]]
];
export const GUIDE = `${REPO}/blob/main/docs/installation-vm.md`;

// The chip of a Mac is not told to web pages: most Macs in use have an Apple one.
export function mine(agent = navigator.userAgent, touch = navigator.maxTouchPoints) {
  if (/iPhone|iPad|Android/i.test(agent) || (/Macintosh/.test(agent) && touch > 1)) return null;
  return /Macintosh/.test(agent) ? "apple" : /Linux|X11/.test(agent) ? "linux" : "windows";
}
