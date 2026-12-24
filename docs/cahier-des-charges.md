# Myasec OS — Cahier des charges

Version de cadrage 1.0 · Cible produit 1.0 « Genesis » · Projet en préparation

## 1. Promesse et périmètre

Une étudiante doit pouvoir démarrer une VM sans réseau, ouvrir un terminal et analyser une capture réseau locale. Un ingénieur doit pouvoir installer le même environnement sur SSD puis ajouter les outils de son fournisseur cloud. Ces deux parcours doivent fonctionner sans commande de configuration obligatoire.

La première cible est un PC ou une VM x86-64 en UEFI. Le support ARM64, notamment Apple Silicon, vient après la validation de cette cible. Le projet est gratuit et open source. Aucun compte Myasec ne sera requis.

Le terme « hybride » désigne ici une base utilisable hors connexion et des profils téléchargeables. La possibilité de démarrer depuis une clé USB doit être testée séparément.

## 2. Critères du premier jalon — 0.1 Alpha

L’équipe produit une ISO avec Archiso sur un hôte Arch Linux x86-64. Dans une VM QEMU/KVM en UEFI, réseau débranché et sans disque cible, le choix par défaut doit atteindre automatiquement une session live interactive. Le clavier fonctionne, la machine peut s’éteindre proprement et un second démarrage réussit.

Une console suffit à ce jalon. Conserver la commande de construction, la liste des paquets et versions, la somme SHA-256 et le compte rendu du test A01. KDE, l’installation sur disque, les profils métiers et le travail graphique ne bloquent pas cette première preuve.

## 3. Parcours utilisateur cible

| Étape | Comportement attendu | Critère de validation |
| --- | --- | --- |
| Démarrage | Proposer Essayer, Installer, mode graphique de secours, diagnostic, système existant si détecté, redémarrage et arrêt | Essayer est le choix par défaut et ne modifie aucun disque cible |
| Accueil | Choisir français ou anglais, clavier et fuseau horaire avec valeurs proposées | La saisie se teste avant de créer le compte |
| Réseau | Proposer Ethernet ou Wi-Fi et une option visible pour continuer hors ligne | Débrancher le réseau ne bloque jamais la base |
| Disque | Présenter les disques par modèle et capacité, puis les choix guidé, coexistence ou manuel | Aucun effacement présélectionné. Le récapitulatif nomme les partitions touchées |
| Protection | Proposer LUKS pour les données du système installé et expliquer le rôle de la phrase secrète | Confirmer la saisie et préciser les éléments non chiffrés, dont la partition EFI |
| Logiciels | Afficher la base incluse, les profils cumulables, l’espace nécessaire et le volume à télécharger | Les doublons sont éliminés et les choix en attente sont conservés hors ligne |
| Compte | Créer un utilisateur administrateur via sudo | Root verrouillé, aucun mot de passe live réutilisé |
| Confirmation | Résumer disque, opérations, chiffrement et logiciels | Annuler avant confirmation laisse intact le partitionnement |
| Fin | Afficher la progression, les erreurs utiles et le choix de redémarrer | Après retrait de l’ISO, le compte ouvre Plasma sans terminal |

**Dual boot Windows.** Préserver les partitions Windows et les fichiers EFI existants. Si le redimensionnement est incertain, si le volume est verrouillé ou si l’état de Windows empêche une opération sûre, suspendre cette option et expliquer comment préparer un espace libre. Ne jamais basculer automatiquement vers l’effacement. Tester le démarrage des deux systèmes sur disques de test sauvegardés.

**Matériel.** Détecter Intel, AMD, NVIDIA et les périphériques virtuels. Sélectionner les pilotes compatibles disponibles, expliquer tout téléchargement ou composant soumis à des conditions particulières et conserver un démarrage graphique de secours. Ne pas promettre la prise en charge de Secure Boot avant validation de la chaîne signée.

## 4. Architecture retenue

| Domaine | Choix |
| --- | --- |
| Base | Arch Linux rolling release, Pacman, noyau courant et Linux LTS de secours sur le système installé |
| Démarrage et stockage | GRUB, UEFI, Btrfs avec compression Zstd par défaut, LUKS en option |
| Bureau | KDE Plasma 6, Wayland, SDDM, PipeWire, NetworkManager, BlueZ |
| Distribution | Archiso, Calamares, dépôt Myasec signé, Flatpak en complément, AUR facultatif avec avertissement |
| Développement | Qt 6 et QML, scripts Bash et Python, automatisation GitHub Actions |
| Langues | Développement en anglais, parcours utilisateur et documentation publique en français et anglais |

Le [catalogue](../profiles/catalog.md) fixe la sélection fonctionnelle. Les outils essentiels doivent fonctionner depuis l’image, dans la limite des services distants dont ils dépendent. Les clients cloud ne contiennent aucun identifiant. Un téléchargement interrompu doit pouvoir reprendre sans réinstaller le système. Les services lourds restent arrêtés tant que l’utilisateur ne les demande pas.

