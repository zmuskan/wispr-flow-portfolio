import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Volume2, VolumeX } from "lucide-react";
import { STORY } from "@/data/content";
import { CPA_REEL, MEDIA } from "@/data/media";
import { Clip } from "@/components/media/MediaBits";
import { Tape } from "@/components/scrapbook/Scrapbook";
import WalkingGirl from "@/components/walker/WalkingGirl";
import { useFootsteps } from "@/components/walker/useFootsteps";

const { lab, campus, internship, learning, building, offclock, stops } = STORY;

function Reveal({ children, className = "", rot = 0, ...rest }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 44, rotate: rot * 2.4 }}
      whileInView={{ opacity: 1, y: 0, rotate: rot }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

function Snap({ image, rot, className = "", tape = "pink", children }) {
  return (
    <Reveal className={`snap ${className}`} rot={rot}>
      <Tape tone={tape} small />
      {children || <img src={image.src} alt={image.alt} loading="lazy" />}
    </Reveal>
  );
}

/** The walker: scrolling walks her along the thread, past each chapter. */
function Thread({ scroller }) {
  const track = useRef(null);
  const [at, setAt] = useState(0);
  const [walking, setWalking] = useState(false);
  const [sound, setSound] = useState(false);
  useFootsteps(sound && walking);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    let idle;
    let prev = el.scrollTop;
    const onScroll = () => {
      const marks = stops.map((s) => document.getElementById(`story-${s.id}`)?.offsetTop ?? 0);
      const y = el.scrollTop + el.clientHeight * 0.42;
      let i = marks.findIndex((m) => m > y);
      if (i === -1) i = marks.length;
      const from = i === 0 ? 0 : marks[i - 1];
      const to = i === marks.length ? el.scrollHeight : marks[i];
      const p = Math.max(0, Math.min(1, (i - 1 + (y - from) / Math.max(1, to - from)) / (marks.length - 1)));
      const node = track.current;
      if (node) {
        node.style.setProperty("--walk", p.toFixed(4));
        if (el.scrollTop !== prev) node.style.setProperty("--facing", el.scrollTop > prev ? 1 : -1);
      }
      if (el.scrollTop !== prev) {
        setWalking(true);
        clearTimeout(idle);
        idle = setTimeout(() => setWalking(false), 160);
      }
      prev = el.scrollTop;
      setAt(Math.max(0, i - 1));
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(idle);
      el.removeEventListener("scroll", onScroll);
    };
  }, [scroller]);

  const jump = (id) => {
    const el = document.getElementById(`story-${id}`);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.current.scrollTo({ top: el.offsetTop - 170, behavior: calm ? "auto" : "smooth" });
    el.querySelector("h3")?.focus({ preventScroll: true });
  };

  return (
    <div className="thread">
      <div className="thread-track" ref={track}>
        <div className={`thread-walker ${walking ? "is-walking" : ""}`} aria-hidden="true">
          <WalkingGirl />
        </div>
        <ol>
          {stops.map((s, i) => (
            <li key={s.id}>
              <button type="button" onClick={() => jump(s.id)} aria-current={i === at ? "true" : undefined}>
                <span>{s.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <button type="button" className="thread-sound" onClick={() => setSound((v) => !v)} aria-pressed={sound} aria-label="Footstep sounds">
        {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
      </button>
    </div>
  );
}

function Chapter({ id, title, className = "", children }) {
  return (
    <section id={`story-${id}`} className={`chapter chapter-${id} ${className}`} aria-labelledby={`story-${id}-h`}>
      <h3 id={`story-${id}-h`} tabIndex={-1} className="display">
        {title}
      </h3>
      {children}
    </section>
  );
}

export default function StoryScene({ scroller }) {
  const caption = Object.fromEntries(campus.items.map((c) => [c.id, c]));
  return (
    <div className="story" data-testid="story-content">
      <header className="story-head">
        <h2 className="display">{STORY.heading}</h2>
        <p>{STORY.intro}</p>
      </header>
      <Thread scroller={scroller} />

      <Chapter id="lab" title={lab.title}>
        <Reveal className="lab-film print" rot={-1.4}>
          <Tape tone="pink" />
          <Clip {...MEDIA.lab} />
        </Reveal>
        <div className="chapter-text">
          <p className="meta">{lab.meta}</p>
          <p className="meta-sub">{lab.place}</p>
          <p>{lab.copy}</p>
        </div>
      </Chapter>

      <Chapter id="campus" title={campus.title}>
        <div className="collage">
          <figure className="c-iedc">
            <Snap image={MEDIA.iedc} rot={-2} />
            <Note {...caption.iedc} />
          </figure>
          <figure className="c-cpa">
            <div className="pair">
              <Snap rot={1.6} tape="cream">
                <Clip {...MEDIA.cpa} />
              </Snap>
              <Snap image={MEDIA.poem} rot={-2.4} />
            </div>
            <Note {...caption.cpa}>
              <a href={CPA_REEL} target="_blank" rel="noopener noreferrer" data-testid="cpa-instagram-link">
                Watch the reel <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </Note>
          </figure>
          <figure className="c-under25">
            <Snap image={MEDIA.under25} rot={1.2} tape="cream" />
            <Note {...caption.under25} />
          </figure>
          <figure className="c-gopals">
            <Snap image={MEDIA.gopals} rot={-1} />
            <Note {...caption.gopals} />
          </figure>
          <figure className="c-content">
            <div className="pair">
              <Snap rot={-1.6}>
                <Clip {...MEDIA.content1} />
              </Snap>
              <Snap rot={2} tape="cream">
                <Clip {...MEDIA.content2} position="50% 20%" />
              </Snap>
            </div>
            <Note {...caption.content} />
          </figure>
        </div>
      </Chapter>

      <Chapter id="internship" title={internship.title}>
        <div className="chapter-text">
          <p className="meta">{internship.meta}</p>
          <p className="meta-sub">{internship.role}</p>
          <p>{internship.copy}</p>
        </div>
        <Snap image={MEDIA.certificate} rot={1.8} className="certificate" tape="cream" />
      </Chapter>

      <Chapter id="learning" title={learning.title}>
        <div className="ledger">
          <h4>In progress</h4>
          <ul>
            {learning.ongoing.map((c) => (
              <li key={c.name} className="is-open">
                <strong>{c.name}</strong>
                <span>{[c.by, c.note].filter(Boolean).join(", ")}</span>
              </li>
            ))}
          </ul>
          <h4>Finished</h4>
          <ul>
            {learning.done.map((c) => (
              <li key={c.name}>
                <a href={c.url} target="_blank" rel="noopener noreferrer" data-testid="cert-link">
                  <strong>{c.name}</strong>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
                <span>{c.by}</span>
              </li>
            ))}
          </ul>
        </div>
        <Reveal className="cat">
          <img src={MEDIA.cat.src} alt={MEDIA.cat.alt} width="513" height="426" loading="lazy" />
          <span className="hand" aria-hidden="true">revision going well</span>
        </Reveal>
      </Chapter>

      <Chapter id="building" title={building.title}>
        <p className="lede">{building.copy}</p>
        <a className="btn btn-ink" href="#projects">
          See what came of it
        </a>
      </Chapter>

      <Chapter id="offclock" title={offclock.title}>
        <p className="lede">{offclock.copy}</p>
        <div className="crafts">
          <Snap image={MEDIA.bracelet} rot={-2} />
          <Snap image={MEDIA.candles2} rot={1} tape="cream" />
          <Snap image={MEDIA.candles1} rot={-1.2} />
        </div>
      </Chapter>
    </div>
  );
}

function Note({ title, copy, children }) {
  return (
    <figcaption>
      <strong>{title}</strong> {copy} {children}
    </figcaption>
  );
}
