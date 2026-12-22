import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { THEMES } from "./data/themes.js";
import Landing from "./landing/Landing.jsx";

const Desktop = lazy(() => import("./desktop/Desktop.jsx"));
const DESKTOP = ["bureau", "accueil", "outils", "welcome", "recovery", "apparence", "obtenir", "actualites", "documentation", "communaute"];

const onDesktop = () => DESKTOP.includes(location.hash.slice(1));
const savedTheme = () => {
  try { return THEMES[localStorage.getItem("theme")] ? localStorage.getItem("theme") : "Azur"; } catch { return "Azur"; }
};

export default function App() {
  const [desktop, setDesktop] = useState(onDesktop);
  const [theme, setTheme] = useState(savedTheme);
  const scroll = useRef(0);

  useEffect(() => {
    try { localStorage.setItem("theme", theme); } catch { /* Private browsing: the choice lasts for this visit. */ }
  }, [theme]);

  useEffect(() => {
    const keep = () => { if (!onDesktop()) scroll.current = scrollY; };
    const change = () => setDesktop(onDesktop());
    addEventListener("scroll", keep, { passive: true });
    addEventListener("hashchange", change);
    return () => { removeEventListener("scroll", keep); removeEventListener("hashchange", change); };
  }, []);

  // Leaving the desktop brings the reader back where they were.
  useEffect(() => {
    if (desktop) return;
    document.title = "Myasec OS";
    scrollTo({ top: scroll.current, behavior: "instant" });
  }, [desktop]);

  if (!desktop) return <Landing theme={theme} setTheme={setTheme} />;
  return <Suspense><Desktop theme={theme} setTheme={setTheme} /></Suspense>;
}
