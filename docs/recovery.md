# Myasec Recovery · 0.6 Alpha

Cette branche prépare la restauration sur une VM x86-64 UEFI. L’installateur actuel crée encore une racine Btrfs unique. Sur cette installation, Recovery indique qu’il manque les volumes nécessaires. Il ne convertit aucun disque. Le test A08 utilise une disposition réservée à sa VM jetable.

## Utilisation sur un système compatible

- Depuis Plasma, lance **Myasec Recovery** avec **Alt + Espace**. Le bouton **Créer un point** demande une autorisation administrateur. Les dates sont affichées en UTC.
- Avant une mise à jour ou un retrait de paquets, le crochet Pacman crée un point en lecture seule. La transaction est arrêtée si le point ne peut pas être créé ou si moins de 2 Gio sont disponibles. Ce seuil est une réserve minimale et ne garantit pas la place pour la transaction complète.
- Pour restaurer, éteins la VM, démarre sur l’ISO 0.6 et laisse le disque installé démonté. Ouvre **Myasec Recovery**, sélectionne un point et vérifie la date et la partition. **Annuler** est le choix par défaut.
- Après confirmation, éteins la VM, éjecte l’ISO et redémarre sur le disque. Les fichiers de ton dossier personnel restent à leur état actuel. L’ancien système est conservé comme point supplémentaire.

Les points se trouvent sur le même disque. Garde une sauvegarde externe. Il n’y a pas encore de purge automatique. La restauration couvre le système et le contenu de /boot hors partition EFI. Elle ne répare ni un disque endommagé ni le chargeur EFI. N’utilise que tes propres disques de test et des points de confiance.

## Contrat avec l’installation

Sur un disque virtuel GPT, la première partition est EFI et la seconde Btrfs. Les trois sous-volumes ci-dessous doivent avoir des noms stables et des propriétaires root. Le démarrage et le montage doivent utiliser le nom de la racine, sans identifiant numérique figé.

| Sous-volume | Montage | Rôle |
| --- | --- | --- |
| `@` | `/` | Système, noyau, initramfs, modules et base Pacman |
| `@home` | `/home` | Données personnelles hors restauration |
| `@snapshots` | `/.snapshots` | Répertoire consultable, chaque point privé en mode 0700 |

La partition EFI est montée sur `/boot/efi`. Les fichiers `/etc/myasec-layout` et `/.snapshots/.myasec-v1` contiennent chacun l’UUID du système de fichiers Btrfs suivi d’un saut de ligne. Seule une installation compatible doit activer `/usr/share/myasec/recovery/00-myasec.hook` dans `/etc/pacman.d/hooks/`.

## Validation

Le scénario A08 utilise un paquet local sans script dans une VM hors ligne. Il vérifie la reprise de la version précédente, la base de paquets, les fichiers de démarrage, les modules du noyau, un fichier personnel récent et l’ancien système après redémarrage sans ISO. Un changement de version du noyau, une panne électrique et les disques physiques restent à tester.

Voir aussi les ressources sur les [sous-volumes Btrfs](https://btrfs.readthedocs.io/en/latest/Subvolumes.html), [crochets Pacman](https://man.archlinux.org/man/alpm-hooks.5.en) et [échange atomique de noms](https://man7.org/linux/man-pages/man2/rename.2.html).
