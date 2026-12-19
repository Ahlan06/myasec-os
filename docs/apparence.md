# Apparence de Myasec OS 0.3.5 Alpha

Dans le menu des applications, cherche **Apparence Myasec** ou **Myasec Appearance**. Le raccourci est également épinglé dans le dock. Choisis une carte puis clique sur **Appliquer**. Décoche **Changer aussi le fond d’écran** pour conserver ton image personnelle.

| Thème | Palette | Fond d’écran |
| --- | --- | --- |
| Éclipse | Indigo sombre, violet et bleu | Rubans de verre |
| Azur | Bleu glacier et turquoise | Lac alpin |
| Aurore | Ivoire, pêche et rouge profond | Dunes au lever du soleil |

Éclipse est le thème initial des nouveaux comptes. Les choix sont propres à chaque utilisateur. En mode Live, ils disparaissent à l’arrêt. Pour les conserver, [installe le système sur un disque virtuel neuf](installation-vm.md).

## Personnaliser chaque élément

- **Configuration du système → Couleurs et thèmes → Thème global** permet de choisir les trois thèmes KDE. Pour conserver tes panneaux, garde l’option de disposition du bureau décochée. Le sélecteur Myasec ne demande jamais de réinitialisation de la disposition.
- **Couleurs** et **Icônes** permettent de combiner les palettes indépendamment. Le changement de thème global peut remplacer ces choix.
- Pour régler le fond d’écran indépendamment, fais un clic droit sur le bureau puis choisis la configuration du bureau et du fond d’écran.
- Le mode édition de Plasma permet de déplacer ou retirer le widget **Myasec Pulse**, d’ajouter des composants et de modifier le dock. Pour rétablir la disposition initiale, sélectionne explicitement la disposition du thème global. Cela remplace tes panneaux et widgets.

## Choix techniques

Le dock flottant, les indicateurs des applications ouvertes et la barre supérieure utilisent un style Plasma Myasec. Le dock donne aussi accès à Gwenview et KCalc. La police du bureau est Inter. Les icônes SVG Myasec utilisent Breeze et hicolor en complément.

Les décorations Aurorae de Myasec affichent trois boutons à gauche de la fenêtre active. Le rouge ferme la fenêtre, le jaune la réduit et le vert l’agrandit ou la restaure. Au survol, leurs symboles apparaissent. Les applications qui dessinent elles-mêmes leur barre de titre peuvent conserver leurs propres boutons. Les trois fonds sont des images fixes dérivées des maquettes. Les aperçus sont réduits à 480 pixels de largeur pour le sélecteur. Celui-ci se ferme après application.

Les deux tuiles de Pulse affichent la date et l’heure, puis les mesures des capteurs locaux de KDE. Le cercle extérieur indique l’activité du processeur et le cercle intérieur la mémoire utilisée. Le rafraîchissement du processeur et de la mémoire est limité à une mise à jour toutes les trois secondes. Aucun téléchargement météo, service de géolocalisation ou calcul continu de réfraction du fond d’écran n’est nécessaire. Les fenêtres restent lisibles avec le rendu logiciel.

Les références sont [Liquid Glass KDE Widgets](https://github.com/jaxparrow07/liquidglass-kde-widgets/tree/3d8e15c) pour les surfaces translucides et [MacTahoe Icon Theme](https://github.com/vinceliuice/MacTahoe-icon-theme/tree/839848b9) pour les familles de couleurs et l’héritage des icônes. Les scripts de ces projets ne sont pas exécutés. Leurs polices et icônes Apple ne sont pas distribuées avec ces thèmes.
