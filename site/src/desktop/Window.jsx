import { useEffect, useRef } from "react";
import { useT } from "../i18n.jsx";
import { Icon } from "./icons.jsx";

const LIGHTS = [["close", "Close", "Fermer"], ["minimize", "Minimize", "Réduire"], ["maximize", "Zoom", "Agrandir"]];
const EDGES = [[0, -1, "n"], [1, 0, "e"], [0, 1, "s"], [-1, 0, "w"], [1, -1, "ne"], [1, 1, "se"], [-1, 1, "sw"], [-1, -1, "nw"]];

export default function Window({ item, title, front, z, action, focus, side, bar = true, live, children }) {
  const ref = useRef(null);
  const t = useT();
  useEffect(() => { if (front && !live) ref.current.focus({ preventScroll: true }); }, [front]);

  const free = event => event.button === 0 && !event.target.closest("button, a, input");
  const drag = {
    onPointerDown: event => free(event) && action("move", event),
    onDoubleClick: event => free(event) && action("maximize")
  };
  const lights = (
    <div className="lights">
      {LIGHTS.map(([command, ...label]) => (
        <button key={command} className={command} title={t(...label)} aria-label={t(...label)} onClick={() => action(command)}><Icon name={command} /></button>
      ))}
    </div>
  );
  const state = [front && "front", item.min && "min", item.closing && "closing", item.full && "full", live && "live", side && "split"];
  return (
    <section ref={ref} className={["window", ...state].filter(Boolean).join(" ")} role="dialog" aria-label={title}
      tabIndex={-1} inert={item.min || item.closing} data-window={item.id} onPointerDownCapture={focus}
      onKeyDown={event => event.key === "Escape" && action("close")}
      style={{ "--x": `${item.x}px`, "--y": `${item.y}px`, "--w": `${item.w}px`, "--h": `${item.h}px`, "--to": item.to, zIndex: z }}>
      {live ? children : (
        <>
          {side && <div className="side"><div className="head" {...drag}>{lights}</div>{side}</div>}
          <div className="main">
            <div className={bar ? "head bar" : "head"} {...drag}>{!side && lights}<h1>{bar && title}</h1></div>
            {children}
          </div>
          {!item.full && EDGES.map(([x, y, name]) => (
            <i key={name} className={`edge ${name}`} onPointerDown={event => event.button === 0 && action("resize", event, x, y)} />
          ))}
        </>
      )}
    </section>
  );
}

