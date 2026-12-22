**Français** · [English](logiciels-0.4.en.md)

# Myasec OS 0.4 Alpha — utiliser les logiciels

Dans KDE, appuie sur **Alt + Espace**, saisis **Myasec Toolbox** et valide. L’application fonctionne en français ou en anglais selon la langue de la session. Cette alpha démarre par défaut en anglais. Le bureau, le dock, le centre de contrôle et les trois thèmes restent disponibles.

## Trouver un outil

Les 22 raccourcis se répartissent entre **Cybersécurité**, **DevOps**, **Cloud** et **Espace de travail**. Les deux commandes à côté de la recherche alternent entre listes et icônes. Clique sur l’étoile d’un outil pour le retrouver dans **Favoris**.

| Raccourci dans Toolbox | Action |
| --- | --- |
| Ctrl + F | Chercher dans tous les outils ou filtrer la liste des paquets et profils |
| Ctrl + 1 à 4 | Changer de catégorie |
| Ctrl + B | Afficher ou masquer la barre latérale |
| Ctrl + L | Changer la langue de Toolbox |
| Échap | Effacer la recherche |

La version HTML de démonstration se trouve dans l’artefact **alpha-evidence** de GitHub Actions. Elle fonctionne sans réseau. Les lanceurs y affichent une description et les profils restent en aperçu. Pour lancer un logiciel ou installer un profil, ouvre Toolbox dans Myasec OS.

## Essayer la base sans réseau

Dans **Cybersecurity** (Cybersécurité), clique sur **Ouvrir** en face de **Wireshark**. Tu verras trois requêtes ARP synthétiques vers 192.0.2.2, 192.0.2.3 et 192.0.2.4. Aucune capture réelle ni permission supplémentaire n’est nécessaire. **KeePassXC** ouvre le gestionnaire de mots de passe. Dans **DevOps**, **Docker**, **Kubernetes** et **OpenTofu** affichent leurs versions locales dans Konsole. Dans **Cloud**, les boutons **AWS CLI**, **Azure CLI** et **Google Cloud** font de même sans connexion à un compte.

L’entrée **Included packages** (Paquets inclus) affiche les 71 paquets sélectionnés dans la base. Ils restent installés après le retrait de l’ISO. Le nombre compte aussi les outils déjà présents dans le bureau, comme Kate et Konsole. Les bibliothèques et autres dépendances sont comptées séparément dans le manifeste complet.

| Domaine | Logiciels de la base |
| --- | --- |
| Analyse réseau et fichiers | Wireshark, TShark, tcpdump, traceroute, MTR, net-tools, BIND, HTTPie, Bandit, ExifTool, Binwalk, YARA |
| Protection et accès | KeePassXC, GnuPG, OpenSSL, Lynis, UFW, WireGuard, OpenVPN, OpenSSH, Remmina |
| Conteneurs et infrastructure | Docker, Compose, Buildx, LazyDocker, Dive, kubectl, Helm, Kustomize, kubectx et kubens, OpenTofu, Ansible Core |
| Livraison et supervision | Git, Git LFS, GitHub CLI, GLab, LazyGit, pre-commit, Make, btop, htop, iotop, ncdu |
| Cloud | AWS CLI v2, Azure CLI, Google Cloud CLI, rclone, s3cmd, MinIO Client |
| DevSecOps | Gitleaks, SOPS, age, ShellCheck |
| Développement et terminal | Kate, Neovim, Python, pipx, uv, Bash, Zsh, SQLite, Konsole, Fastfetch, tmux, eza, bat, fzf, ripgrep, zoxide, jq, yq |

Les commandes cloud distantes demandent du réseau et tes propres autorisations. L’image ne contient aucun compte. Docker et le serveur SSH sont arrêtés. Le compte ne rejoint ni le groupe docker ni le groupe wireshark. Sur un système installé avec la 0.6, UFW est actif et refuse les connexions entrantes. Cette politique n’est vérifiée que sur le système installé, pas dans la session Live.

## Ajouter des profils après installation

1. [Installe sur le disque virtuel neuf](installation-vm.md), éjecte l’ISO et vérifie le démarrage hors ligne. Crée un instantané de la VM avant toute mise à jour. Depuis la 0.6, [Recovery](recovery.md) crée aussi un point avant la mise à jour des paquets.
2. Pour télécharger des compléments, connecte la VM installée à Internet en mode NAT. Dans **Profiles** (Profils), coche les ensembles souhaités. Tu peux conserver la sélection sur ce compte et revenir plus tard. En Live, l’aperçu est temporaire et l’installation des profils est désactivée.
3. Vérifie les estimations de téléchargement et d’espace installé. Elles portent sur les paquets directs manquants aux versions de la construction. Les dépendances et la mise à jour du système peuvent augmenter ces chiffres.
4. Clique sur **Review in Konsole** (Vérifier dans Konsole). Saisis ton mot de passe administrateur dans Konsole. Lis la transaction complète de Pacman avant de confirmer. Elle inclut la mise à jour du système. En cas d’échec, vérifie le réseau, l’horloge et l’espace disponible avant de réessayer. Ne désactive pas la vérification des signatures.
5. Reviens dans Toolbox après la transaction. L’application relit les paquets installés. Redémarre après une mise à jour du noyau.

| Profil | Compléments proposés |
| --- | --- |
| Cybersécurité | Sleuth Kit, ClamAV |
| Blue Team | GUFW, ClamAV, audit, Tailscale |
| DevOps | Collections Ansible, ansible-lint, TFLint, K9s, Podman, Buildah, Minikube, Kind, Glances |
| Cloud Engineer | eksctl, plugin d’authentification GKE, doctl, Scaleway CLI, OpenStack CLI, K9s |
| DevSecOps | Trivy, Syft, Cosign, OpenBao, TFLint |
| Développement | Go, Node.js, npm, GCC, DBeaver, clients PostgreSQL et MariaDB, Kitty, Starship, Yazi, tldr |
| Home Lab | QEMU, virt-manager, libvirt |

Les sept profils référencent 37 paquets distincts. Un paquet déjà installé comme dépendance ou présent dans plusieurs profils ne sera pas téléchargé deux fois. ClamAV et les analyses de vulnérabilités de Trivy nécessitent des bases à télécharger et à maintenir à jour. L’accélération de machines invitées dans une VM dépend de la virtualisation imbriquée.

## Écarts avec la cible V1

Le [catalogue V1](../profiles/catalog.md) reste la cible. Bruno, CyberChef, Semgrep, ImHex, Checkov, Hadolint et VSCodium sont absents des dépôts officiels consultés pour cette construction. Leur conditionnement et la vérification de leur provenance restent à faire. Aucun script d’installation tiers n’est lancé. Les autres options du catalogue qui ne figurent pas dans les tableaux sont reportées. Le choix de profils dans Calamares, la reprise automatique des téléchargements et le Store ne font pas partie de cette alpha.

Le [manifeste](../packages/toolbox.json) définit la sélection. Les artefacts de test GitHub Actions donnent les versions réellement installées, les tailles des archives, les tailles installées, les licences déclarées, les sources et les empreintes des paquets directs.
