**Français** · [English](welcome.en.md)

# Myasec Welcome · 0.5.1 Alpha

![Choix de la configuration personnalisée au premier démarrage sur disque dans QEMU](screens/welcome-fr.png)

Welcome reprend la fenêtre et la barre latérale de Toolbox. Sélectionne une étape dans la barre latérale ou utilise les boutons **Retour** et **Continuer**.

Myasec Welcome s’ouvre à la première connexion au bureau Plasma **après installation**. Les deux parcours fonctionnent hors ligne. Utilise **Ctrl + L** pour passer de l’anglais au français pendant la configuration.

## Essayer depuis l’ISO

Dans la session Live, appuie sur **Alt + Espace** et cherche **Myasec Welcome**. La mention **Aperçu Live** apparaît en bas de la fenêtre. Tu peux aller jusqu’au récapitulatif sans enregistrer tes choix. Les réglages de KDE que tu ouvres séparément agissent sur la session en cours.

## Configuration express

Le parcours par défaut comporte cinq écrans, du choix du mode à la confirmation.

1. Sélectionne **Configuration express** et clique sur **Continuer**.
2. Choisis la langue et le clavier indépendamment. Essaie l’AZERTY français ou le QWERTY américain dans le champ de test. La connexion au réseau est facultative.
3. Coche les profils qui t’intéressent parmi les sept proposés, ou laisse les cases vides. Les 71 paquets de base sont déjà inclus.
4. Prévisualise Éclipse, Azur ou Aurore. Le thème et le fond d’écran changent à la validation.
5. Vérifie le récapitulatif. Utilise **Retour** pour corriger tes choix, puis **Appliquer et terminer** pour les enregistrer.

La sélection des profils est transmise à [Myasec Toolbox](logiciels-0.4.md). Pour télécharger des logiciels, ouvre **Profils** dans Toolbox avec le réseau actif, vérifie les paquets et la mise à jour proposée, puis confirme dans Konsole.

## Configuration personnalisée

Ce parcours comprend les cinq étapes précédentes et cinq écrans supplémentaires.

- **Accessibilité** permet d’agrandir le texte et de renforcer le contraste dans Welcome. La réduction des animations s’applique aussi à Plasma.
- **Région et heure** permet de rechercher un fuseau par ville et de choisir les formats français ou américains pour les dates, les nombres et la monnaie. Le fuseau s’applique à ton compte.
- **Réseau** affiche les réseaux Wi-Fi détectés. Utilise **Actualiser**, puis ouvre les réglages Wi-Fi et Ethernet de KDE pour te connecter, ou choisis **Continuer hors ligne**. Une connexion locale ne garantit pas l’accès à Internet.
- **Votre ordinateur** indique le type d’environnement, le processeur, la mémoire, l’espace libre et la carte graphique. Tu peux ouvrir les réglages d’affichage de KDE.
- **Confidentialité** te laisse conserver une copie locale de tes choix après validation. Par défaut, le fichier de reprise ne garde que la mention « terminé ».

![Fuseau Europe/Paris et formats français dans la VM](screens/welcome-region-fr.png)

La recherche de la barre d’outils permet de retrouver une étape par son nom.

## Quitter ou reprendre

- Ferme Welcome avec **Échap** pour reprendre la première configuration à la prochaine connexion. Si le curseur est dans un champ de saisie, appuie deux fois sur **Échap**.
- **Configurer plus tard** conserve le brouillon et désactive l’ouverture automatique. Pour reprendre, cherche **Myasec Welcome** ou **Bienvenue sur Myasec OS** avec **Alt + Espace**.
- Si l’application échoue pendant la validation, tes choix sont conservés pour réessayer. Certains réglages peuvent déjà avoir été appliqués.

Utilise **Tab** et **Espace** pour sélectionner un élément, **←** et **→** pour changer d’étape et **Entrée** pour continuer. Les touches **1** à **7** sélectionnent les options dans l’ordre affiché. **Ctrl + T** ouvre le champ de test du clavier et **Ctrl + F** place le curseur dans la recherche de ville.

## Après la configuration

L’écran de fin propose une visite de Myasec OS. Si tu as sélectionné des profils, tu peux aussi les ouvrir dans Toolbox. Déconnecte-toi puis reconnecte-toi pour utiliser la nouvelle langue, le clavier et les réglages régionaux de Plasma. **L’écran de connexion garde le clavier choisi dans l’installateur.**

![Bureau Azur après la troisième connexion, calendrier en français](screens/welcome-ready-fr.png)

Le [test QEMU et les captures de l’artefact alpha-evidence](https://github.com/Ahlan06/myasec-os/actions/runs/50779953813) couvrent le parcours express sur une copie temporaire du disque, puis la configuration personnalisée sur le disque d’origine. Welcome reprend à l’étape des profils après une interruption et laisse place au bureau à la connexion qui suit la validation.

## Données locales

Le fichier de reprise de chaque compte se trouve dans `$XDG_STATE_HOME/myasec/welcome.json`, par défaut `~/.local/state/myasec/welcome.json`. Il conserve l’étape et les choix en cours. Les brouillons de la version 0.5 reprennent à l’étape correspondante du mode personnalisé. Les réglages appliqués restent dans Plasma et Toolbox après l’effacement du brouillon.

Le texte du test clavier, la liste des réseaux et les caractéristiques matérielles ne sont pas enregistrés dans le brouillon. KDE et NetworkManager gèrent les connexions et les mots de passe réseau.
