import { useState } from "react";
import { motion } from "motion/react";
import { EASE } from "./motion.jsx";

const DATES = ["14 déc.", "18 déc.", "21 déc.", "Aujourd’hui"];
const SYSTEM = ["Applications", "Réglages", "Noyau"];

export default function Recovery() {
  const [at, setAt] = useState(2);
  const place = index => `${index * 100}%`;
  return (
    <div className="timeline">
      <div className="dates" role="group" aria-label="Choisir un point de restauration">
        {DATES.map((date, index) => (
          <button key={date} aria-pressed={index === at} onClick={() => setAt(index)}>{date}</button>
        ))}
      </div>
      <div className="tracks">
        {SYSTEM.map((name, index) => (
          <div className="track" key={name}>
            <motion.span initial={false} animate={{ x: place(at) }} transition={{ duration: 0.75, delay: index * 0.05, ease: EASE }}>{name}</motion.span>
          </div>
        ))}
        <div className="track mine"><span style={{ transform: `translateX(${place(3)})` }}>Vos fichiers</span></div>
      </div>
      <p role="status">
        {at === 3 ? "Choisissez une date pour voir ce qui change." : `Le système revient au ${DATES[at].replace("déc.", "décembre")}. Vos fichiers restent à aujourd’hui.`}
      </p>
    </div>
  );
}
