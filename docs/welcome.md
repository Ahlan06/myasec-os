# Myasec Welcome · 0.5 Alpha

![Myasec Welcome en français sur le disque installé](screens/welcome-fr.png)

[Captures et résultats QEMU dans l’artefact alpha-evidence](https://github.com/Ahlan06/myasec-os/actions/runs/50612102541).

L’assistant s’ouvre à la première connexion au bureau Plasma **après installation**. Aucune connexion Internet ni création de compte en ligne n’est requise.

## Essayer sans installer

Dans la session Live, appuie sur **Alt + Espace**, saisis **Myasec Welcome** et choisis **Français**. La mention **Aperçu** apparaît en haut de la fenêtre. Tu peux parcourir les six écrans. Fermer cet aperçu ne modifie ni tes préférences de bureau ni ta sélection de profils. Si tu ouvres les réglages réseau de KDE, ils agissent sur la session en cours.

## Configurer ton bureau

1. **Langue** — Choisis français ou anglais. L’assistant change de langue immédiatement.
2. **Clavier** — Sélectionne AZERTY français ou QWERTY américain indépendamment de la langue. Le dessin montre la disposition choisie. La langue et le clavier de Plasma prennent effet à la prochaine connexion. Le clavier de l’installateur et celui de l’écran de connexion restent américains.
3. **Réseau** — Ouvre les réglages Wi-Fi et Ethernet de KDE si nécessaire ou choisis **Continuer hors ligne**. La détection d’une connexion locale ne garantit pas l’accès à Internet.
4. **Apparence** — Prévisualise Éclipse, Azur ou Aurore. Choisir une autre ambiance change le thème et le fond d’écran à la validation.
5. **Profils** — Sélectionne un ou plusieurs des sept profils, ou laisse les cases vides. Les profils complètent les 71 paquets déjà inclus. La validation enregistre la sélection dans **Myasec Toolbox → Profils**. Elle ne lance aucun téléchargement.
6. **Récapitulatif** — Vérifie tes choix et utilise **Retour** pour les corriger. Choisis **Appliquer et terminer** pour les enregistrer. Si un réglage échoue, l’assistant conserve tes choix pour réessayer. Certains réglages peuvent déjà avoir été appliqués.

Pour télécharger les logiciels plus tard, connecte la VM au réseau puis ouvre [Myasec Toolbox](logiciels-0.4.md). Contrôle la liste des paquets et la mise à jour proposée avant de confirmer dans Konsole.

## Après la reconnexion

![Bureau Azur après la troisième connexion, calendrier en français](screens/welcome-ready-fr.png)

Lors du [test QEMU](https://github.com/Ahlan06/myasec-os/actions/runs/50612102541), la première session a été interrompue au choix des profils. La deuxième a repris au même endroit et enregistré les réglages. La troisième a ouvert directement le bureau en français avec le thème Azur.

## Quitter ou reprendre

- **Échap** ferme l’assistant. Si tu n’as pas terminé la première configuration, elle reprendra à la prochaine connexion.
- **Configurer plus tard** désactive l’ouverture automatique et conserve les choix. Pour reprendre, cherche **Myasec Welcome** ou **Bienvenue sur Myasec OS** avec **Alt + Espace**.
- Une fois la configuration terminée, tu peux relancer l’assistant depuis le menu des applications.

Utilise **Tab** et **Espace** pour choisir un élément, **←** et **→** pour changer d’étape et **Entrée** pour continuer ou valider sur le dernier écran. **Ctrl + L** change la langue. Les touches **1** à **7** sélectionnent les options dans l’ordre affiché.

## Données locales

Chaque compte possède son propre fichier de reprise dans `$XDG_STATE_HOME/myasec/welcome.json`, par défaut `~/.local/state/myasec/welcome.json`. Il contient l’étape, l’état de l’assistant, la langue, le clavier, le thème et les identifiants des profils. KDE et NetworkManager gèrent les connexions réseau. Welcome ne recueille aucun mot de passe.
