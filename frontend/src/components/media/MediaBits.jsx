import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { afterLoad } from "@/lib/afterLoad";

/**
 * A silent looping clip. Nothing is downloaded until it is near the screen, it stops
 * when it leaves, and with reduced motion it waits on its poster until asked.
 */
export function Clip({ src, poster, alt, className = "", eager = false, control = true, position }) {
  const reduced = useReducedMotion();
  const wrap = useRef(null);
  const video = useRef(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [choice, setChoice] = useState(null); // what the visitor pressed, if anything
  const [playing, setPlaying] = useState(false);
  const wanted = choice ?? !reduced;

  // An eager clip shows its poster at once and fetches the film as soon as the page has loaded.
  useEffect(() => (eager ? afterLoad(() => setNear(true)) : undefined), [eager]);

  useEffect(() => {
    const load = new IntersectionObserver(([e]) => e.isIntersecting && !eager && setNear(true), { rootMargin: "300px" });
    const play = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.15 });
    load.observe(wrap.current);
    play.observe(wrap.current);
    return () => {
      load.disconnect();
      play.disconnect();
    };
  }, [eager]);

  useEffect(() => {
    const v = video.current;
    if (!v || !near) return;
    if (seen && wanted) v.play().catch(() => {});
    else v.pause();
  }, [near, seen, wanted]);

  return (
    <div ref={wrap} className={`clip ${className}`}>
      <video
        ref={video}
        src={near ? src : undefined}
        poster={poster}
        muted
        loop
        playsInline
        preload={eager ? "auto" : "metadata"}
        aria-label={alt}
        style={position ? { objectPosition: position } : undefined}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {control && (
        <button type="button" className="clip-btn" onClick={() => setChoice(!playing)} aria-label={`${playing ? "Pause" : "Play"} video: ${alt}`}>
          {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
        </button>
      )}
    </div>
  );
}
