import { useState } from "react";
import { motion } from "motion/react";
import { useLanguage } from "../i18n.jsx";
import { EASE, Segments } from "./motion.jsx";

const LAYOUTS = {
  fr: ["AZERTYUIOP", "QSDFGHJKLM", "WXCVBN,"],
  us: ["QWERTYUIOP", "ASDFGHJKL;", "ZXCVBNM"]
};
const MOVED = "AQZWM";

export default function Keyboard() {
  const { t, lang } = useLanguage();
  const [chosen, setLayout] = useState(null);
  const layout = chosen ?? (lang === "fr" ? "fr" : "us");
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
      <Segments id="layout" label={t("Keyboard layout", "Disposition du clavier")} items={[["us", t("US", "Américain")], ["fr", t("French", "Français")]]} value={layout} choose={setLayout} />
    </div>
  );
}
