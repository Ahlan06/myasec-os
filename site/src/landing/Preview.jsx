import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import LiveApp from "../desktop/LiveApp.jsx";
import { THEMES } from "../data/themes.js";
import "../desktop/desktop.css";
import { EASE } from "./motion.jsx";

const site = { still: true, action() {}, open() {}, notify() {}, theme() {} };

const HIDDEN = { opacity: 0, scale: 0.92, y: 36 }, SHOWN = { opacity: 1, scale: 1, y: 0 };

// The real application, shown but not usable: the page keeps its scroll and keyboard.
// It appears once it is drawn, never as an empty window. On a first screen, "go" gives the start.
export default function Preview({ id, title, theme, go = true, wait = 0.45 }) {
  const ref = useRef(null);
  const [drawn, setDrawn] = useState(false), since = useRef(0);
  if (go && !since.current) since.current = performance.now();
  const near = useInView(ref, { once: true, margin: "500px" });
  const seen = useInView(ref, { once: true, amount: 0.1 });
  useEffect(() => {
    if (!near) return;
    // An iframe's "load" does not bubble, but it can be caught on the way down.
    const box = ref.current, done = () => setDrawn(true), timer = setTimeout(done, 2500);
    box.addEventListener("load", done, true);
    return () => { clearTimeout(timer); box.removeEventListener("load", done, true); };
  }, [near]);
  // Counted from the common start: a window drawn late does not wait a second time.
  const delay = Math.max(0.05, wait - (performance.now() - since.current) / 1000);
  return (
    <motion.div ref={ref} initial={HIDDEN} animate={seen && drawn && go ? SHOWN : HIDDEN}
      transition={{ duration: 0.9, delay, ease: EASE, opacity: { duration: 0.35, delay } }} className={THEMES[theme].dark ? "preview glass dark" : "preview glass"} inert role="img" aria-label={title}>
      {near && <LiveApp id={id} title={title} theme={theme} site={site} />}
    </motion.div>
  );
}
