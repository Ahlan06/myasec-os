import { useEffect, useState } from "react";
import { REPO } from "../data/content.js";
import { LanguageSwitch, useLanguage } from "../i18n.jsx";
import { ThemeToggle } from "../theme.jsx";
import { Logo } from "./icons.jsx";

const format = (date, lang) => date.toLocaleString(lang === "fr" ? "fr-FR" : "en-US", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function MenuBar({ links, front, open }) {
  const { t, lang } = useLanguage();
  const [time, setTime] = useState(() => new Date());
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 5000);
    return () => clearInterval(timer);
  }, []);
  const go = id => event => { event.preventDefault(); setMenu(false); open(id); };
  return (
    <header className="menubar">
      <nav aria-label={t("Main navigation", "Navigation principale")} onKeyDown={event => event.key === "Escape" && setMenu(false)}>
        <a className="brand" href="#bureau" onClick={go("accueil")}><Logo />Myasec OS</a>
        <button className="burger" aria-expanded={menu} aria-controls="links" onClick={() => setMenu(!menu)}>Menu</button>
        <ul id="links" className={menu ? "open" : undefined}>
          {links.map(([id, label]) => (
            <li key={id}><a href={`#${id}`} aria-current={front === id ? "page" : undefined} onClick={go(id)}>{t(...label)}</a></li>
          ))}
          <li><a href={REPO}>GitHub</a></li>
          <li><a href="#presentation">{t("Leave the desktop", "Quitter le bureau")}</a></li>
        </ul>
      </nav>
      <div className="prefs"><LanguageSwitch /><ThemeToggle /></div>
      <time>{format(time, lang)}</time>
    </header>
  );
}
