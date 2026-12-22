import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Dock from "./desktop/Dock.jsx";
import LiveApp from "./desktop/LiveApp.jsx";
import MenuBar from "./desktop/MenuBar.jsx";
import Window from "./desktop/Window.jsx";
import { follow } from "./desktop/follow.js";
import { useWindows } from "./desktop/useWindows.js";
import { DOCS, NEWS } from "./data/content.js";
import { THEMES } from "./data/themes.js";
import About from "./windows/About.jsx";
import Install, { STEPS } from "./windows/Install.jsx";
import { Appearance, Community, Docs, News } from "./windows/Pages.jsx";
import Side from "./windows/Side.jsx";

const TITLES = {
  accueil: "À propos de Myasec OS", outils: "Toolbox", welcome: "Welcome", recovery: "Recovery", apparence: "Apparence",
  obtenir: "Installer Myasec OS", actualites: "Versions", documentation: "Documentation", communaute: "Communauté"
};
const SIZES = {
  accueil: [470, 486], outils: [928, 594], welcome: [928, 594], recovery: [928, 594], apparence: [680, 270],
  obtenir: [820, 580], actualites: [800, 440], documentation: [800, 470], communaute: [540, 380]
};
const LIVE = ["outils", "welcome", "recovery"];
const DOCK = ["accueil", "outils", "welcome", "recovery", "apparence", "obtenir", "actualites", "documentation"]
  .map(id => [id, { accueil: "Myasec OS", obtenir: "Installer" }[id] ?? TITLES[id]]);
const LINKS = [["obtenir", "Obtenir"], ["outils", "Outils"], ["actualites", "Actualités"], ["documentation", "Documentation"], ["communaute", "Communauté"]];

const route = () => (TITLES[location.hash.slice(1)] ? location.hash.slice(1) : "accueil");
const savedTheme = () => {
  try { return THEMES[localStorage.getItem("theme")] ? localStorage.getItem("theme") : "Azur"; } catch { return "Azur"; }
};

export default function App() {
  const [theme, setTheme] = useState(savedTheme);
  const [notice, setNotice] = useState("");
  const [step, setStep] = useState(STEPS[0][0]);
  const [version, setVersion] = useState(NEWS[0].version);
  const [group, setGroup] = useState(DOCS[0][0]);
  const { list, front, open, close, change, move, resize } = useWindows(SIZES, route());
  const current = useRef(list);
  current.current = list;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", THEMES[theme].dark);
    try { localStorage.setItem("theme", theme); } catch { /* Private browsing: the choice lasts for this visit. */ }
  }, [theme]);

  useEffect(() => {
    const change = () => open(route());
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, [open]);

  // The address follows the window in front, so a page can be shared.
  useEffect(() => {
    document.title = !front || front === "accueil" ? "Myasec OS" : `${TITLES[front]} · Myasec OS`;
    const hash = !front || front === "accueil" ? "" : `#${front}`;
    if (location.hash !== hash) history.replaceState(null, "", hash || location.pathname + location.search);
  }, [front]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const act = useCallback((id, command, event, x, y) => {
    const from = current.current.find(item => item.id === id);
    if (!from) return;
    if (command === "close") return close(id);
    if (command === "maximize") return change(id, { full: !from.full });
    if (command === "minimize") {
      const icon = document.querySelector(`[data-dock="${id}"]`)?.getBoundingClientRect();
      const [cx, cy] = icon ? [icon.left + icon.width / 2, icon.top] : [innerWidth / 2, innerHeight];
      return change(id, { min: true, to: `${cx - from.x - from.w / 2}px ${cy - from.y - from.h / 2}px` });
    }
    if (from.full || matchMedia("(max-width:760px)").matches) return;
    document.body.classList.add("busy");
    follow(event, (dx, dy) => (command === "move" ? move(id, from, dx, dy) : resize(id, from, x, y, dx, dy)),
      () => document.body.classList.remove("busy"));
  }, []);

  const sites = useMemo(() => Object.fromEntries(LIVE.map(id => [id, {
    action: (...args) => act(id, ...args), focus: () => open(id), open, notify: setNotice, theme: setTheme
  }])), []);

  const side = {
    obtenir: <Side title="Étapes" items={STEPS} value={step} choose={setStep} />,
    actualites: <Side items={NEWS.map(item => [item.version, item.version, item.date])} value={version} choose={setVersion} />,
    documentation: <Side title="Guides" items={DOCS.map(([title]) => [title, title])} value={group} choose={setGroup} />
  };
  const body = {
    accueil: <About open={open} />,
    apparence: <Appearance theme={theme} setTheme={setTheme} />,
    obtenir: <Install step={step} choose={setStep} />,
    actualites: <News version={version} />,
    documentation: <Docs group={group} />,
    communaute: <Community />
  };
  // Keep the DOM order stable: moving a frame in the page would reload it.
  const stable = [...list].sort((a, b) => (a.id < b.id ? -1 : 1));

  return (
    <>
      <div className="wallpaper" style={{ backgroundImage: `url("${THEMES[theme].wallpaper}")` }} />
      <MenuBar links={LINKS} front={front} open={open} />
      <main>
        {stable.map(item => {
          const live = LIVE.includes(item.id);
          return (
            <Window key={item.id} item={item} title={TITLES[item.id]} front={item.id === front} z={list.indexOf(item) + 1}
              side={side[item.id]} bar={item.id !== "accueil"} live={live} focus={() => open(item.id)}
              action={(...args) => act(item.id, ...args)}>
              {live ? <LiveApp id={item.id} title={TITLES[item.id]} theme={theme} site={sites[item.id]} /> : body[item.id]}
            </Window>
          );
        })}
      </main>
      <Dock apps={DOCK} running={list.map(item => item.id)} open={open} />
      <div className="notice" role="status">{notice && <p>{notice}</p>}</div>
    </>
  );
}
