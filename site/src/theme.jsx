import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { THEMES } from "./data/themes.js";
import { useT } from "./i18n.jsx";

// As in the OS, the desktop theme decides: Éclipse is dark, Azur and Aurore are light.
// index.html applies the same rule before the first paint.
const Theme = createContext(null);
export const useTheme = () => useContext(Theme);

const first = () => {
  try { if (THEMES[localStorage.getItem("theme")]) return localStorage.getItem("theme"); } catch { /* Fall back to the system setting. */ }
  return matchMedia("(prefers-color-scheme:dark)").matches ? "Eclipse" : "Azur";
};

export function ThemeProvider({ children }) {
  const [theme, change] = useState(first);
  const light = useRef(THEMES[theme].dark ? "Azur" : theme);
  const { dark } = THEMES[theme];
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);

  // Saved on a real choice only, so a new visitor keeps following the system.
  const value = useMemo(() => {
    const setTheme = next => {
      if (!THEMES[next].dark) light.current = next;
      change(next);
      try { localStorage.setItem("theme", next); } catch { /* Private browsing: the choice lasts for this visit. */ }
    };
    return { theme, dark, setTheme, toggle: () => setTheme(dark ? light.current : "Eclipse") };
  }, [theme]);
  return <Theme.Provider value={value}>{children}</Theme.Provider>;
}

const RAYS = "M12 1.5v2.5M12 20v2.5M1.5 12h2.5M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8";

export function ThemeToggle() {
  const { dark, toggle } = useTheme();
  const t = useT();
  const label = dark ? t("Switch to light theme", "Passer au thème clair") : t("Switch to dark theme", "Passer au thème sombre");
  return (
    <button className="mode" title={label} aria-label={label} onClick={toggle}>
      <svg key={String(dark)} viewBox="0 0 24 24" aria-hidden="true">
        {dark ? <><circle cx="12" cy="12" r="4.5" /><path d={RAYS} /></> : <path d="M20.5 14.3A8.8 8.8 0 1 1 9.7 3.5a7 7 0 0 0 10.8 10.8Z" />}
      </svg>
    </button>
  );
}
