import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import catalog from "../../../packages/toolbox.json";
import { EASE } from "./motion.jsx";

const NAMES = { cyber: "Cybersécurité", devops: "DevOps", cloud: "Cloud", blue: "Blue Team", devsecops: "DevSecOps", developer: "Développement" };

export default function Tools() {
  const [field, setField] = useState("devops");
  return (
    <div className="tools">
      <div className="domains" role="group" aria-label="Domaine">
        {Object.entries(NAMES).map(([key, name]) => (
          <button key={key} aria-pressed={key === field} onClick={() => setField(key)}
            onPointerEnter={e => e.pointerType === "mouse" && setField(key)}>{name}</button>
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
