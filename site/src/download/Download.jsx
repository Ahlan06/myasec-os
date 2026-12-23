import { useEffect, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { COMMON, COMPUTERS, GUIDE, mine } from "../data/computers.js";
import { inEnglish } from "../data/content.js";
import { RELEASE } from "../data/release.js";
import { THEMES } from "../data/themes.js";
import { useLanguage } from "../i18n.jsx";
import Footer from "../landing/Footer.jsx";
import Header from "../landing/Header.jsx";
import { EASE, Late, Parallax, Rise, Segments, Title, useArrival } from "../landing/motion.jsx";
import Preview from "../landing/Preview.jsx";
import "../landing/landing.css";
import Check from "./Check.jsx";
import "./download.css";

const COMMANDS = {
  windows: file => `Get-FileHash ${file}`, apple: file => `shasum -a 256 ${file}`, intel: file => `shasum -a 256 ${file}`, linux: file => `sha256sum ${file}`
};

function Copy({ text, children }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return <button className="copy" onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}>{copied ? t("Copied", "Copié") : children}</button>;
}

export default function Download({ theme }) {
  const { t, lang } = useLanguage();
  const go = useArrival(THEMES[theme].wallpaper);
  const [own] = useState(mine);
  const [computer, setComputer] = useState(own ?? "windows");
  const { app, link, steps, settings, note } = COMPUTERS[computer];
  const size = (RELEASE.bytes / 1e9).toLocaleString(lang, { maximumFractionDigits: 1 });
  const command = COMMANDS[computer](RELEASE.file);
  return (
    <MotionConfig reducedMotion="user">
      <div className="land download">
        <Header download />
        <main>
          <section className="hero">
            <Title as="h1" go={go} lead={t("Download Myasec OS.", "Téléchargez Myasec OS.")} rest={t("One file, and a virtual machine to open it.", "Un fichier, et une machine virtuelle pour l’ouvrir.")} />
            <Late className="get" go={go} wait={0.5}>
              <div>
                <a className="cta big" href={RELEASE.url}>{t("Download the ISO", "Télécharger l’ISO")}<small>{size} {t("GB", "Go")}</small></a>
                {RELEASE.account && <p>{t("Hosted on GitHub: ", "Hébergé sur GitHub\u00a0: ")}<a href="https://github.com/login">{t("sign in", "connectez-vous")}</a>{t(" first, with a free account.", " d’abord, avec un compte gratuit.")}</p>}
                <p>{t("You get a ZIP: extract it to find the ISO.", "Vous recevez un ZIP\u00a0: décompressez-le pour trouver l’ISO.")}</p>
                {!own && <p>{t("You need a computer for this.", "Il faut un ordinateur pour la suite.")} <Copy text={`${location.origin}${location.pathname}#telecharger`}>{t("Copy the link to this page", "Copier le lien de cette page")}</Copy></p>}
              </div>
              <dl>
                {[[t("Version", "Version"), RELEASE.version], [t("Date", "Date"), t(...RELEASE.date)], [t("Processor", "Processeur"), t("Intel or AMD, 64-bit", "Intel ou AMD, 64 bits")], [t("Price", "Prix"), t("Free, GPL-3.0", "Gratuit, GPL-3.0")]]
                  .map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
              </dl>
            </Late>
            <Rise go={go} wait={0.65}><div className="stage low">
              <Parallax by={36} className="wall" style={{ backgroundImage: `url("${THEMES[theme].wallpaper}")` }} />
              <Preview id="welcome" title={t("Welcome, the first screen of the installed system", "Welcome, le premier écran du système installé")} theme={theme} go={go} wait={1.05} />
            </div></Rise>
            <p className="fine under">{t("Welcome, the application that opens when you first sign in.", "Welcome, l’application qui s’ouvre à la première connexion.")}</p>
          </section>

          <section id="ordinateur">
            <div className="split">
              <Title lead={t("Your computer.", "Votre ordinateur.")} rest={t("It stays as it is.", "Il reste comme il est.")} />
              <Segments id="computer" label={t("Your computer", "Votre ordinateur")} items={Object.entries(COMPUTERS).map(([key, item]) => [key, t(...item.name)])} value={computer} choose={setComputer} />
            </div>
            <div className="bento">
              <div className="card fog wide">
                <h3>{t("Create the machine", "Créez la machine")} <span>{t("with", "avec")} {app}</span></h3>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={app + lang} className="how" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE }}>
                    <ol>{steps.map((step, index) => <li key={index}>{t(...step)}</li>)}</ol>
                    <p><a href={link}>{t(`Get ${app}`, `Obtenir ${app}`)}</a></p>
                  </motion.div>
                </AnimatePresence>
                <p className="fine">{t(...note)}</p>
              </div>
              <div className="card line">
                <h3>{t("Settings", "Réglages")}</h3>
                <dl>{[...COMMON, ...settings].map(([name, value]) => <div key={name[0]}><dt>{t(...name)}</dt><dd>{t(...value)}</dd></div>)}</dl>
              </div>
            </div>
          </section>

          <section id="verifier">
            <Title lead={t("Is your file complete?", "Votre fichier est-il complet\u00a0?")} rest={t("The page checks it. Nothing is sent.", "La page le vérifie. Rien n’est envoyé.")} />
            <Check />
            <details className="hand">
              <summary>{t("Check with a command instead", "Vérifier plutôt avec une commande")}</summary>
              <p>{t("Run this in the folder of the ZIP:", "Lancez ceci dans le dossier du ZIP\u00a0:")} <Copy text={command}>{t("Copy", "Copier")}</Copy></p>
              <code>{command}</code>
              <p>{t("The result must be:", "Le résultat doit être\u00a0:")}</p>
              <code>{RELEASE.digest}</code>
              <p className="fine">{t("This check finds a damaged download. The alpha does not carry a publisher signature yet.", "Ce contrôle repère un téléchargement abîmé. L’alpha ne porte pas encore de signature de l’éditeur.")}</p>
            </details>
          </section>

          <section id="premier-demarrage">
            <Title lead={t("First start.", "Premier démarrage.")} rest={t("You can try before installing.", "Vous pouvez essayer avant d’installer.")} />
            <ol className="path">
              {[
                [t("The desktop opens", "Le bureau s’ouvre"), t("The ISO starts without installing anything. What you do there disappears when you shut down.", "L’ISO démarre sans rien installer. Ce que vous y faites disparaît à l’extinction.")],
                [t("Install it", "Installez-le"), t("Open Install Myasec OS from the application menu. The installer erases the whole disk you choose: only give it the new virtual disk.", "Ouvrez Installer Myasec OS depuis le menu des applications. L’installeur efface tout le disque choisi\u00a0: ne lui donnez que le disque virtuel neuf.")],
                [t("Make it yours", "Réglez-le"), t("Shut down, remove the ISO and start again. Welcome asks for your language, keyboard, theme and tools.", "Éteignez, retirez l’ISO et redémarrez. Welcome demande votre langue, votre clavier, votre thème et vos outils.")]
              ].map(([name, text]) => <li key={name}><h3>{name}</h3><p>{text}</p></li>)}
            </ol>
            <p className="more"><a href={t(inEnglish(GUIDE), GUIDE)}>{t("Read the full guide", "Lire le guide complet")}</a></p>
          </section>

          <section id="limites">
            <div className="card ink limits">
              <h3>{t("This is an alpha.", "C’est une alpha.")} <span>{t("Keep it in a virtual machine.", "Gardez-la dans une machine virtuelle.")}</span></h3>
              <ul>
                <li>{t("Do not install it on a real PC or from a USB stick: that is not tested.", "Ne l’installez pas sur un vrai PC ni depuis une clé USB\u00a0: ce n’est pas testé.")}</li>
                <li>{t("No dual boot and no disk encryption yet.", "Pas encore de double démarrage ni de chiffrement du disque.")}</li>
                <li>{t("Do not keep your only copy of a file in it.", "N’y gardez pas la seule copie d’un fichier.")}</li>
              </ul>
            </div>
          </section>

          <section className="last">
            <Title lead={t("Not ready to install?", "Pas prêt à installer\u00a0?")} rest={t("Open the tools in your browser.", "Ouvrez les outils dans votre navigateur.")} />
            <p className="actions"><a className="cta" href="#outils">{t("Try Toolbox", "Tester le Toolbox")}</a></p>
          </section>
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
