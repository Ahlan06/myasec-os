**Français** · [English](vm-0.7.en.md)

# Myasec OS 0.7 Beta · mesures et machines virtuelles

Résultats du 22 décembre 2026 avec l'image 0.6.1. Ils décrivent des machines virtuelles de GitHub Actions, sans carte graphique ni disque physique. Ton ordinateur donnera d'autres chiffres.

## Ressources du système de base

VM QEMU/KVM de 2 cœurs et 4 Gio, disque VirtIO, sans réseau. Médiane de trois démarrages du système installé. [Mesure complète](https://github.com/Ahlan06/myasec-os/actions/runs/51094701524), fichier `performance.json` de l'archive `alpha-evidence`.

| Mesure | Résultat |
| --- | --- |
| Image à télécharger | 2,62 Gio |
| ISO, de l'allumage au bureau | 18,9 s |
| Installation, de la confirmation à la fin | 80 s |
| Système installé, de l'allumage à l'invite de connexion | 15,8 s, dont le délai de GRUB |
| Du mot de passe au bureau | 1,3 s |
| Mémoire utilisée, une minute après l'ouverture du bureau | 1 042 Mio |
| Processeur au repos | 0,4 % occupé |
| Espace utilisé, compressé par Btrfs | 4,19 Gio pour 918 paquets |

Le bureau (`plasmashell`, 357 Mio) et l'affichage (`kwin_wayland`, 239 Mio) prennent la plus grande part de la mémoire. Les profils facultatifs ne sont pas comptés. Le minimum visé de 2 cœurs et 4 Gio suffit donc pour le système de base.

## Machines virtuelles essayées

Démarrage de l'ISO jusqu'au bureau, vérification des outils hors ligne, détection d'un disque de 48 Gio et extinction. [Résultats et captures](https://github.com/Ahlan06/myasec-os/actions/runs/51102273218).

| Logiciel | Matériel virtuel | Résultat |
| --- | --- | --- |
| QEMU 8.2 | Q35, écran VirtIO en 1280 × 720, disque VirtIO, 2 cœurs, 4 Gio | Réussi |
| QEMU 8.2 | Q35, écran VGA, disque SATA, 4 cœurs, 8 Gio | Réussi |
| QEMU 8.2 | Q35, écran VGA, disque NVMe, carte réseau VMXNET3 | Réussi |
| QEMU 8.2 | i440FX, écran VGA, disque IDE | Réussi |
| QEMU 8.2 | Écran « VMware SVGA » | Échec, aucun affichage |
| VirtualBox 7.2 | EFI, écran VMSVGA, disque SATA | Réussi, extinction lente |
| VirtualBox 7.2 | EFI, écran VBoxSVGA, disque SATA | Réussi, plus lent |

**Sous VirtualBox, choisis VMSVGA.** Le bureau et les outils sont prêts en 53 secondes, contre 111 avec VBoxSVGA. L'extinction peut durer plus d'une minute, car un composant du bureau Plasma tarde à s'arrêter. La cause exacte est à l'étude.

## Limites

- VirtualBox a été essayé sur un hôte Linux, lui-même virtuel. Ni Windows ni macOS n'ont servi d'hôte.
- Ces essais démarrent l'ISO. L'installation complète n'est vérifiée que sous QEMU avec un disque VirtIO.
- VMware, Hyper-V, Proxmox, UTM et les PC physiques ne sont pas testés.
- Un pilote réseau reconnu ne prouve pas une connexion à Internet.