**Périmètre 0.4 Alpha.** La [base hors ligne et les sept profils](logiciels-0.4.md) sont accessibles depuis Myasec Toolbox. Les compléments se choisissent après le démarrage sur disque. Le système déduplique les paquets, mémorise la sélection sur le compte installé et demande une confirmation pour la transaction complète. Le choix dans l’assistant d’installation et la reprise automatique restent à développer.

## 5. Sécurité et restauration

- Aucune télémétrie ni collecte par défaut. Les journaux de diagnostic restent locaux et les secrets sont masqués avant export.
- Pare-feu actif, connexions entrantes non sollicitées bloquées et serveur SSH arrêté. Activer AppArmor avec des profils testés. En 0.6.1, le système installé charge les profils du paquet Arch. Les applications Myasec n’ont pas encore de profil propre. Ne pas ajouter automatiquement un utilisateur à un groupe donnant un accès équivalent à root.
- Vérifier les signatures des paquets. Avant une mise à jour système, créer un instantané Btrfs et contrôler l’espace disponible. En cas d’échec, suspendre l’opération et proposer une action compréhensible.
- Permettre de restaurer un état cohérent du système, du noyau et de ses modules même si le bureau ne démarre plus. Isoler les données personnelles du retour arrière. Les instantanés ne remplacent pas une sauvegarde externe.
- Publier chaque ISO distribuée avec sa somme SHA-256, sa signature, l’empreinte de la clé de vérification et les limites connues. Garder les clés privées hors du dépôt et des images.

### 5.1. Critères de restauration en VM — 0.6 Alpha

Sur une installation UEFI neuve, [Myasec Recovery](recovery.md) sépare le système, les dossiers personnels et les points de restauration sur trois sous-volumes Btrfs. Les installations plus anciennes ne sont pas migrées automatiquement.

| Situation | Résultat attendu |
| --- | --- |
| Création graphique sur le système installé | Le bouton **Créer un point** et **Ctrl + N** ouvrent la même demande d’autorisation KDE. Une annulation laisse la liste intacte. Une confirmation crée un seul point manuel en lecture seule. |
| Création manuelle, mise à niveau ou retrait de paquets | Vérifier les montages, les fichiers de démarrage, le noyau et au moins 2 Gio libres avant de créer le point en lecture seule. En cas d’échec, bloquer la transaction Pacman et indiquer la marche à suivre en français et en anglais. |
| Plusieurs noyaux installés | Le fichier `/boot/vmlinuz-linux` doit être identique au fichier `vmlinuz` d’une version sous `/usr/lib/modules`. Cette même version doit avoir un index `modules.dep` non vide. Ignorer les liens symboliques lors de la recherche. |
| Point sans noyau et index correspondants | Depuis l’ISO, refuser ce point avant tout montage en écriture et inviter à en choisir un autre. Le noyau de l’ISO ne sert pas de référence. |
| Restauration confirmée | Vérifier à nouveau le point et la nouvelle racine avant de l’activer. Conserver la racine précédente et les fichiers personnels récents. |

