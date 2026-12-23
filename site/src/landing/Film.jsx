import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dayPicture from "../assets/film-jour.webp";
import day from "../assets/film-jour.mp4";
import daySmall from "../assets/film-jour-petit.mp4";
import nightPicture from "../assets/film-nuit.webp";
import night from "../assets/film-nuit.mp4";
import nightSmall from "../assets/film-nuit-petit.mp4";
import { useT } from "../i18n.jsx";
import { EASE } from "./motion.jsx";

const FILMS = { day: { picture: dayPicture, large: day, small: daySmall }, night: { picture: nightPicture, large: night, small: nightSmall } };
export const firstPicture = dark => FILMS[dark ? "night" : "day"].picture;

// The film of the owner, a laptop that turns slowly, with one version for each theme. It loops without a cut.
// It plays only on screen, and only once the page has arrived. The new version spreads from the theme switch and goes on from the same instant.
export default function Film({ dark, go }) {
  const t = useT();
  const still = useReducedMotion();
  const [paused, setPaused] = useState(null), [seen, setSeen] = useState(true);
  const box = useRef(null), at = useRef(0), [small] = useState(() => matchMedia("(max-width:760px)").matches);
  const play = go && seen && !(paused ?? still), name = dark ? "night" : "day";

  useEffect(() => {
    const watched = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting));
    watched.observe(box.current);
    return () => watched.disconnect();
  }, []);
  // Both versions follow, while one covers the other.
  useEffect(() => {
    for (const video of box.current.querySelectorAll("video")) if (play) video.play().catch(() => {}); else video.pause();
  }, [play, name]);

  const from = still ? { opacity: 0 } : { clipPath: "circle(0% at 88% 0%)" }, to = still ? { opacity: 1 } : { clipPath: "circle(150% at 88% 0%)" };
  return (
    <>
      <div className="walls film" ref={box} role="img" aria-label={t("Myasec OS on a laptop that turns slowly", "Myasec OS sur un ordinateur portable qui tourne lentement")}>
        <AnimatePresence initial={false}>
          <motion.div key={name} className={`layer ${name}`} initial={{ zIndex: 1, ...from }} animate={{ zIndex: 1, ...to }} exit={{ zIndex: 0 }} transition={{ duration: 1.1, ease: EASE, zIndex: { duration: 0 } }}>
            <video src={FILMS[name][small ? "small" : "large"]} poster={FILMS[name].picture} muted loop playsInline disablePictureInPicture disableRemotePlayback preload="auto" tabIndex={-1}
              onLoadedMetadata={event => { if (at.current) event.currentTarget.currentTime = at.current; }} onTimeUpdate={event => { at.current = event.currentTarget.currentTime; }} />
          </motion.div>
        </AnimatePresence>
      </div>
      <button className="pause" onClick={() => setPaused(!(paused ?? still))} aria-label={paused ?? still ? t("Play the film", "Lancer le film") : t("Pause the film", "Mettre le film en pause")}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ?? still ? "M8 5.500v13l11-6.500z" : "M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"} fill="currentColor" /></svg>
      </button>
    </>
  );
}
