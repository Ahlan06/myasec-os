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

## Le film de l'accueil

`src/landing/Film.jsx` : la vidéo fournie par le propriétaire (portable qui tourne, 10 s, sans coupure). Deux versions, `film-jour` sur blanc et `film-nuit` détourée sur fond sombre, chacune en grande et petite taille.

## Le fond

`src/veil/` : un fond très lent derrière l'accueil et la page Télécharger : des voiles de lumière en thème sombre, une soie irisée en thème clair. Il est dessiné au tiers de la définition et 30 fois par seconde. Fixe si le système demande moins d'animations.

## La section fluide

`src/fluid/` : des gouttes qui fusionnent, derrière la fin de la page d'accueil. WebGL sans bibliothèque. L'image devient moins fine si l'ordinateur ralentit, s'arrête hors de l'écran et reste fixe si le système demande moins d'animations.

## La page Télécharger

Adresse `#telecharger`, dans `src/download/`. Pour une nouvelle version, modifier seulement `src/data/release.js` : adresse, taille et empreinte du fichier. Les réglages par ordinateur sont dans `src/data/computers.js` ; n'y écrire comme testé que ce qui l'a été.

La vérification du fichier se fait dans le navigateur, sans envoi. Elle repère un fichier abîmé, elle ne remplace pas une signature.

## Les outils du Toolbox

Dans le Toolbox du site, « Ouvrir » lance un outil qui marche dans le navigateur (`src/lab/`) :

- **Wireshark** : lit de vraies captures pcap et pcapng, avec des filtres et une enquête en trois questions.
- **Terminal** : `dig`, `whois` et `curl` vont vraiment sur Internet ; `tshark`, `jq`, `sha256sum` et d'autres travaillent sur place. Un outil qui ne peut pas tourner dans une page web le dit et donne sa version dans l'ISO.
- **Internet** : recherche sur Wikipédia et ouverture des sites qui l'acceptent. Les autres s'ouvrent dans un onglet.
- **Métadonnées**, **mots de passe** et **Kate**.

Aucun serveur ne nous appartient : les questions partent du navigateur vers `dns.google` (ou `cloudflare-dns.com`), `rdap.org`, Wikipédia, ou l'adresse demandée. Les fichiers ouverts ne sont jamais envoyés. `src/lab/versions.json` vient des paquets de l'ISO 0.6.1.

    npm test    # lecture des captures comparée au vrai TShark s'il est installé

## Langues

Le site est en anglais par défaut, avec un choix EN / FR dans la barre du haut. Chaque texte s'écrit `t("English", "Français")`, comme dans les applications (`src/i18n.jsx`).

## Thème clair et sombre

Le bouton soleil / lune suit la logique de l'OS : la lune choisit Éclipse, le soleil revient au dernier thème clair. Sans choix enregistré, le site suit le réglage du système (`src/theme.jsx`, et le script de `index.html` avant le premier affichage).
