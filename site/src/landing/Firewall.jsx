import { useRef } from "react";
import { useT } from "../i18n.jsx";
import { motion, useInView, useReducedMotion } from "motion/react";

const TRIES = [["SSH", 22], ["HTTP", 80], ["SMB", 445], ["VNC", 5900]];

export default function Firewall() {
  const ref = useRef(null);
  const t = useT();
  const visible = useInView(ref);
  const still = useReducedMotion();
  return (
    <div className="firewall" ref={ref} role="img" aria-label={t("Four incoming connections stopped by the firewall", "Quatre connexions entrantes arrêtées par le pare-feu")}>
      {TRIES.map(([name, port], index) => (
        <div key={port}>
          <span>{name}<small>{port}</small></span>
          <div className="lane">
            <motion.i initial={{ left: "0%", opacity: 0 }}
              animate={still ? { left: "100%", opacity: 1 } : visible ? { left: ["0%", "100%", "100%"], opacity: [0, 1, 0] } : {}}
              transition={still ? { duration: 0 } : { duration: 2.6, times: [0, 0.55, 1], delay: index * 0.55, repeat: Infinity, repeatDelay: 0.8, ease: ["easeIn", "easeOut"] }} />
          </div>
        </div>
      ))}
    </div>
  );
}
