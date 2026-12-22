import { useRef } from "react";
import { useT } from "../i18n.jsx";
import { APP_ICONS } from "./icons.jsx";

const REACH = 130;

export default function Dock({ apps, running, open }) {
  const ref = useRef(null);
  const t = useT();
  // Icons grow with the distance to the pointer.
  const magnify = event => {
    if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    for (const node of ref.current.querySelectorAll("a")) {
      const box = node.getBoundingClientRect();
      const near = Math.max(0, 1 - Math.abs(event.clientX - box.left - box.width / 2) / REACH);
      node.style.setProperty("--grow", (Math.sin(near * Math.PI / 2) ** 2).toFixed(3));
    }
  };
  const rest = () => ref.current.querySelectorAll("a").forEach(node => node.style.removeProperty("--grow"));

  return (
    <nav className="dock" aria-label="Applications" ref={ref} onPointerMove={magnify} onPointerLeave={rest}>
      {apps.map(([id, label]) => (
        <a key={id} href={`#${id}`} data-dock={id} className={running.includes(id) ? "running" : undefined}
          onClick={event => { event.preventDefault(); open(id); }}>
          {APP_ICONS[id]}<span className="label">{t(...label)}</span>
        </a>
      ))}
    </nav>
  );
}
