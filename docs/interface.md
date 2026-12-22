**Français** · [English](interface.en.md)

# Myasec Tour et identité visuelle

![Visite en français pendant le test en VM](screens/tour-fr.png)

[Capture de la session Live 0.4 Alpha sous QEMU](https://github.com/Ahlan06/myasec-os/actions/runs/50549761717).

## Première connexion

[Myasec Welcome](welcome.md) propose un parcours express et un parcours personnalisé. Tous deux permettent de tester le clavier, de choisir un thème et de préparer des profils pour Toolbox. Le second ajoute les réglages régionaux, l’accessibilité, le réseau détaillé, un aperçu du matériel et la confidentialité. La visite du bureau reste accessible à tout moment. Welcome et Toolbox partagent la même fenêtre Qt WebEngine et les mêmes styles. Myasec Tour utilise Qt Quick.

## Faire le tour du bureau

Sous Plasma, ouvre la recherche avec **Alt + Espace** et saisis **Myasec Tour** ou **Découvrir Myasec OS**. Le lien se trouve aussi en bas de la barre latérale de Myasec Toolbox. La visite est disponible sur l’ISO et après installation. Elle ne s’ouvre pas toute seule et fonctionne hors ligne.

| Chapitre | Ce que tu peux faire |
| --- | --- |
| Aperçu | Découvrir les trois bureaux, lancer la visite ou ouvrir Toolbox |
| Thèmes | Comparer Éclipse, Azur et Aurore. Seul **Appliquer le thème** change le bureau et son fond d’écran |
| Raccourcis | Essayer **Meta + Maj + C** pour le centre de contrôle et **Alt + Espace** pour la recherche |
| Outils | Ouvrir trois trames d’exemple dans Wireshark ou consulter les profils dans Toolbox |

Clique sur **FR** ou **EN** pour changer la langue de la visite. La langue du système reste inchangée. Les flèches gauche et droite changent de chapitre. **Début** et **Fin** vont au premier et au dernier écran. **Ctrl + L** change la langue. Dans **Thèmes**, les touches **1**, **2** et **3** prévisualisent les trois ambiances. Pour garder ton image de fond, utilise [Apparence Myasec](apparence.md).

Le bouton de lecture lance le défilement. Tu peux mettre en pause, reprendre ou rejouer. Le défilement s’interrompt lorsque la fenêtre perd le focus. **Échap** et **Terminé** ferment la visite. Les modifications de la session Live disparaissent à l’arrêt.

## Direction visuelle

La première vue montre le produit. Une phrase dit à quoi il sert. Un bouton fait essayer la fonction présentée. Les vues suivantes combinent une action concrète, une courte explication et une capture qui correspond au résultat. Le centre de contrôle, le dock et la barre supérieure restent ceux de Plasma.

La présentation s’inspire du découpage de [iPhone-clone](https://github.com/baibhavsagar/iPhone-clone/tree/a90f7e1bfd26766eeda4110d0bf6f234cd8c71b3/src). L’ouverture utilise trois bureaux Myasec. Les finitions du produit deviennent des thèmes KDE et les démonstrations ouvrent les applications locales. Les cinq images proviennent de [la VM Myasec 0.4](https://github.com/Ahlan06/myasec-os/actions/runs/50547517083). Ce sont des aperçus fixes. Les boutons agissent sur la session en cours.

## Fenêtre de Myasec Toolbox

![Myasec Toolbox en français sous Plasma](screens/toolbox-fr.png)

[Capture de la VM et aperçu HTML dans l’artefact alpha-evidence](https://github.com/Ahlan06/myasec-os/actions/runs/50605300784).

Toolbox utilise une seule interface HTML et CSS dans la session Plasma et dans l’aperçu web. La barre latérale, la recherche et les raccourcis restent disponibles sans service distant. Les [instructions de démarrage](logiciels-0.4.md) présentent les actions et les raccourcis.

Dans l’ISO, la barre de menus de Plasma mesure 28 pixels logiques. La fenêtre demande à KWin le flou d’arrière-plan. Quand ce service est indisponible, elle combine un aperçu flouté du fond d’écran Myasec et une teinte plus soutenue pour garder les libellés lisibles. Dans un navigateur, la barre de menus mesure 26 pixels. La pile typographique utilise la police système sur macOS et Inter dans Myasec. Les pictogrammes sont des tracés SVG locaux.

Le dessin s’inspire de la [barre de menus de macOS-react](https://github.com/gianlucajahn/macOS-react/blob/849af2a3a8e1dc133c6fa3573a1c46cf429b16ea/weather-forecast/src/components/NavBar/NavBar.scss), des [contrôles de fenêtre de MacScape](https://github.com/Dragon-Born/MacScape/blob/b0e6a682990e661b3fde100a7632712770f021f4/src/components/Window/WindowHeader.tsx) et de la [navigation de MacOS Web Simulator](https://github.com/LikhithSP/MacOS-Web-Simulator/blob/9f3000cb8370463353806dfb784de8402be58e4a/src/app/Finder.jsx). Le code de Toolbox et ses icônes sont propres à Myasec.

Les prochaines applications peuvent réutiliser [les composants Qt Quick](../apps/ui) et suivre [le guide de contribution](../CONTRIBUTING.md). La [fiche des sources](../desktop/credits/SOURCES.md) précise l’origine des visuels et du code.