Le [scénario A08](../tests/README.md#a08--kernel-rollback) doit démontrer un démarrage sur un second noyau puis un retour au noyau d’origine sans ISO. La présence de l’index ne prouve pas que tous les modules sont intacts. Le contrôle automatisé des fichiers ne suffit donc pas à valider le jalon.

### 5.2. Validation en VM — 0.6.1 Alpha

Les contrôles portent sur une VM QEMU x86-64 UEFI jetable de 2 cœurs, 4 Gio de mémoire et 40 Gio de disque. Le [guide d’installation](installation-vm.md) prévoit 48 Gio pour les essais manuels.

| Contrôle | Critère de validation | Rapport dans `alpha-evidence` |
| --- | --- | --- |
| Réseau isolé | UFW bloque les entrées par défaut. SSH et les services lourds sont arrêtés. Le relevé doit détecter les deux ports témoins TCP et UDP sur la boucle locale et refuser tout port inattendu. | `network.txt` |
| AppArmor | Sur le système installé, vérifier les profils actifs et le refus effectif d’un accès normalement permis. | `apparmor.txt` |
| Recovery | Annuler la demande KDE sans créer de point, puis en créer un seul après autorisation. Restaurer depuis l’ISO, redémarrer sans l’ISO et conserver un fichier personnel récent. | `recovery.txt` |
| Mise à jour | Sous 2 Gio libres, refuser la transaction sans modifier les paquets ni les fichiers de démarrage. Après libération d’espace, mettre à jour les paquets signés hors ligne, vérifier les points avant mise à niveau et retrait, puis redémarrer sur disque seul. | `updates.txt` |

Résultats du 22 décembre 2026 sous QEMU/KVM sur deux révisions distinctes de Myasec OS.

- [ISO 0.6.1](https://github.com/Ahlan06/myasec-os/actions/runs/51065483126) · `011475d` · 41 tests réussis sous Linux. La VM a retrouvé le noyau 7.3.9 après restauration. Pacman a refusé la transaction à 1,47 Gio libres, puis la mise à jour de Linux 7.3.8 vers 7.3.9 a réussi après libération d’espace.
- [Contrôle des ports](https://github.com/Ahlan06/myasec-os/actions/runs/51065542853) · `09f60b7` · 42 tests réussis sous Linux avec l’image 0.6. Les deux témoins ont été détectés puis fermés. Aucun autre port n’était en écoute lors du relevé.

Vérifier `revision.txt` et `SHA256SUMS` avant de rattacher un résultat à une image. L’observation réseau va du démarrage à l’arrêt de la VM et inclut 15 secondes au repos sur un réseau isolé. Elle ne démontre pas l’absence de télémétrie. Les essais ne couvrent ni une coupure de courant ni un SSD physique.

## 6. Applications et identité

La V1 comprend Welcome, Center, Store, Update, Recovery et Toolbox. Leurs [responsabilités](../apps/README.md) peuvent être regroupées dans une interface commune. La V2 prévoit AI, Lab et Connect. L’assistant sera facultatif, local avec Ollama ou connecté à une API sur consentement explicite. Aucun secret ni fichier ne sera envoyé implicitement.

La 0.3.5 ajoute les thèmes Éclipse, Azur et Aurore. La direction visuelle est un bureau Liquid Glass original avec barre supérieure, dock flottant, modes clair et sombre et effets réduits en VM. Les maquettes, le logo, Plymouth et le thème SDDM ne conditionnent pas le démarrage. Toute ressource graphique doit être autorisée à la redistribution.

La 0.4 propose une [visite interactive du bureau](interface.md) à la demande. Elle permet de comparer les thèmes avant confirmation, d’apprendre les raccourcis et d’ouvrir un exercice hors ligne. La présentation de l’installateur reprend les composants de la visite. Toolbox emploie une interface web locale commune à la fenêtre Qt et à l’aperçu autonome.

La 0.5 ajoute [Myasec Welcome](welcome.md) après installation. L’assistant bilingue fonctionne hors ligne, reprend une configuration interrompue et transmet les profils à Toolbox.

La 0.5.1 ajoute deux parcours qui reprennent le thème existant. La configuration express regroupe les choix essentiels en cinq écrans. La configuration personnalisée en compte dix avec les options d’accessibilité, le fuseau horaire et les formats régionaux, le réseau, le matériel et la confidentialité. Les deux permettent de tester le clavier et de relire les choix avant validation. Welcome efface le brouillon par défaut après confirmation. Le Store et la reprise des téléchargements restent à réaliser.

## 7. Validation et publication

Objectifs à mesurer, sans garantie à ce stade. Minimum visé de 2 cœurs, 4 Gio de RAM, 40 Gio de disque et 1280 × 720. Configuration recommandée de 4 à 8 cœurs, 16 Gio, 100 Gio et 1920 × 1080. Mesurer séparément la base et les profils volumineux.

Tester d’abord QEMU/KVM, puis VirtualBox, VMware, Proxmox et Hyper-V. Tester ensuite sur des PC Intel et AMD avec GPU Intel, AMD et NVIDIA. Pour chaque combinaison, publier le résultat observé et distinguer les configurations non testées.

| Version | Condition de passage |
| --- | --- |
| 0.1 Alpha | Démarrage live reproductible selon A01 |
| 0.2 Alpha | Session Plasma fonctionnelle, y compris sans accélération 3D |
| 0.3 Alpha | Installation graphique hors ligne sur disque virtuel vierge |
| 0.3.5 Alpha | Trois thèmes globaux KDE et sélection hors ligne en VM |
| 0.3.6 Alpha | Centre de contrôle, connexion SDDM et installation Myasec |
| 0.4 Alpha | Base métier disponible et profils installables |
| 0.5 Alpha | Première connexion et reprise dans Welcome |
| 0.5.1 Alpha | Parcours express et personnalisé testés hors ligne après retrait de l’ISO |
| 0.6 Alpha | Sécurité, mises à jour et restauration vérifiées |
| 0.6.1 Alpha | [Contrôles en VM](#52-validation-en-vm--061-alpha) du réseau, d’AppArmor, de Recovery et du manque d’espace lors des mises à jour |
| 0.7 Beta | [Mesures de ressources et matrice des VM](vm-0.7.md) publiées, navigateur Brave intégré |
| 0.8 Beta | Pilotes, SSD, chiffrement et dual boot testés |
| 0.9 RC | Parcours bilingues, applications V1, licences et signatures vérifiés |
| 1.0 Genesis | Tests bloquants réussis, guide de dépannage et téléchargement officiel disponibles |

Le site officiel présentera les téléchargements vérifiables, les guides FR/EN, le catalogue, les notes de version et la feuille de route. GitHub Issues et Discussions serviront au suivi public. Un espace Discord est prévu ultérieurement. Aucun service externe n’est requis pour utiliser le système localement.
