import { useEffect, useState } from "react";
import Home from "./pages/Home.jsx";
import Get from "./pages/Get.jsx";
import Tools from "./pages/Tools.jsx";
import News from "./pages/News.jsx";
import { Docs, Community } from "./pages/Docs.jsx";
import Logo from "./components/Logo.jsx";
import { REPO } from "./data/content.js";

const PAGES = {
  accueil: ["Accueil", Home],
  obtenir: ["Obtenir", Get],
  outils: ["Outils", Tools],
  actualites: ["Versions", News],
  documentation: ["Documentation", Docs],
  communaute: ["Communauté", Community]
};

const read = () => (PAGES[location.hash.slice(1)] ? location.hash.slice(1) : "accueil");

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
      <div>
        <p>Code sous licence GPL-3.0-only. Les logiciels et visuels tiers gardent leurs licences.</p>
        <p>Projet indépendant, sans lien avec Apple ni avec Kali Linux.</p>
        <p><a href={REPO}>GitHub</a> <a href={`${REPO}/issues`}>Signaler un problème</a></p>
      </div>
    </footer>
  );
}
