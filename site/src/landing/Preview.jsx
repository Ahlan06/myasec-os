import { useRef } from "react";
import { motion, useInView } from "motion/react";
import LiveApp from "../desktop/LiveApp.jsx";
import { THEMES } from "../data/themes.js";
import "../desktop/desktop.css";
import { EASE } from "./motion.jsx";

const site = { still: true, action() {}, open() {}, notify() {}, theme() {} };

// The real application, shown but not usable: the page keeps its scroll and keyboard.
export default function Preview({ id, title, theme }) {
  const ref = useRef(null);
  const near = useInView(ref, { once: true, margin: "500px" });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, scale: 0.92, y: 36 }} whileInView={{ opacity: 1, scale: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.9, delay: 0.45, ease: EASE, opacity: { duration: 0.35, delay: 0.45 } }} className={THEMES[theme].dark ? "preview glass dark" : "preview glass"} inert role="img" aria-label={title}>
      {near && <LiveApp id={id} title={title} theme={theme} site={site} />}
    </motion.div>
  );
}
