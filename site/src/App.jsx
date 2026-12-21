import { useEffect, useState } from "react";
import Home from "./pages/Home.jsx";
import Get from "./pages/Get.jsx";
import Tools from "./pages/Tools.jsx";
import News from "./pages/News.jsx";
import { Docs, Community } from "./pages/Docs.jsx";
import Logo from "./components/Logo.jsx";
import { REPO } from "./data/content.js";
import { THEMES } from "./data/themes.js";

const PAGES = {
  accueil: ["Accueil", Home],
  obtenir: ["Obtenir", Get],
  outils: ["Outils", Tools],
  actualites: ["Versions", News],
  documentation: ["Documentation", Docs],
  communaute: ["Communauté", Community]
};

const read = () => (PAGES[location.hash.slice(1)] ? location.hash.slice(1) : "accueil");

const saved = () => {
  try { return THEMES[localStorage.getItem("theme")] ? localStorage.getItem("theme") : "azur"; } catch { return "azur"; }
};

export default function App() {
  const [theme, setTheme] = useState(saved);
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

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("theme", theme); } catch { /* Private browsing: the choice lasts for this visit. */ }
  }, [theme]);

  const Page = PAGES[page][1];
  return (
    <>
      <header className="nav">
        <nav aria-label="Navigation principale">
          <a className="brand" href="#accueil"><Logo size={22} />Myasec OS</a>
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
      <main><Page theme={theme} setTheme={setTheme} /></main>
      <Footer />
    </>
  );
}

function Footer() {
  return (
    <footer>
      <p>Code sous licence GPL-3.0-only. Les logiciels et visuels tiers gardent leurs licences.</p>
      <p>Projet indépendant, sans lien avec Apple ni avec Kali Linux.</p>
      <p><a href={REPO}>Code source</a> <a href={`${REPO}/issues`}>Signaler un problème</a></p>
    </footer>
  );
}
