import { useEffect, useLayoutEffect, useRef } from "react";
import { animate, motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";

export const EASE = [0.22, 1, 0.36, 1];

const words = text => text.split(" ").flatMap((word, index) => [index > 0 && " ", <span className="word" key={index}><span>{word}</span></span>]);

// Each word rises from behind its own line. Lines follow each other, and so do the words of a line.
// The text stays in the page as written, so it can be selected, searched and read aloud.
function Words({ as: Tag, lead, rest, wait }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: 0.35 });
  const still = useReducedMotion();
  useLayoutEffect(() => {
    if (still) return;
    for (const word of ref.current.querySelectorAll(".word > span")) word.style.transform = "translateY(125%)";
  }, [still]);
  useEffect(() => {
    if (still || !seen) return;
    let running = [], gone = false;
    const start = () => {
      if (gone) return;
      let top = null, line = -1, place = 0;
      running = [...ref.current.querySelectorAll(".word")].map(word => {
        if (top === null || Math.abs(word.offsetTop - top) > 4) { top = word.offsetTop; line += 1; place = 0; }
        return animate(word.firstChild, { transform: ["translateY(125%)", "translateY(0%)"] },
          { duration: 0.95, delay: wait + line * 0.13 + place++ * 0.045, ease: EASE });
      });
    };
    // Lines are only known once the font is there. Never wait long for it.
    Promise.race([document.fonts.ready, new Promise(done => setTimeout(done, 500))]).then(start);
    return () => { gone = true; running.forEach(item => item.stop()); };
  }, [seen, still, wait]);
  return <Tag ref={ref} className="rise">{words(lead)}{rest && <> <span className="dim">{words(rest)}</span></>}</Tag>;
}

// A new text, such as another language, plays again.
export const Title = ({ as = "h2", lead, rest, wait = 0 }) => <Words key={lead + rest} as={as} lead={lead} rest={rest} wait={wait} />;

// Follows the first title, without moving.
export const Late = ({ wait, ...rest }) => <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: wait }} {...rest} />;

// Runs once, a moment after the example has come into view.
export function useDemo(ref, play, after = 500) {
  const seen = useInView(ref, { once: true, amount: 0.6 });
  useEffect(() => {
    if (!seen) return;
    const timer = setTimeout(play, after);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen]);
}

// The content drifts by a few pixels while its card crosses the screen.
export function Parallax({ by = 40, className, style, children }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const still = useReducedMotion();
  const y = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [by, -by]);
  return <div ref={ref} className={className}><motion.div className="drift" style={{ y, ...style }}>{children}</motion.div></div>;
}

export function Segments({ label, items, value, choose, id }) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {items.map(([key, name]) => (
        <button key={key} aria-pressed={key === value} onClick={() => choose(key)}>
          {key === value && <motion.i layoutId={id} transition={{ duration: 0.45, ease: EASE }} />}<span>{name}</span>
        </button>
      ))}
    </div>
  );
}
