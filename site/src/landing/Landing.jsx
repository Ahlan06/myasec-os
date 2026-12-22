import { useState } from "react";
import { AnimatePresence, motion, MotionConfig, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { NEWS, REPO, inEnglish } from "../data/content.js";
import { THEMES } from "../data/themes.js";
import map from "../assets/carte.webp";
import { Logo } from "../desktop/icons.jsx";
import { LanguageSwitch, useT } from "../i18n.jsx";
import { ThemeToggle } from "../theme.jsx";
import Firewall from "./Firewall.jsx";
import Keyboard from "./Keyboard.jsx";
import { EASE, Late, Parallax, Segments, Title } from "./motion.jsx";
import Packets from "./Packets.jsx";
import Preview from "./Preview.jsx";
import Recovery from "./Recovery.jsx";
import Tools from "./Tools.jsx";
import "./landing.css";

const SECTIONS = [["outils-inclus", ["Tools", "Outils"]], ["protection", ["Protection", "Protection"]], ["themes", ["Themes", "Thèmes"]], ["installation", ["Install", "Installation"]]];
const guide = path => `${REPO}/blob/main/${path}`;

function Header() {
  const t = useT();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", y => setScrolled(y > 50));
  // Plain anchors would change the address, which also opens the desktop.
  const go = id => event => {
    event.preventDefault();
    document.getElementById(id).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <header className={scrolled ? "top scrolled" : "top"}>
      <nav aria-label={t("Main navigation", "Navigation principale")}>
        <a className="name" href="#presentation" onClick={go("presentation")}><Logo />Myasec OS</a>
        <ul>{SECTIONS.map(([id, label]) => <li key={id}><a href={`#${id}`} onClick={go(id)}>{t(...label)}</a></li>)}</ul>
        <div className="prefs"><LanguageSwitch /><ThemeToggle /></div>
        <a className="cta small" href="#outils"><span>{t("Try ", "Tester le ")}</span>Toolbox</a>
      </nav>
    </header>
  );
}

// The next wallpaper spreads from the theme switch, at the top right.
function Wall({ theme }) {
  const still = useReducedMotion();
  const from = still ? { opacity: 0 } : { clipPath: "circle(0% at 88% 0%)" };
  const to = still ? { opacity: 1 } : { clipPath: "circle(150% at 88% 0%)" };
  return (
    <div className="walls"><AnimatePresence initial={false}>
      <motion.div key={theme} className="layer" initial={{ zIndex: 1, ...from }} animate={{ zIndex: 1, ...to }} exit={{ zIndex: 0 }} transition={{ duration: 1.1, ease: EASE, zIndex: { duration: 0 } }}>
        <Parallax by={46} className="wall" style={{ backgroundImage: `url("${THEMES[theme].wallpaper}")` }} />
      </motion.div>
    </AnimatePresence></div>
  );
}

// The card opens to the edges of the screen as the page scrolls. Only its outline is animated.
function Stage({ children }) {
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const open = useTransform(scrollY, [0, 420], still ? [0, 0] : [0, 1]);
  return <motion.div className="stage open" style={{ "--open": open }}>{children}</motion.div>;
}

export default function Landing({ theme, setTheme }) {
  const t = useT();
  return (
    <MotionConfig reducedMotion="user">
      <div className="land">
        <Header />
        <main>
          <section className="hero" id="presentation">
            <Title as="h1" lead="Myasec OS." rest={t("The Linux desktop for security, DevOps and cloud.", "Le bureau Linux pour la sécurité, le\u00a0DevOps et le cloud.")} />
            <Late className="offer" wait={0.55}>
              <p>{t("Arch Linux and KDE Plasma, with 71 packages already installed. Version 0.6.1 alpha, for virtual machines.", "Arch Linux et KDE Plasma, avec 71 paquets déjà installés. Version 0.6.1 alpha, pour machine virtuelle.")}</p>
              <p className="actions"><a className="cta" href="#outils">{t("Try Toolbox", "Tester le Toolbox")}</a><a href="#obtenir">{t("Install in a VM", "Installer en VM")}</a></p>
            </Late>
            <Stage>
              <Wall theme={theme} />
              <Preview id="outils" title={t("Toolbox and its cybersecurity tools", "Toolbox, avec ses outils de cybersécurité")} theme={theme} />
              <a className="cover" href="#outils"><span>{t("Open Toolbox", "Ouvrir le Toolbox")}</span></a>
            </Stage>
          </section>

          <section id="outils-inclus">
            <Title lead={t("Your tools are here.", "Vos outils sont là.")} rest={t("From the first boot, even offline.", "Dès le premier démarrage, même hors ligne.")} />
            <div className="card line"><Tools /></div>
          </section>

          <section id="protection">
            <Title lead={t("Try it, break it, go back.", "Essayez, cassez, revenez.")} rest={t("The system keeps a point before every update.", "Le système garde un point avant chaque mise à jour.")} />
            <div className="bento">
              <div className="card fog wide">
                <h3>{t("Turn back time.", "Remontez le temps.")} <span>{t("Without touching your files.", "Sans toucher à vos fichiers.")}</span></h3>
                <Recovery />
              </div>
              <div className="card ink">
                <h3>{t("Doors closed.", "Portes fermées.")} <span>{t("The firewall denies incoming connections.", "Le pare-feu refuse les connexions entrantes.")}</span></h3>
                <Firewall />
                <p className="fine">{t("Ports published by Docker bypass these rules.", "Les ports publiés par Docker ne passent pas par ces règles.")}</p>
              </div>
              <div className="card line">
                <h3>{t("Your keyboard.", "Votre clavier.")} <span>{t("The right one, right up to the login screen.", "Le bon, jusqu’à l’écran de connexion.")}</span></h3>
                <Keyboard />
              </div>
              <div className="card fog wide">
                <h3>{t("Read the network.", "Lisez le réseau.")} <span>{t("Three sample frames open in Wireshark.", "Trois trames d’exemple s’ouvrent dans Wireshark.")}</span></h3>
                <Packets />
              </div>
            </div>
          </section>

          <section id="themes">
            <div className="split">
              <Title lead={t("Three themes.", "Trois thèmes.")} rest={t("The whole desktop changes with them.", "Le bureau entier change avec eux.")} />
              <Segments id="theme" label={t("Desktop theme", "Thème du bureau")} items={Object.entries(THEMES).map(([key, item]) => [key, item.name])} value={theme} choose={setTheme} />
            </div>
            <div className="stage low">
              <Wall theme={theme} />
              <Preview id="recovery" title={t("Recovery and its list of restore points", "Recovery, avec sa liste de points de restauration")} theme={theme} />
            </div>
          </section>

          <section id="installation">
            <Title lead={t("A virtual machine is enough.", "Une machine virtuelle suffit.")} rest={t("The installer takes you to the desktop.", "L’installeur vous guide jusqu’au bureau.")} />
            <div className="bento">
              <div className="card map wide">
                <Parallax by={16} className="world"><img src={map} width="780" height="340" loading="lazy" alt={t("World map of the installer, with Paris selected", "Carte du monde de l’installeur, avec Paris sélectionné")} /></Parallax>
                <h3>{t("Find yourself on the map.", "Placez-vous sur la carte.")} <span>{t("Then choose your language and keyboard.", "Puis choisissez votre langue et votre clavier.")}</span></h3>
              </div>
              <div className="card line">
                <h3>{t("What you need", "À prévoir")}</h3>
                <dl>
                  {[
                    [t("Processor", "Processeur"), t("2 cores", "2 cœurs")], [t("Memory", "Mémoire"), t("4 GiB", "4 Gio")],
                    [t("Virtual disk", "Disque virtuel"), t("48 GiB", "48 Gio")], [t("Firmware", "Démarrage"), "UEFI"], ["Secure Boot", t("Off", "Désactivé")]
                  ].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                </dl>
                <p className="fine">{t("No ISO to download yet: you build it from the repository.", "Pas encore d’ISO à télécharger\u00a0: elle se construit depuis le dépôt.")}</p>
                <p><a href={guide("iso/README.md")}>{t("Build the ISO", "Construire l’ISO")}</a></p>
              </div>
            </div>
          </section>

          <section className="versions">
            <Title lead={t("What changed.", "Ce qui a changé.")} />
            <ul>
              {NEWS.slice(0, 3).map(item => (
                <li key={item.version}><span>{item.version}</span><a href={t(inEnglish(item.link), item.link)}>{t(...item.title)}</a><time>{t(...item.date)}</time></li>
              ))}
            </ul>
          </section>

          <section className="last">
            <Title lead={t("Best to try it.", "Le mieux, c’est d’essayer.")} rest={t("The desktop opens in this page. Nothing gets installed.", "Le bureau s’ouvre dans cette page, rien ne s’installe.")} />
            <p className="actions"><a className="cta" href="#outils">{t("Try Toolbox", "Tester le Toolbox")}</a><a href="#bureau">{t("Open the whole desktop", "Ouvrir tout le bureau")}</a></p>
          </section>
        </main>
        <footer>
          <p><a href={REPO}>{t("Source code", "Code source")}</a><a href={guide(t(inEnglish("docs/installation-vm.md"), "docs/installation-vm.md"))}>{t("Install guide", "Guide d’installation")}</a><a href={`${REPO}/issues`}>{t("Report a problem", "Signaler un problème")}</a></p>
          <p>
            {t("Code licensed under GPL-3.0-only. Third-party software and artwork keep their own licenses. Independent project, not affiliated with Apple or Kali Linux. Recovery is shown with sample data.",
              "Code sous licence GPL-3.0-only. Les logiciels et visuels tiers gardent leurs licences. Projet indépendant, sans lien avec Apple ni avec Kali Linux. Recovery est montré avec des données d’exemple.")}
          </p>
        </footer>
      </div>
    </MotionConfig>
  );
}
