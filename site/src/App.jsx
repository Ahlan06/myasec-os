import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useT } from "./i18n.jsx";
import { jump } from "./landing/Header.jsx";
import Landing from "./landing/Landing.jsx";
import { THEMES } from "./data/themes.js";
import { useTheme } from "./theme.jsx";
import Veil from "./veil/Veil.jsx";

const Desktop = lazy(() => import("./desktop/Desktop.jsx"));
const DESKTOP = ["bureau", "accueil", "outils", "welcome", "recovery", "apparence", "obtenir", "actualites", "documentation", "communaute",
  "terminal", "internet", "wireshark", "exiftool", "keepassxc", "kate"];

const Download = lazy(() => import("./download/Download.jsx"));

const which = () => (DESKTOP.includes(location.hash.slice(1)) ? "desktop" : location.hash === "#telecharger" ? "download" : "landing");

export default function App() {
  const [page, setPage] = useState(which);
  const { theme, setTheme } = useTheme();
  const t = useT();
  const scroll = useRef(0);

  useEffect(() => {
    const keep = () => { if (which() === "landing") scroll.current = scrollY; };
    const change = () => setPage(which());
    addEventListener("scroll", keep, { passive: true });
    addEventListener("hashchange", change);
    return () => { removeEventListener("scroll", keep); removeEventListener("hashchange", change); };
  }, []);

  // The presentation page opens where the reader left it, or at the part chosen in the menu.
  useEffect(() => {
    if (page === "desktop") return;
    document.title = page === "download" ? t("Download Myasec OS", "Télécharger Myasec OS") : "Myasec OS";
  }, [page, t]);
  useEffect(() => {
    if (page === "desktop") return;
    const part = page === "landing" && jump.to && document.getElementById(jump.to);
    jump.to = null;
    if (part) part.scrollIntoView({ behavior: "instant" }); else scrollTo({ top: page === "landing" ? scroll.current : 0, behavior: "instant" });
  }, [page]);

  if (page === "desktop") return <Suspense><Desktop theme={theme} setTheme={setTheme} /></Suspense>;
  return <><Veil dark={THEMES[theme].dark} />{page === "landing" ? <Landing theme={theme} setTheme={setTheme} /> : <Suspense><Download theme={theme} /></Suspense>}</>;
}
