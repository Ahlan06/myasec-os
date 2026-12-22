import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import catalog from "../../../packages/toolbox.json";
import { useT } from "../i18n.jsx";
import { EASE } from "./motion.jsx";

const NAMES = {
  cyber: ["Cybersecurity", "Cybersécurité"], devops: ["DevOps", "DevOps"], cloud: ["Cloud", "Cloud"],
  blue: ["Blue Team", "Blue Team"], devsecops: ["DevSecOps", "DevSecOps"], developer: ["Development", "Développement"]
};

export default function Tools() {
  const t = useT();
  const [field, setField] = useState("devops");
  return (
    <div className="tools">
      <div className="domains" role="group" aria-label={t("Field", "Domaine")}>
        {Object.entries(NAMES).map(([key, name]) => (
          <button key={key} aria-pressed={key === field} onClick={() => setField(key)}
            onPointerEnter={e => e.pointerType === "mouse" && setField(key)}>{t(...name)}</button>
        ))}
      </div>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.ul key={field} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
          {catalog.base[field].map(name => <li key={name}>{name}</li>)}
        </motion.ul>
      </AnimatePresence>
    </div>
  );
}
