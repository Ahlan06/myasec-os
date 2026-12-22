import { useRef, useState } from "react";
import { motion } from "motion/react";
import { useT } from "../i18n.jsx";
import { EASE, useDemo } from "./motion.jsx";

const DATES = [["Dec 14", "14 déc."], ["Dec 18", "18 déc."], ["Dec 21", "21 déc."], ["Today", "Aujourd’hui"]];
const SYSTEM = [["Apps", "Applications"], ["Settings", "Réglages"], ["Kernel", "Noyau"]];

export default function Recovery() {
  const t = useT();
  // Starts today, then goes back once on its own to show what a restore does.
  const ref = useRef(null);
  const [chosen, setAt] = useState(null);
  const at = chosen ?? 3;
  useDemo(ref, () => setAt(now => now ?? 1));
  const place = index => `${index * 100}%`;
  return (
    <div className="timeline" ref={ref}>
      <div className="dates" role="group" aria-label={t("Choose a restore point", "Choisir un point de restauration")}>
        {DATES.map((date, index) => (
          <button key={index} aria-pressed={index === at} onClick={() => setAt(index)}>{t(...date)}</button>
        ))}
      </div>
      <div className="tracks">
        {SYSTEM.map((name, index) => (
          <div className="track" key={index}>
            <motion.span initial={false} animate={{ x: place(at) }} transition={{ duration: 0.95, delay: index * 0.09, ease: EASE }}>{t(...name)}</motion.span>
          </div>
        ))}
        <div className="track mine"><span style={{ transform: `translateX(${place(3)})` }}>{t("Your files", "Vos fichiers")}</span></div>
      </div>
      <p role="status">
        {at === 3 ? t("Pick a date to see what changes.", "Choisissez une date pour voir ce qui change.") : t(`The system goes back to ${DATES[at][0].replace("Dec", "December")}. Your files stay as they are today.`,
            `Le système revient au ${DATES[at][1].replace("déc.", "décembre")}. Vos fichiers restent à aujourd’hui.`)}
      </p>
    </div>
  );
}
