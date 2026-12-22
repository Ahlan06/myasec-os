**Français** · [English](apparence.en.md)

# Apparence de Myasec OS 0.5.1 Alpha

Pour comparer les trois bureaux sans changer de thème, ouvre [Découvrir Myasec OS](interface.md) et sélectionne **Thèmes**.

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

Le dock flottant, les indicateurs des applications ouvertes et la barre supérieure utilisent un style Plasma Myasec. Le dock donne aussi accès à Gwenview et KCalc. La police du bureau est Inter. Les icônes du dock et des dossiers viennent de MacTahoe. Le lanceur conserve le logo Myasec. Breeze et hicolor complètent les icônes manquantes.

**Apparence Myasec** utilise GTK 3 et coordonne les thèmes GTK 3, GTK 4 et Qt. Éclipse active MacTahoe Dark et les deux autres thèmes utilisent MacTahoe Light. Les applications Qt Widgets comme Dolphin utilisent le style MacTahoe de Kvantum. Le choix direct dans les thèmes globaux de KDE ne synchronise que la partie KDE. Pour synchroniser aussi GTK, passe par Apparence Myasec. Une application qui impose son propre style, notamment avec libadwaita, peut garder son apparence.

Les décorations Aurorae de Myasec affichent trois boutons à gauche de la fenêtre active. Le rouge ferme la fenêtre, le jaune la réduit et le vert l’agrandit ou la restaure. Au survol, leurs symboles apparaissent. Les applications qui dessinent elles-mêmes leur barre de titre peuvent conserver leurs propres boutons. Les trois fonds sont des images fixes dérivées des maquettes. Les aperçus sont réduits à 480 pixels de largeur pour le sélecteur. Celui-ci se ferme après application.

Les deux tuiles de Pulse affichent la date et l’heure, puis les mesures des capteurs locaux de KDE. Le cercle extérieur indique l’activité du processeur et le cercle intérieur la mémoire utilisée. Le rafraîchissement du processeur et de la mémoire est limité à une mise à jour toutes les trois secondes. Aucun téléchargement météo, service de géolocalisation ou calcul continu de réfraction du fond d’écran n’est nécessaire. Les fenêtres restent lisibles avec le rendu logiciel.

Les [révisions et licences MacTahoe](../desktop/tahoe/README.md) sont fournies avec les ressources. Aucun script d’installation externe n’est lancé. Pulse s’inspire de [Liquid Glass KDE Widgets](https://github.com/jaxparrow07/liquidglass-kde-widgets/tree/3d8e15c) et utilise ses propres composants QML, sans les polices ni les icônes Apple fournies avec ce projet.

## Centre de contrôle

Clique sur les deux interrupteurs à côté de l’horloge ou appuie sur **Méta + Maj + C**. **Échap** ferme le panneau. La loupe ouvre KRunner, également accessible par **Alt + Espace**.

- Clique sur Wi-Fi ou Bluetooth pour changer l’état de l’adaptateur. La flèche ouvre ses réglages. Sans adaptateur, la ligne ouvre directement les réglages.
- **Concentration** suspend les notifications ordinaires pendant une heure. Clique à nouveau pour arrêter plus tôt.
- **Apparence** ouvre le choix des trois thèmes. Les autres boutons lancent la vue d’ensemble et la capture d’une zone.
- Le curseur de luminosité pilote le premier écran reconnu par PowerDevil. Sans réglage disponible, le panneau propose les paramètres d’affichage. Le volume suit la sortie audio par défaut. Les boutons de lecture suivent le lecteur multimédia MPRIS actif.
- Les contrôles réseau passent par NetworkManager et BlueZ. Les tests de démarrage utilisent une VM sans carte réseau. Pendant les essais d’installation, laisse le réseau déconnecté.

Après installation, SDDM affiche le fond Éclipse avant l’ouverture de session. Le bureau reprend ensuite le choix du compte. [Sources et adaptations](../desktop/credits/SOURCES.md).
