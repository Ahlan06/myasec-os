import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Landing from "./landing/Landing.jsx";
import { useTheme } from "./theme.jsx";

const Desktop = lazy(() => import("./desktop/Desktop.jsx"));
const DESKTOP = ["bureau", "accueil", "outils", "welcome", "recovery", "apparence", "obtenir", "actualites", "documentation", "communaute",
  "terminal", "internet", "wireshark", "exiftool", "keepassxc", "kate"];

const onDesktop = () => DESKTOP.includes(location.hash.slice(1));

export default function App() {
  const [desktop, setDesktop] = useState(onDesktop);
  const { theme, setTheme } = useTheme();
  const scroll = useRef(0);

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
