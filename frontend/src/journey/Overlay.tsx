import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Mark from "@/components/Mark";
import { bySlug, type Slug } from "@/data/projects";
import { LAYERS } from "@/data/profile";
import { STOPS } from "./layout";
import { useUI } from "./state";
import WorldPanel from "./WorldPanel";

interface Props {
  onEnter: (slug: Slug) => void;
  onLeave: () => void;
  onGo: (stop: number) => void;
}

/** Everything readable or clickable in the journey is ordinary HTML laid over the canvas. */
export default function Overlay({ onEnter, onLeave, onGo }: Props) {
  const ui = useUI();
  const stop = STOPS[ui.stop];
  const project = stop ? bySlug(stop.id) : undefined;
  const inside = ui.world !== null;
  const enterBtn = useRef<HTMLButtonElement>(null);
  const wasInside = useRef(false);
  useEffect(() => {
    if (wasInside.current && !inside) enterBtn.current?.focus({ preventScroll: true });
    wasInside.current = inside;
  }, [inside]);

  return (
    <div className="overlay">
      <div className="opening" aria-hidden={ui.phase !== "idle"}>
        <h1 className="sr">Zaiba Muskan, developer</h1>
        <p className="role">Developer</p>
        <p className="role-detail">Applied AI <i>·</i> Intelligent Systems <i>·</i> Creative Engineering</p>
        <p className="creed">Somewhere between curiosity and chaos.</p>
        <p className="cue"><span aria-hidden="true" />Scroll to enter</p>
        <a className="hurry" href="/portfolio#work" onClick={(e) => { e.preventDefault(); document.getElementById("work")?.scrollIntoView(); }}>Hiring, and short on time? <b>Go straight to the work</b></a>
      </div>

      <ol className="layers" data-on={ui.labels || undefined} aria-label="Layers of the mind">
        {LAYERS.map((l, i) => (
          <li key={l.name} id={`layer-${i}`}>
            <h2>{l.name}</h2>
            <p>{l.line}</p>
          </li>
        ))}
      </ol>

      {project && !inside && (
        <section key={project.slug} className="plaque" data-side={project.side} aria-label={project.name}>
          <header><Mark slug={project.slug} /><h2>{project.name}</h2></header>
          <p className="plaque-kind">{project.kind}</p>
          <p className="plaque-hook">{project.hook}</p>
          <p className="plaque-actions">
            <button ref={enterBtn} className="enter" onClick={() => onEnter(project.slug)}>{project.enter}</button>
            <Link to={`/projects/${project.slug}`} state={{ over: true }}>Read the engineering</Link>
          </p>
          <p className="plaque-play">{project.play}</p>
        </section>
      )}
      {stop?.id === "way-out" && (
        <section className="wayout" aria-label="The way out">
          <h2>That was the scenic route.</h2>
          <p>The evidence is just below.</p>
        </section>
      )}
      {ui.world && <WorldPanel slug={ui.world} onLeave={onLeave} />}

      <nav className="stops" aria-label="Places in the journey" data-on={(ui.phase === "open" && !inside) || undefined}>
        {STOPS.map((s, i) => (
          <button key={s.id} onClick={() => onGo(i)} aria-current={ui.stop === i ? "location" : undefined}>
            <span>{s.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
