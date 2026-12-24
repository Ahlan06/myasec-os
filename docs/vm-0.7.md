**Français** · [English](vm-0.7.en.md)

# Myasec OS 0.7 Beta · mesures et machines virtuelles

Résultats du 24 décembre 2026 avec l'image 0.7. Ils décrivent des machines virtuelles de GitHub Actions, sans carte graphique ni disque physique. Ton ordinateur donnera d'autres chiffres.

## Ressources du système de base

VM QEMU/KVM de 2 cœurs et 4 Gio, disque VirtIO, sans réseau. Médiane de trois démarrages du système installé. [Mesure complète](https://github.com/Ahlan06/myasec-os/actions/runs/51638942625), fichier `performance.json` de l'archive `alpha-evidence`.

| Mesure | Résultat |
| --- | --- |
| Image à télécharger | 2,83 Gio |
| ISO, de l'allumage au bureau | 23,2 s |
| Installation, de la confirmation à la fin | 88 s |
| Système installé, de l'allumage à l'invite de connexion | 15,9 s, dont le délai de GRUB |
| Du mot de passe au bureau | 1,6 s |
| Mémoire utilisée, une minute après l'ouverture du bureau | 1 031 Mio |
| Processeur au repos | 0,3 % occupé |
| Espace utilisé, compressé par Btrfs | 4,64 Gio pour 912 paquets |

Le bureau (`plasmashell`, 353 Mio) et l'affichage (`kwin_wayland`, 234 Mio) prennent la plus grande part de la mémoire. Les profils facultatifs ne sont pas comptés. Le minimum visé de 2 cœurs et 4 Gio suffit donc pour le système de base.

## Machines virtuelles essayées

Démarrage de l'ISO jusqu'au bureau, vérification des outils hors ligne, détection d'un disque de 48 Gio et extinction. [Résultats et captures](https://github.com/Ahlan06/myasec-os/actions/runs/51644251492).

| Logiciel | Matériel virtuel | Résultat |
| --- | --- | --- |
| QEMU 8.2 | Q35, écran VirtIO en 1280 × 720, disque VirtIO, 2 cœurs, 4 Gio | Réussi |
| QEMU 8.2 | Q35, écran VGA, disque SATA, 4 cœurs, 8 Gio | Réussi |
| QEMU 8.2 | Q35, écran VGA, disque NVMe, carte réseau VMXNET3 | Réussi |
| QEMU 8.2 | i440FX, écran VGA, disque IDE | Réussi |
| QEMU 8.2 | Écran « VMware SVGA » | Échec avec l'image 0.6.1, aucun affichage. Non réessayé |
| VirtualBox 7.2 | EFI, écran VMSVGA, disque SATA | Réussi |
| VirtualBox 7.2 | EFI, écran VBoxSVGA, disque SATA | Échec : le bureau s'ouvre, mais certains outils ne répondent pas en 45 secondes |

**Sous VirtualBox, choisis VMSVGA.** Le bureau et les outils sont prêts en 56 secondes, et l'extinction prend 25 secondes. Avec VBoxSVGA, l'affichage du bureau occupe presque tout un cœur. L'image 0.6.1 passait encore ce test. L'image 0.7 l'a raté trois fois sur trois, et la cause n'est pas établie.

## Limites

- VirtualBox a été essayé sur un hôte Linux, lui-même virtuel. Ni Windows ni macOS n'ont servi d'hôte.
- Ces essais démarrent l'ISO. L'installation complète n'est vérifiée que sous QEMU avec un disque VirtIO.
- VMware, Hyper-V, Proxmox, UTM et les PC physiques ne sont pas testés.
- Un pilote réseau reconnu ne prouve pas une connexion à Internet.
