import { useRef, useState } from "react";
import { motion } from "motion/react";
import { useLanguage } from "../i18n.jsx";
import { EASE, Segments, useDemo } from "./motion.jsx";

const LAYOUTS = {
  fr: ["AZERTYUIOP", "QSDFGHJKLM", "WXCVBN,"],
  us: ["QWERTYUIOP", "ASDFGHJKL;", "ZXCVBNM"]
};
const MOVED = "AQZWM";

export default function Keyboard() {
  const { t, lang } = useLanguage();
  const [chosen, setLayout] = useState(null);
  // Starts on the other layout, so that the keys are seen changing places.
  const ref = useRef(null);
  const [settled, settle] = useState(false);
  useDemo(ref, () => settle(true));
  const own = lang === "fr" ? "fr" : "us";
  const layout = chosen ?? (settled ? own : own === "fr" ? "us" : "fr");
  return (
    <div className="keyboard" ref={ref}>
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
