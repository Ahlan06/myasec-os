import { useEffect, useState } from "react";
import { REPO } from "../data/content.js";
import { Logo } from "./icons.jsx";

const now = () => new Date().toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function MenuBar({ links, front, open }) {
  const [time, setTime] = useState(now);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setTime(now()), 5000);
    return () => clearInterval(timer);
  }, []);
  const go = id => event => { event.preventDefault(); setMenu(false); open(id); };
  return (
    <header className="menubar">
      <nav aria-label="Navigation principale" onKeyDown={event => event.key === "Escape" && setMenu(false)}>
        <a className="brand" href="#bureau" onClick={go("accueil")}><Logo />Myasec OS</a>
        <button className="burger" aria-expanded={menu} aria-controls="links" onClick={() => setMenu(!menu)}>Menu</button>
        <ul id="links" className={menu ? "open" : undefined}>
          {links.map(([id, label]) => (
            <li key={id}><a href={`#${id}`} aria-current={front === id ? "page" : undefined} onClick={go(id)}>{label}</a></li>
          ))}
          <li><a href={REPO}>GitHub</a></li>
          <li><a href="#presentation">Quitter le bureau</a></li>
        </ul>
      </nav>
      <time>{time}</time>
    </header>
  );
}
