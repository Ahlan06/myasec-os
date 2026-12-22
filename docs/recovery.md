**Français** · [English](recovery.en.md)

# Myasec Recovery · 0.6.1 Alpha

Sur une VM x86-64 UEFI, une installation neuve crée les trois sous-volumes Btrfs nécessaires à Recovery. Si une ancienne installation utilise une racine unique, Recovery signale les volumes manquants et laisse le disque intact.

## Utilisation sur un système compatible

- Depuis Plasma, lance **Myasec Recovery** avec **Alt + Espace**. Clique sur **Créer un point** ou appuie sur **Ctrl + N** dans la liste des points. KDE demande une autorisation administrateur. Si tu annules, la liste se réaffiche sans créer de point. Les dates sont affichées en UTC.
- Avant une mise à jour ou un retrait de paquets, le crochet Pacman crée un point en lecture seule. La transaction est arrêtée si le point ne peut pas être créé ou si moins de 2 Gio sont disponibles. Ce seuil est une réserve minimale et ne garantit pas la place pour la transaction complète.
- Pour restaurer, éteins la VM, démarre sur l’[ISO 0.6.1 vérifiée](installation-vm.md#vérifier-limage) et laisse le disque installé démonté. Ouvre **Myasec Recovery**, sélectionne un point et vérifie la date et la partition. **Annuler** est le choix par défaut.
- Après confirmation, éteins la VM, éjecte l’ISO et redémarre sur le disque. Les fichiers de ton dossier personnel restent à leur état actuel. L’ancien système est conservé comme point supplémentaire.

Les points se trouvent sur le même disque. Garde une sauvegarde externe. Il n’y a pas encore de purge automatique. La restauration couvre le système et le contenu de /boot hors partition EFI. Elle ne répare ni un disque endommagé ni le chargeur EFI. N’utilise que tes propres disques de test et des points de confiance.

## Si Recovery bloque une opération

Avant de créer un point, Recovery compare le noyau de démarrage au fichier `vmlinuz` de chaque version installée sous `/usr/lib/modules`. Le dossier qui correspond doit aussi contenir un fichier `modules.dep` non vide. Le noyau LTS de secours, `vmlinuz-linux-lts`, est contrôlé de la même façon quand il est présent. Les points créés avant son ajout restent utilisables. Recovery répète ce contrôle sur le point sélectionné depuis l’ISO, puis sur la copie qui deviendra la nouvelle racine.

- **Depuis l’ISO**, si le noyau ou son index manque, actualise la liste et choisis un autre point de confiance. La première vérification se fait en lecture seule.
- **Sur le système installé**, si Pacman signale une incohérence, vérifie les fichiers indiqués avant de relancer la transaction. Si tu ne peux pas rétablir les fichiers du noyau, sauvegarde tes données et utilise un point antérieur depuis l’ISO. Garde le crochet Pacman actif.
- **Si seul le noyau LTS est en cause**, supprime `vmlinuz-linux-lts` et `initramfs-linux-lts.img` de `/boot`, puis réinstalle le paquet `linux-lts` avec Pacman. Fais-le seulement si le noyau courant démarre.
- **Si le volume est plein**, libère de l’espace jusqu’à disposer d’au moins 2 Gio, puis prévois aussi la place nécessaire aux paquets. Si une autre opération est en cours, attends sa fin avant de réessayer.

## Si le noyau courant ne démarre plus

Au démarrage, le menu GRUB affiche une entrée qui se termine par **linux-lts**. Sélectionne-la pour utiliser le noyau de secours, puis restaure un point depuis l’ISO ou corrige la mise à jour. Le noyau courant reste celui par défaut. Seules les nouvelles installations ont cette entrée.

## Contrat avec l’installation

Sur un disque virtuel GPT, la première partition est EFI et la seconde Btrfs. Les trois sous-volumes ci-dessous doivent avoir des noms stables et des propriétaires root. Le démarrage et le montage doivent utiliser le nom de la racine, sans identifiant numérique figé.

| Sous-volume | Montage | Rôle |
| --- | --- | --- |
| `@` | `/` | Système, noyau, initramfs, modules et base Pacman |
| `@home` | `/home` | Données personnelles hors restauration |
| `@snapshots` | `/.snapshots` | Répertoire consultable, chaque point privé en mode 0700 |

La partition EFI est montée sur `/boot/efi`. Les fichiers `/etc/myasec-layout` et `/.snapshots/.myasec-v1` contiennent chacun l’UUID du système de fichiers Btrfs suivi d’un saut de ligne. Seule une installation compatible doit activer `/usr/share/myasec/recovery/00-myasec.hook` dans `/etc/pacman.d/hooks/`.

## Validation

Le scénario A08 démarre une VM hors ligne sur le disque créé par Calamares. Il installe un noyau Arch Linux LTS signé en même temps que la mise à jour d’un paquet témoin. Sur ce seul disque jetable, le test remplace les fichiers de démarrage par ceux du noyau LTS, redémarre sans support externe et relève la version en cours.

Après restauration depuis l’ISO, le test exige un nouveau démarrage sans ISO sur le noyau d’origine. Il vérifie les empreintes des fichiers de démarrage, les modules, la base Pacman, un fichier personnel récent et le système précédent. Le rapport `recovery.txt` de l’archive `alpha-evidence` donne les versions observées. Une mise à niveau du paquet `linux` lui-même est testée à part. Les coupures de courant et les disques physiques ne sont pas couverts.

Voir aussi les ressources sur les [sous-volumes Btrfs](https://btrfs.readthedocs.io/en/latest/Subvolumes.html), [crochets Pacman](https://man.archlinux.org/man/alpm-hooks.5.en) et [échange atomique de noms](https://man7.org/linux/man-pages/man2/rename.2.html).
