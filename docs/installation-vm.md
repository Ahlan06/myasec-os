**Français** · [English](installation-vm.en.md)

# Myasec OS 0.7 Beta — installation en VM

Cette version expérimentale installe KDE Plasma 6 hors ligne sur un **disque virtuel neuf**. Les données persistent après le retrait de l’ISO. La session Live reste temporaire.

Sur un disque virtuel neuf, l’installateur sépare le système, les dossiers personnels et les points de [restauration Btrfs](recovery.md). Garde l’ISO pour pouvoir restaurer le système. Les anciennes installations ne sont pas converties automatiquement.

## Vérifier l’image

Télécharge l’archive `myasec-os-0.7-beta-x86_64` depuis une [compilation réussie](https://github.com/Ahlan06/myasec-os/actions/workflows/alpha.yml) et décompresse-la. Garde `myasec-os-0.7-beta-x86_64.iso` et `SHA256SUMS` dans le même dossier. Dans ce dossier, lance `shasum -a 256 -c SHA256SUMS` sous macOS ou `sha256sum -c SHA256SUMS` sous Linux. En cas d’échec, ne démarre pas l’image. Ce contrôle détecte une copie endommagée. L’alpha ne porte pas de signature de l’éditeur.

## Préparer une VM isolée

1. Crée une **nouvelle** VM. Sur un Mac Apple Silicon, choisis **Émuler → Linux** dans UTM, puis **x86_64** et Q35.
2. Active UEFI et désactive Secure Boot pour cette VM. Alloue au moins 4 Gio de mémoire et 2 cœurs. Utilise un écran VirtIO sans accélération 3D.
3. Ajoute **un seul disque VirtIO vierge de 48 Gio**, puis monte l’ISO vérifiée dans un lecteur CD/DVD. Place ce lecteur en premier dans l’ordre de démarrage.
4. Laisse le réseau, les dossiers partagés et les périphériques USB déconnectés. N’attache jamais un disque physique, une ancienne VM ou un fichier contenant des données.

## Installer

1. Démarre sur l’ISO. Attends l’ouverture de Plasma. L’émulation x86-64 sur Mac ARM peut prendre plusieurs minutes.
2. Ouvre le menu des applications et recherche **Install Myasec OS** ou **Installer Myasec OS**.
3. Vérifie le disque affiché. Annule en cas de doute. Après la confirmation finale, tout le disque sera partitionné en GPT, avec une partition EFI de 1 Gio et le reste en Btrfs.
4. Dans Calamares, choisis la langue, le fuseau horaire sur la carte du monde et la disposition du clavier, puis ton nom, ton identifiant, le nom de la machine et un mot de passe unique. La disposition choisie s’applique tout de suite : tu peux la tester avant de saisir un mot de passe. Les applications Myasec n’existent qu’en français et en anglais.
5. Relis le résumé, confirme l’installation et attends l’écran de fin. Décoche « Restart now », clique sur « Done », éteins la VM, éjecte l’ISO puis redémarre sur le disque.
6. Connecte-toi avec le compte créé. Dans [Myasec Welcome](welcome.md), passe en français avec **Ctrl + L**. Choisis **Configuration express** pour les réglages essentiels, **Configuration personnalisée** pour accéder à toutes les options ou **Configurer plus tard**. Les deux parcours fonctionnent hors ligne. L’écran de connexion garde le clavier choisi à l’installation. La disposition choisie dans Welcome concerne uniquement la session Plasma.

## Essayer les logiciels

Ouvre **Myasec Toolbox** avec Alt + Espace. Le [guide des logiciels](logiciels-0.4.md) explique comment analyser un fichier d’exemple et vérifier les clients cloud hors ligne, puis ajouter des profils sur le système installé.

Le navigateur **Brave** est dans le dock. Pour l’utiliser, connecte la VM à Internet après l’installation. Sur le système installé, il se met à jour chaque jour à partir des [fichiers signés de Brave](../packages/README.md#brave), sans créer de point Recovery.

## Limites

Cette bêta vise les VM UEFI x86-64. Elle ne propose ni dual boot, ni redimensionnement, ni chiffrement, ni installation sur SSD physique. La détection des partitions et signatures ne garantit pas qu’un disque est vide. En cas d’échec après le partitionnement, conserve la VM pour le diagnostic et utilise un nouveau disque virtuel pour réessayer.

Les journaux de la session Live sont dans `/var/log/myasec-launch.log` et `/var/log/myasec-install.log`. Vérifie leur contenu avant de les partager.
