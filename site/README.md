# Site de Myasec OS

Site de présentation en React (Vite), sans autre bibliothèque.

    npm ci
    npm run dev           # aperçu local
    npm run build         # site statique dans dist/
    npm run build:single  # un seul fichier HTML dans dist-single/

- Textes et actualités : `src/data/content.js`
- Liste des paquets : lue directement dans `../packages/toolbox.json`
- Images : écrans rendus depuis le code de la 0.6 Alpha, avec des données d'exemple pour Recovery

## Mise en ligne

`vercel.json`, à la racine du dépôt, indique à Vercel comment construire ce dossier.

L'accueil contient la vraie application Toolbox, assemblée depuis `../apps/toolbox/web` par `src/components/Toolbox.jsx`.
Police : Instrument Sans, licence OFL dans `src/assets/font/OFL.txt`.
