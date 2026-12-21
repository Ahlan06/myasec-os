# Site de Myasec OS

Site de présentation en React (Vite), sans autre bibliothèque.

    npm ci
    npm run dev           # aperçu local
    npm run build         # site statique dans dist/
    npm run build:single  # un seul fichier HTML dans dist-single/

- Textes et actualités : `src/data/content.js`
- Liste des paquets : lue directement dans `../packages/toolbox.json`
- Accueil : la vraie application Toolbox, assemblée depuis `../apps/toolbox/web`
- Thèmes : `src/data/themes.js`, fonds d'écran repris de `../desktop/art`
- Images : Wireshark (0.4) et Welcome (0.5.1) capturés dans la VM ; l'installeur 0.6 est un aperçu hors VM, avec Calamares 3.3.5
- Police : Familjen Grotesk, sous licence OFL (`src/assets/font/OFL.txt`)
- Règles de mise en page : `DESIGN.md`

## Mise en ligne

`vercel.json`, à la racine du dépôt, indique à Vercel comment construire ce dossier.
