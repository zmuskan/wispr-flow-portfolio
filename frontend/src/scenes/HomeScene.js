import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { HOME, LINKS } from "@/data/content";
import { MEDIA } from "@/data/media";
import { sceneHref } from "@/lib/route";
import { Clip } from "@/components/media/MediaBits";
import DeskCharacter from "@/components/character/DeskCharacter";
import SecretEnvelope from "@/components/scrapbook/SecretEnvelope";
import { Tape } from "@/components/scrapbook/Scrapbook";
import FallingLeaves from "@/components/scrapbook/FallingLeaves";

const rise = (delay) => ({
  initial: { opacity: 0, y: 34 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, delay, ease: [0.2, 0.7, 0.2, 1] },
});

export default function HomeScene() {
  const root = useRef(null);

  // One pointer listener feeds the parallax of every layer through CSS variables.
  useEffect(() => {
    const el = root.current;
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return undefined;
    let raf = 0;
    const move = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--px", (e.clientX / window.innerWidth - 0.5).toFixed(3));
        el.style.setProperty("--py", (e.clientY / window.innerHeight - 0.5).toFixed(3));
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <div className="home" ref={root} data-testid="home-content">
      <FallingLeaves />
      <div className="home-film">
        <motion.div
          className="print"
          initial={{ rotate: 2.5, y: 60, scale: 0.96 }}
          animate={{ rotate: -1.2, y: 0, scale: 1 }}
          transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <Tape tone="cream" />
          <Clip {...MEDIA.hero} eager />
        </motion.div>
      </div>

      <div className="home-text">
        <motion.p className="home-name" {...rise(0.15)}>
          {HOME.name}
        </motion.p>
        <h1 className="home-headline">
          {HOME.headline.map((line, i) => (
            <span className="line" key={line}>
              <motion.span
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.95, delay: 0.25 + i * 0.1, ease: [0.2, 0.7, 0.2, 1] }}
              >
                {line}{" "}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.div {...rise(0.6)}>
          <p className="home-role">{HOME.role}</p>
          <p className="home-copy">{HOME.copy}</p>
          <div className="home-actions">
            <a className="btn btn-rose" href="#projects" data-testid="cta-work">
              Explore selected work
            </a>
            <a className="btn btn-line" href={LINKS.resume} target="_blank" rel="noopener noreferrer" data-testid="cta-resume">
              View résumé
            </a>
            <a className="text-link" href="#contact" data-testid="cta-contact">
              Contact
            </a>
          </div>
        </motion.div>
      </div>

      <div className="home-character">
        <motion.div {...rise(0.75)}>
          <DeskCharacter alt="Illustrated 3D-style portrait of a young woman in a pink sweatshirt, thinking at her laptop." />
        </motion.div>
      </div>
      <SecretEnvelope className="home-envelope" />
      <a className="home-next hand" href={sceneHref(1)}>
        my story <ArrowDown size={16} aria-hidden="true" />
      </a>
    </div>
  );
}
