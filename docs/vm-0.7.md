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

Démarrage de l'ISO jusqu'au bureau, vérification des outils hors ligne, détection d'un disque de 48 Gio et extinction. [Résultats et captures](https://github.com/Ahlan06/myasec-os/actions/runs/51663141807) avec l'ISO 0.7 construite depuis `main`.

| Logiciel | Matériel virtuel | Résultat |
| --- | --- | --- |
| QEMU 8.2 | Q35, écran VirtIO en 1280 × 720, disque VirtIO, 2 cœurs, 4 Gio | Réussi |
| QEMU 8.2 | Q35, écran VGA, disque SATA, 4 cœurs, 8 Gio | Réussi |
| QEMU 8.2 | Q35, écran VGA, disque NVMe, carte réseau VMXNET3 | Réussi |
| QEMU 8.2 | i440FX, écran VGA, disque IDE | Réussi |
| QEMU 8.2 | Écran « VMware SVGA » | Échec avec l'image 0.6.1, aucun affichage. Non réessayé |
| VirtualBox 7.2 | EFI, écran VMSVGA, disque SATA | Réussi |
| VirtualBox 7.2 | EFI, écran VBoxSVGA, disque SATA | À éviter : le bureau s'ouvre, mais il est très lent (voir plus bas) |

**Sous VirtualBox, choisis VMSVGA.** Le bureau et les outils sont prêts en 34 à 56 secondes, et l'extinction prend 13 à 17 secondes avec l'image 0.7.

### Pourquoi VBoxSVGA échoue

Avec le pilote `vboxvideo`, KWin redessine l'écran sans arrêt, même quand rien ne bouge. Il occupe environ un cœur sur les deux. Partout ailleurs, il est à 0 %. Certains outils dépassent alors les 45 secondes prévues par le test, surtout `aws` et `ansible`. Dans un essai avec l'image sans Brave, `aws` a mis 103 secondes, puis 0,5 seconde une fois le bureau arrêté.

| Image | Part d'un cœur prise par l'affichage | Outils en moins de 45 s |
| --- | --- | --- |
| [0.6.1 publiée](https://github.com/Ahlan06/myasec-os/actions/runs/51657598175), sans Brave | 92 % | Oui |
| [Dernière image sans Brave](https://github.com/Ahlan06/myasec-os/actions/runs/51657616898) | 108 % | Oui |
| [0.7](https://github.com/Ahlan06/myasec-os/actions/runs/51655680841) | 81 % | Non |

- Le défaut existait déjà dans la 0.6.1. Il ne vient ni de Brave, ni des barres et widgets de Myasec : il reste quand on les retire tous. Il ne vient pas non plus de la résolution : QEMU en 1024 × 768 n'a pas ce problème.
- Le défaut exact dans KWin ou dans le pilote `vboxvideo` n'est pas identifié. Il n'est donc pas corrigé.
- Au total, les images avec Brave ont raté ce test 6 fois sur 8, et celles sans Brave 0 fois sur 7. Pourtant, sept mesures de durée par image ne montrent pas de ralentissement avec la 0.7. La vitesse des machines de GitHub varie beaucoup. Une aggravation avec la 0.7 est donc probable, mais sa cause n'est pas démontrée.

### Extinction sous VirtualBox

Les extinctions de plus de 80 secondes publiées auparavant venaient du test : un shell restait ouvert sur le port série, et systemd l'attendait 90 secondes. Sans ce shell, l'extinction prend 10 à 17 secondes, avec la 0.6.1 comme avec la 0.7. Une VM VirtualBox n'a pas de port série par défaut.

## Limites

- VirtualBox a été essayé sur un hôte Linux, lui-même virtuel. Ni Windows ni macOS n'ont servi d'hôte.
- Ces essais démarrent l'ISO. L'installation complète n'est vérifiée que sous QEMU avec un disque VirtIO.
- L'extinction d'une VM VirtualBox sans port série n'a pas pu être mesurée : le bouton d'alimentation virtuel ne l'a pas éteinte en quatre minutes. La cause n'a pas été cherchée.
- VMware, Hyper-V, Proxmox, UTM et les PC physiques ne sont pas testés.
- Un pilote réseau reconnu ne prouve pas une connexion à Internet.
