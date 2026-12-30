import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { CONTACT, LINKS } from "@/data/content";
import { MEDIA } from "@/data/media";
import { sceneHref } from "@/lib/route";
import { Clip } from "@/components/media/MediaBits";
import { CheckTick, Tape } from "@/components/scrapbook/Scrapbook";

function RippleOverlay() {
  const canvasRef = useRef(null);
  const reduced = useReducedMotion();
  const ripplesRef = useRef([]);

  useEffect(() => {
    if (reduced) return undefined;

    const canvas = canvasRef.current;
    const wrap = canvas?.closest(".contact");
    if (!canvas || !wrap) return undefined;

    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * ratio));
      canvas.height = Math.max(1, Math.floor(rect.height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    let rafId = 0;
    const addRipple = (x, y) => {
      ripplesRef.current.push({ x, y, radius: 8, alpha: 0.42, growth: 1.8 });
      if (ripplesRef.current.length > 16) ripplesRef.current.shift();
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const pointerMove = (event) => {
      const rect = wrap.getBoundingClientRect();
      addRipple(event.clientX - rect.left, event.clientY - rect.top);
    };

    const touchMove = (event) => {
      const touch = event.touches?.[0];
      if (!touch) return;
      const rect = wrap.getBoundingClientRect();
      addRipple(touch.clientX - rect.left, touch.clientY - rect.top);
    };

    resize();
    window.addEventListener("resize", resize);
    wrap.addEventListener("pointermove", pointerMove);
    wrap.addEventListener("pointerdown", pointerMove);
    wrap.addEventListener("touchstart", touchMove, { passive: true });
    wrap.addEventListener("touchmove", touchMove, { passive: true });

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const next = [];
      ripplesRef.current.forEach((ripple) => {
        ripple.radius += ripple.growth;
        ripple.alpha *= 0.94;
        if (ripple.alpha > 0.03) {
          next.push(ripple);
          ctx.beginPath();
          ctx.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 214, 190, ${ripple.alpha})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(ripple.x, ripple.y, ripple.radius * 0.62, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${ripple.alpha * 0.7})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      });
      ripplesRef.current = next;
      rafId = next.length ? requestAnimationFrame(tick) : 0;
    };

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      wrap.removeEventListener("pointermove", pointerMove);
      wrap.removeEventListener("pointerdown", pointerMove);
      wrap.removeEventListener("touchstart", touchMove);
      wrap.removeEventListener("touchmove", touchMove);
    };
  }, [reduced]);

  return <canvas ref={canvasRef} className="ripple" aria-hidden="true" />;
}

export default function ContactScene() {
  return (
    <div className="contact" data-testid="contact-content">
      <Clip {...MEDIA.next} className="contact-film" eager position="34% 38%" />
      <div className="contact-shade" aria-hidden="true" />
      <RippleOverlay />

      <div className="contact-body">
        <h2 className="display">
          {CONTACT.heading.map((l) => (
            <span key={l}>{l} </span>
          ))}
        </h2>
        <p className="contact-copy">{CONTACT.copy}</p>
        <p className="contact-copy">{CONTACT.availability}</p>
        <a className="contact-mail" href={`mailto:${LINKS.email}`} data-testid="contact-email-link">
          {LINKS.email}
        </a>
        <div className="row">
          <a className="btn btn-rose" href={LINKS.resume} target="_blank" rel="noopener noreferrer" data-testid="download-resume-btn">
            Download résumé
          </a>
          <a className="btn btn-line" href={LINKS.linkedin} target="_blank" rel="noopener noreferrer" data-testid="contact-linkedin-link">
            LinkedIn <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          <a className="btn btn-line" href={LINKS.github} target="_blank" rel="noopener noreferrer" data-testid="contact-github-link">
            GitHub <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>

      <ul className="contact-list hand" data-testid="next-checklist">
        {CONTACT.checklist.map((c) => (
          <li key={c}>
            <CheckTick size={17} color="var(--rose-soft)" /> {c}
          </li>
        ))}
      </ul>

      <a className="contact-return print" href={sceneHref(0)} data-testid="back-to-start">
        <Tape tone="cream" small />
        <img src={MEDIA.hero.poster} alt="" />
        <span className="hand">back to the desk</span>
      </a>
    </div>
  );
}
