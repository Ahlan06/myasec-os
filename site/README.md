# Site de Myasec OS

Site de présentation en React (Vite), avec Motion (Framer Motion) et la police Geist, sous licence OFL.

    npm ci
    npm run dev           # aperçu local
    npm run build         # site statique dans dist/
    npm run build:single  # un seul fichier HTML dans dist-single/

- Textes et actualités : `src/data/content.js`
- Liste des paquets : lue directement dans `../packages/toolbox.json`

## Mise en ligne

`vercel.json`, à la racine du dépôt, indique à Vercel comment construire ce dossier.

## Deux parties

- `src/landing/` : page de présentation, à l'adresse du site. Règles visuelles en tête de `landing.css`.
- Le bureau s'ouvre avec `#outils`, `#bureau` et les autres adresses listées dans `src/App.jsx`.

## Le bureau

- `src/desktop/` : barre du haut, dock, fenêtres et applications réelles.
- `src/windows/` : contenu écrit pour le site (installer, versions, documentation, communauté).
- `src/data/` : textes et thèmes. Les paquets viennent de `../packages/toolbox.json`.

Toolbox, Welcome et Recovery sont chargés depuis `../apps/*/web`, sans copie. `src/desktop/bridge.js` répond à la place de Python avec des données d'exemple. Une modification de ces applications change donc le site.

Couleurs, verre et police reprennent `../apps/toolbox/web/style.css`. L'image de l'installeur est un aperçu hors VM (Calamares 3.3.5).

## Langues

Le site est en anglais par défaut, avec un choix EN / FR dans la barre du haut. Chaque texte s'écrit `t("English", "Français")`, comme dans les applications (`src/i18n.jsx`).

## Thème clair et sombre

Le bouton soleil / lune suit la logique de l'OS : la lune choisit Éclipse, le soleil revient au dernier thème clair. Sans choix enregistré, le site suit le réglage du système (`src/theme.jsx`, et le script de `index.html` avant le premier affichage).
