import { useState } from "react";
import { AnimatePresence, motion, MotionConfig, useMotionValueEvent, useScroll } from "motion/react";
import { NEWS, REPO } from "../data/content.js";
import { THEMES } from "../data/themes.js";
import map from "../assets/carte.webp";
import { Logo } from "../desktop/icons.jsx";
import Firewall from "./Firewall.jsx";
import Keyboard from "./Keyboard.jsx";
import { EASE, Parallax, Reveal, Segments } from "./motion.jsx";
import Packets from "./Packets.jsx";
import Preview from "./Preview.jsx";
import Recovery from "./Recovery.jsx";
import Tools from "./Tools.jsx";
import "./landing.css";

const SECTIONS = [["outils-inclus", "Outils"], ["protection", "Protection"], ["themes", "Thèmes"], ["installation", "Installation"]];
const guide = path => `${REPO}/blob/main/${path}`;

function Header() {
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
      <nav aria-label="Navigation principale">
        <a className="name" href="#presentation" onClick={go("presentation")}><Logo />Myasec OS</a>
        <ul>{SECTIONS.map(([id, label]) => <li key={id}><a href={`#${id}`} onClick={go(id)}>{label}</a></li>)}</ul>
        <a className="cta small" href="#outils">Tester le Toolbox</a>
      </nav>
    </header>
  );
}

export default function Landing({ theme, setTheme }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="land">
        <Header />
        <main>
          <section className="hero" id="presentation">
            <Reveal as="h1">Myasec OS. <span>Le bureau Linux pour la sécurité, le{"\u00a0"}DevOps et le cloud.</span></Reveal>
            <Reveal className="offer" delay={0.08}>
              <p>Arch Linux et KDE Plasma, avec 71 paquets déjà installés. Version 0.6 alpha, pour machine virtuelle.</p>
              <p className="actions"><a className="cta" href="#outils">Tester le Toolbox</a><a href="#obtenir">Installer en VM</a></p>
            </Reveal>
            <Reveal className="stage" delay={0.16}>
              <Parallax by={46} className="wall" style={{ backgroundImage: `url("${THEMES.Azur.wallpaper}")` }} />
              <Preview id="outils" title="Toolbox, avec ses outils de cybersécurité" theme="Azur" />
              <a className="cover" href="#outils"><span>Ouvrir le Toolbox</span></a>
            </Reveal>
          </section>

          <section id="outils-inclus">
            <Reveal as="h2">Vos outils sont là. <span>Dès le premier démarrage, même hors ligne.</span></Reveal>
            <Reveal className="card line"><Tools /></Reveal>
          </section>

          <section id="protection">
            <Reveal as="h2">Essayez, cassez, revenez. <span>Le système garde un point avant chaque mise à jour.</span></Reveal>
            <div className="bento">
              <Reveal className="card fog wide">
                <h3>Remontez le temps. <span>Sans toucher à vos fichiers.</span></h3>
                <Recovery />
              </Reveal>
              <Reveal className="card ink" delay={0.08}>
                <h3>Portes fermées. <span>Le pare-feu refuse les connexions entrantes.</span></h3>
                <Firewall />
                <p className="fine">Les ports publiés par Docker ne passent pas par ces règles.</p>
              </Reveal>
              <Reveal className="card line">
                <h3>Votre clavier. <span>Le bon, jusqu’à l’écran de connexion.</span></h3>
                <Keyboard />
              </Reveal>
              <Reveal className="card fog wide" delay={0.08}>
                <h3>Lisez le réseau. <span>Trois trames d’exemple s’ouvrent dans Wireshark.</span></h3>
                <Packets />
              </Reveal>
            </div>
          </section>

          <section id="themes">
            <div className="split">
              <Reveal as="h2">Trois thèmes. <span>Le bureau entier change avec eux.</span></Reveal>
              <Segments id="theme" label="Thème du bureau" items={Object.entries(THEMES).map(([key, item]) => [key, item.name])} value={theme} choose={setTheme} />
            </div>
            <Reveal className="stage low">
              <AnimatePresence initial={false}>
                <motion.div key={theme} className="layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0.99 }} transition={{ duration: 0.7, ease: EASE }}>
                  <Parallax by={46} className="wall" style={{ backgroundImage: `url("${THEMES[theme].wallpaper}")` }} />
                </motion.div>
              </AnimatePresence>
              <Preview id="recovery" title="Recovery, avec sa liste de points de restauration" theme={theme} />
            </Reveal>
          </section>

          <section id="installation">
            <Reveal as="h2">Une machine virtuelle suffit. <span>L’installeur vous guide jusqu’au bureau.</span></Reveal>
            <div className="bento">
              <Reveal className="card map wide">
                <Parallax by={16} className="world"><img src={map} width="780" height="340" loading="lazy" alt="Carte du monde de l’installeur, avec Paris sélectionné" /></Parallax>
                <h3>Placez-vous sur la carte. <span>Puis choisissez votre langue et votre clavier.</span></h3>
              </Reveal>
              <Reveal className="card line" delay={0.08}>
                <h3>À prévoir</h3>
                <dl>
                  {[["Processeur", "2 cœurs"], ["Mémoire", "4 Gio"], ["Disque virtuel", "48 Gio"], ["Démarrage", "UEFI"], ["Secure Boot", "Désactivé"]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                </dl>
                <p className="fine">Pas encore d’ISO à télécharger{"\u00a0"}: elle se construit depuis le dépôt.</p>
                <p><a href={guide("iso/README.md")}>Construire l’ISO</a></p>
              </Reveal>
            </div>
          </section>

          <section className="versions">
            <Reveal as="h2">Ce qui a changé.</Reveal>
            <Reveal as="ul">
              {NEWS.slice(0, 3).map(item => (
                <li key={item.version}><span>{item.version}</span><a href={item.link}>{item.title}</a><time>{item.date}</time></li>
              ))}
            </Reveal>
          </section>

          <section className="last">
            <Reveal as="h2">Le mieux, c’est d’essayer. <span>Le bureau s’ouvre dans cette page, rien ne s’installe.</span></Reveal>
            <Reveal className="actions"><a className="cta" href="#outils">Tester le Toolbox</a><a href="#bureau">Ouvrir tout le bureau</a></Reveal>
          </section>
        </main>
        <footer>
          <p><a href={REPO}>Code source</a><a href={guide("docs/installation-vm.md")}>Guide d’installation</a><a href={`${REPO}/issues`}>Signaler un problème</a></p>
          <p>
            Code sous licence GPL-3.0-only. Les logiciels et visuels tiers gardent leurs licences. Projet indépendant, sans lien
            avec Apple ni avec Kali Linux. Recovery est montré avec des données d’exemple.
          </p>
        </footer>
      </div>
    </MotionConfig>
  );
}
