import { useState } from "react";
import { motion } from "motion/react";
import { EASE, Segments } from "./motion.jsx";

const LAYOUTS = {
  fr: ["AZERTYUIOP", "QSDFGHJKLM", "WXCVBN,"],
  us: ["QWERTYUIOP", "ASDFGHJKL;", "ZXCVBNM"]
};
const MOVED = "AQZWM";

export default function Keyboard() {
  const [layout, setLayout] = useState("fr");
  return (
    <div className="keyboard">
      <div className="keys" aria-hidden="true">
        {LAYOUTS[layout].map((row, index) => (
          <div key={index}>
            {[...row].map(key => {
              const id = /[A-Z]/.test(key) ? key : "sign";
              return (
                <motion.kbd key={id} layoutId={`key-${id}`} className={MOVED.includes(key) ? "moved" : undefined}
                  transition={{ duration: 0.6, ease: EASE }}>{key}</motion.kbd>
              );
            })}
          </div>
        ))}
      </div>
      <Segments id="layout" label="Disposition du clavier" items={[["fr", "Français"], ["us", "Américain"]]} value={layout} choose={setLayout} />
    </div>
  );
}
