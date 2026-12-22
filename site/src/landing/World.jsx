import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import world from "../data/world.json";
import { useLanguage } from "../i18n.jsx";

const { width, height, step, columns } = world;
const place = index => {
  const row = Math.floor(index / columns);
  return [step / 2 + (row % 2) * step / 2 + (index % columns) * step, step / 2 + row * step * Math.sqrt(3) / 2];
};

// Minutes from UTC, today. The browser follows the current rules, daylight saving time included.
function offset(zone) {
  try {
    const name = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" }).formatToParts().find(part => part.type === "timeZoneName").value;
    const [, sign, hours, minutes] = /([+-])(\d+):(\d+)/.exec(name) ?? [0, "+", 0, 0];
    return (sign === "-" ? -1 : 1) * (hours * 60 + +minutes);
  } catch { return null; }
}

// One path for all the dots that share the same time.
function read() {
  const zones = {}, dots = [], hours = new Map();
  for (const [name, [x, y, ...jumps]] of Object.entries(world.zones)) {
    const at = offset(name);
    if (at === null) continue;
    zones[name] = { x, y, at };
    if (!hours.has(at)) hours.set(at, { at, path: "", most: 0, zone: name });
    const hour = hours.get(at);
    let index = 0;
    for (const jump of jumps) {
      const [px, py] = place(index += jump);
      dots.push([px, py, name]);
      hour.path += `M${px.toFixed(1)} ${py.toFixed(1)}h0`;
    }
    if (jumps.length > hour.most) Object.assign(hour, { most: jumps.length, zone: name });
  }
  return { zones, dots, hours: [...hours.values()].sort((a, b) => a.at - b.at) };
}

// Read from the browser and kept in the page. Nothing is sent anywhere.
const own = zones => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return zones[zone] ? zone : "Europe/Paris";
};
const city = zone => zone.split("/").pop().replaceAll("_", " ");
const utc = at => `UTC${at < 0 ? "−" : "+"}${Math.floor(Math.abs(at) / 60)}${at % 60 ? ":" + String(Math.abs(at) % 60).padStart(2, "0") : ""}`;

function TimeMap() {
  const { t, lang } = useLanguage();
  const { zones, dots, hours } = useMemo(read, []);
  const still = useReducedMotion();
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const search = useRef(0);
  const [zone, setZone] = useState(null);
  const [sweep, setSweep] = useState(null);
  const [now, setNow] = useState(() => new Date());

  const choose = name => { clearInterval(search.current); setSweep(null); setZone(name); };

  // The light crosses the world from the west and stops on the visitor's time.
  useEffect(() => {
    if (!seen) return;
    const mine = own(zones), last = hours.findIndex(hour => hour.at === zones[mine].at);
    if (still) { choose(mine); return; }
    let index = -1;
    search.current = setInterval(() => (index++ < last ? setSweep(hours[index].at) : choose(mine)), 65);
    return () => clearInterval(search.current);
  }, [seen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(timer);
  }, []);

  const point = event => {
    const box = ref.current.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width * width, y = (event.clientY - box.top) / box.height * height;
    let best = 26 ** 2, name = null;
    for (const [px, py, owner] of dots) {
      const far = (px - x) ** 2 + (py - y) ** 2;
      if (far < best) { best = far; name = owner; }
    }
    if (name && name !== zone) choose(name);
  };
  const at = zone ? zones[zone].at : sweep;
  const slot = hours.findIndex(hour => hour.at === at);
  const press = event => {
    const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    choose(hours[Math.min(hours.length - 1, Math.max(0, slot + move))].zone);
  };
  const time = zone && new Intl.DateTimeFormat(lang, { timeZone: zone, hour: lang === "fr" ? "2-digit" : "numeric", minute: "2-digit" }).format(now);
  const left = zone && zones[zone].x / width * 100;
  return (
    <div ref={ref} className="world" onClick={point} onPointerMove={event => event.pointerType === "mouse" && point(event)}
      tabIndex="0" role="slider" onKeyDown={press} aria-label={t("Time zone", "Fuseau horaire")}
      aria-valuemin={0} aria-valuemax={hours.length - 1} aria-valuenow={Math.max(0, slot)} aria-valuetext={zone ? `${city(zone)}, ${time}, ${utc(at)}` : undefined}>
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        {hours.map(hour => <path key={hour.at} d={hour.path} className={hour.at === at ? "on" : undefined} />)}
      </svg>
      {zone && (
        <motion.div className="pin" initial={{ scale: 0, left: `${left}%`, top: `${zones[zone].y / height * 100}%` }}
          animate={{ scale: 1, left: `${left}%`, top: `${zones[zone].y / height * 100}%` }} transition={still ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26 }}>
          <div className="here" style={{ left: "50%", transform: `translateX(-${left}%)` }}>{city(zone)}<b>{time}</b><span>{utc(at)}</span></div>
        </motion.div>
      )}
    </div>
  );
}

// Reading four hundred time zones takes a moment: wait until the map is close.
export default function World() {
  const ref = useRef(null);
  const near = useInView(ref, { once: true, margin: "400px" });
  return <div ref={ref}>{near ? <TimeMap /> : <div className="world"><svg viewBox={`0 0 ${width} ${height}`} /></div>}</div>;
}
