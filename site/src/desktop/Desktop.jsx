import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Dock from "./Dock.jsx";
import LiveApp from "./LiveApp.jsx";
import MenuBar from "./MenuBar.jsx";
import Window from "./Window.jsx";
import { follow } from "./follow.js";
import { useWindows } from "./useWindows.js";
import "./desktop.css";
import { DOCS, NEWS } from "../data/content.js";
import { THEMES } from "../data/themes.js";
import { useLanguage } from "../i18n.jsx";
import About from "../windows/About.jsx";
import Install, { STEPS } from "../windows/Install.jsx";
import { Appearance, Community, Docs, News } from "../windows/Pages.jsx";
import Side from "../windows/Side.jsx";

const TITLES = {
  accueil: ["About Myasec OS", "À propos de Myasec OS"], outils: ["Toolbox", "Toolbox"], welcome: ["Welcome", "Welcome"],
  recovery: ["Recovery", "Recovery"], apparence: ["Appearance", "Apparence"], obtenir: ["Install Myasec OS", "Installer Myasec OS"],
  actualites: ["Releases", "Versions"], documentation: ["Documentation", "Documentation"], communaute: ["Community", "Communauté"]
};
const SIZES = {
  accueil: [470, 486], outils: [928, 594], welcome: [928, 594], recovery: [928, 594], apparence: [680, 270],
  obtenir: [820, 580], actualites: [800, 440], documentation: [800, 470], communaute: [540, 380]
};
const LIVE = ["outils", "welcome", "recovery"];
const DOCK = ["accueil", "outils", "welcome", "recovery", "apparence", "obtenir", "actualites", "documentation"]
  .map(id => [id, { accueil: ["Myasec OS", "Myasec OS"], obtenir: ["Install", "Installer"] }[id] ?? TITLES[id]]);
const LINKS = [
  ["obtenir", ["Get it", "Obtenir"]], ["outils", ["Tools", "Outils"]], ["actualites", ["Releases", "Versions"]],
  ["documentation", ["Documentation", "Documentation"]], ["communaute", ["Community", "Communauté"]]
];

// "Bureau" is the address of the desktop itself.
const route = () => (location.hash.slice(1) in TITLES ? location.hash.slice(1) : "accueil");

export default function Desktop({ theme, setTheme }) {
  const { t, lang } = useLanguage();
  const [notice, setNotice] = useState(false);
  const [step, setStep] = useState(STEPS[0][0]);
  const [version, setVersion] = useState(NEWS[0].version);
  const [group, setGroup] = useState(DOCS[0].id);
  const { list, front, open, close, change, move, resize } = useWindows(SIZES, route());
  const current = useRef(list);
  current.current = list;

  useEffect(() => {
    document.documentElement.classList.add("desktop");
    return () => document.documentElement.classList.remove("desktop", "dark");
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", THEMES[theme].dark); }, [theme]);

  useEffect(() => {
    const change = () => location.hash.slice(1) in TITLES && open(route());
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, [open]);

  // The address follows the window in front, so a page can be shared.
  useEffect(() => {
    document.title = !front || front === "accueil" ? `${t("Desktop", "Bureau")} · Myasec OS` : `${t(...TITLES[front])} · Myasec OS`;
    const hash = !front || front === "accueil" ? "#bureau" : `#${front}`;
    if (location.hash !== hash) history.replaceState(null, "", hash);
  }, [front, lang]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(false), 4000);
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
    action: (...args) => act(id, ...args), focus: () => open(id), open, notify: () => setNotice(true), theme: setTheme
  }])), []);

  const side = {
    obtenir: <Side title={t("Steps", "Étapes")} items={STEPS.map(([key, name]) => [key, t(...name)])} value={step} choose={setStep} />,
    actualites: <Side items={NEWS.map(item => [item.version, item.version, t(...item.date)])} value={version} choose={setVersion} />,
    documentation: <Side title="Guides" items={DOCS.map(item => [item.id, t(...item.title)])} value={group} choose={setGroup} />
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
            <Window key={item.id} item={item} title={t(...TITLES[item.id])} front={item.id === front} z={list.indexOf(item) + 1}
              side={side[item.id]} bar={item.id !== "accueil"} live={live} focus={() => open(item.id)}
              action={(...args) => act(item.id, ...args)}>
              {live ? <LiveApp id={item.id} title={t(...TITLES[item.id])} theme={theme} site={sites[item.id]} /> : body[item.id]}
            </Window>
          );
        })}
      </main>
      <Dock apps={DOCK} running={list.map(item => item.id)} open={open} />
      <div className="notice" role="status">{notice && <p>{t("This app opens in Myasec OS.", "Cette application s’ouvre dans Myasec OS.")}</p>}</div>
    </>
  );
}
