import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";

export const EASE = [0.22, 1, 0.36, 1];

export function Reveal({ as = "div", delay = 0, ...rest }) {
  const Tag = motion[as];
  return (
    <Tag initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, delay, ease: EASE }} {...rest} />
  );
}

// The content drifts by a few pixels while its card crosses the screen.
export function Parallax({ by = 40, className, style, children }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [by, -by]);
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
