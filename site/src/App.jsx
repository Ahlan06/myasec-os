import { useEffect, useState } from "react";
import Home from "./pages/Home.jsx";
import Get from "./pages/Get.jsx";
import Tools from "./pages/Tools.jsx";
import News from "./pages/News.jsx";
import { Docs, Community } from "./pages/Docs.jsx";
import { REPO } from "./data/content.js";

const PAGES = {
  accueil: ["Accueil", Home],
  obtenir: ["Obtenir", Get],
  outils: ["Outils", Tools],
  actualites: ["Actualités", News],
  documentation: ["Documentation", Docs],
  communaute: ["Communauté", Community]
};

const read = () => (PAGES[location.hash.slice(1)] ? location.hash.slice(1) : "accueil");

export function Logo({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
      <path d="M2 51 12 9 32 28 52 9 62 51 43 38 32 51 21 38Z" />
    </svg>
  );
}

export default function App() {
  const [page, setPage] = useState(read);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const change = () => { setPage(read()); setOpen(false); window.scrollTo(0, 0); };
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);

  useEffect(() => {
    document.title = page === "accueil" ? "Myasec OS" : `${PAGES[page][0]} · Myasec OS`;
  }, [page]);

  const Page = PAGES[page][1];
  return (
    <>
      <header className="nav">
        <nav aria-label="Navigation principale">
          <a className="brand" href="#accueil"><Logo />Myasec OS</a>
          <button className="burger" aria-expanded={open} aria-controls="links" onClick={() => setOpen(!open)}>
            {open ? "Fermer" : "Menu"}
          </button>
          <ul id="links" className={open ? "open" : ""}>
            {Object.entries(PAGES).slice(1).map(([key, [label]]) => (
              <li key={key}><a href={`#${key}`} aria-current={page === key ? "page" : undefined}>{label}</a></li>
            ))}
            <li><a href={REPO}>GitHub</a></li>
          </ul>
        </nav>
      </header>
      <main><Page /></main>
      <Footer />
    </>
  );
}

function Footer() {
  return (
    <footer>
      <div className="column">
        <p className="notes">
          Les écrans présentés sont rendus depuis le code de Myasec OS 0.6 Alpha, avec des données d’exemple pour Recovery.
          Dans le système, les icônes et la barre du haut peuvent différer. Myasec OS est une version expérimentale,
          à utiliser dans une machine virtuelle.
        </p>
        <div className="sitemap">
          <div><h3>Découvrir</h3><a href="#accueil">Accueil</a><a href="#outils">Outils inclus</a><a href="#actualites">Actualités</a></div>
          <div><h3>Obtenir</h3><a href="#obtenir">Essayer en VM</a><a href={`${REPO}/blob/main/iso/README.md`}>Construire l’ISO</a></div>
          <div><h3>Apprendre</h3><a href="#documentation">Documentation</a><a href={`${REPO}/blob/main/docs/installation-vm.md`}>Installation en VM</a></div>
          <div><h3>Participer</h3><a href="#communaute">Communauté</a><a href={`${REPO}/issues`}>Signaler un problème</a></div>
        </div>
        <p className="legal">
          Code original sous licence GPL-3.0-only. Les logiciels et visuels tiers gardent leurs licences.
          Projet indépendant, sans lien avec Apple ni avec Kali Linux.
        </p>
      </div>
    </footer>
  );
}
