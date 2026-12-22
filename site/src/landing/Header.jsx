import { useState } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { Logo } from "../desktop/icons.jsx";
import { LanguageSwitch, useT } from "../i18n.jsx";
import { ThemeToggle } from "../theme.jsx";

const SECTIONS = [["outils-inclus", ["Tools", "Outils"]], ["protection", ["Protection", "Protection"]], ["themes", ["Themes", "Thèmes"]]];

// Where to go on the presentation page once it is shown again.
export const jump = { to: null };

export default function Header({ download = false }) {
  const t = useT();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", y => setScrolled(y > 50));
  // Plain anchors would change the address, which also opens the desktop.
  const go = id => event => {
    if (download) { jump.to = id; return; }
    event.preventDefault();
    document.getElementById(id).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <header className={scrolled ? "top scrolled" : "top"}>
      <nav aria-label={t("Main navigation", "Navigation principale")}>
        <a className="name" href="#presentation" onClick={go("presentation")}><Logo />Myasec OS</a>
        <ul>
          {SECTIONS.map(([id, label]) => <li key={id}><a href="#presentation" onClick={go(id)}>{t(...label)}</a></li>)}
          <li><a href="#telecharger" aria-current={download ? "page" : undefined}>{t("Download", "Télécharger")}</a></li>
        </ul>
        <div className="prefs"><LanguageSwitch /><ThemeToggle /></div>
        <a className="cta small" href="#outils"><span>{t("Try ", "Tester le ")}</span>Toolbox</a>
      </nav>
    </header>
  );
}
