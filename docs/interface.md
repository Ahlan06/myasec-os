# Myasec Tour et identité visuelle

![Visite en français pendant le test en VM](screens/tour-fr.png)

[Capture de la session Live 0.4 Alpha sous QEMU](https://github.com/Ahlan06/myasec-os/actions/runs/50549761717).

## Faire le tour du bureau

Sous Plasma, ouvre la recherche avec **Alt + Espace** et saisis **Myasec Tour** ou **Découvrir Myasec OS**. Le lien se trouve aussi dans l’onglet **Accès rapide** de Myasec Toolbox. La visite est disponible sur l’ISO et après installation. Elle ne s’ouvre pas toute seule et fonctionne hors ligne.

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

Les prochaines applications peuvent réutiliser [les composants Qt Quick](../apps/ui) et suivre [le guide de contribution](../CONTRIBUTING.md). La [fiche des sources](../desktop/credits/SOURCES.md) précise l’origine des visuels et du code.
