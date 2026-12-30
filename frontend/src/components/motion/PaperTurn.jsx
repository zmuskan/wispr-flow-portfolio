import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { SCENES } from "@/data/content";

// One torn edge, reused top and bottom.
const TEETH = [0, 1.6, 0.5, 2.3, 0.9, 2.7, 0.3, 1.9, 1.1, 2.5, 0.6, 1.4, 2.2, 0.2, 1.8, 0.8, 2.6, 1.2, 0.4, 2.1, 0.9];
const edge = (fromBottom) =>
  TEETH.map((t, i) => `${(i / (TEETH.length - 1)) * 100}% ${fromBottom ? 100 - t : t}%`);
const TORN = `polygon(${[...edge(false), ...edge(true).reverse()].join(",")})`;

/**
 * Turns the page. A sheet of torn paper sweeps over the old scene; the new one is
 * swapped in while it is covered. Returns the index that should be on screen now.
 */
export function usePaperTurn(index, reduced) {
  const [shown, setShown] = useState(index);
  const [label, setLabel] = useState(null);
  const y = useMotionValue("120%");
  const run = useRef(0);
  const shownRef = useRef(index);

  useEffect(() => {
    if (index === shownRef.current) return undefined;
    const token = ++run.current;
    const forward = index > shownRef.current;
    const swap = () => {
      shownRef.current = index;
      setShown(index);
    };
    if (reduced) {
      swap();
      return undefined;
    }
    (async () => {
      setLabel(index);
      // Mid-turn already? Carry on from wherever the sheet is.
      if (!y.isAnimating()) y.set(forward ? "112%" : "-112%");
      await animate(y, "0%", { duration: 0.36, ease: [0.5, 0, 0.75, 0.6] });
      if (token !== run.current) return;
      swap();
      await animate(y, forward ? "-112%" : "112%", { duration: 0.5, ease: [0.2, 0.7, 0.2, 1], delay: 0.06 });
      if (token === run.current) setLabel(null);
    })();
    return undefined;
  }, [index, reduced, y]);

  const sheet =
    label === null ? null : (
      <motion.div className="paper-turn" style={{ y, clipPath: TORN }} aria-hidden="true">
        <span className="paper-turn-label">{SCENES[label].label.toLowerCase()}</span>
      </motion.div>
    );
  return [shown, sheet];
}
