import { useRef } from "react";
import { useInView } from "motion/react";
import LiveApp from "../desktop/LiveApp.jsx";
import { THEMES } from "../data/themes.js";
import "../desktop/desktop.css";

const site = { still: true, action() {}, open() {}, notify() {}, theme() {} };

// The real application, shown but not usable: the page keeps its scroll and keyboard.
export default function Preview({ id, title, theme }) {
  const ref = useRef(null);
  const near = useInView(ref, { once: true, margin: "500px" });
  return (
    <div ref={ref} className={THEMES[theme].dark ? "preview glass dark" : "preview glass"} inert role="img" aria-label={title}>
      {near && <LiveApp id={id} title={title} theme={theme} site={site} />}
    </div>
  );
}
