import { Link } from "react-router-dom";
import { LAYERS, LINKS } from "@/data/profile";
import "./portfolio.css";

/** The same entrance without the motion, for reduced-motion settings and machines without WebGL. */
export default function StillHero({ waiting = false }: { waiting?: boolean }) {
  return (
    <>
      <header className="still">
        <img src="/media/portrait/poster.webp" alt={waiting ? "" : "Zaiba Muskan, lit from one side in amber light"} />
        {!waiting && (
          <div className="still-text">
            <h1>Zaiba Muskan</h1>
            <p className="still-creed">Somewhere between curiosity and chaos.</p>
            <p className="still-links">
              <a href="#work">See the work</a>
              <a href={LINKS.resume} target="_blank" rel="noreferrer">Résumé</a>
              <a href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
              <Link to="/portfolio#contact">Contact</Link>
            </p>
          </div>
        )}
      </header>
      {!waiting && (
        <section className="still-mind" aria-label="Layers of the mind">
          <img src="/media/brain.webp" alt="A glass brain separated into horizontal layers, lit amber from within" loading="lazy" />
          <ol>{LAYERS.map((l) => <li key={l.name}><h2>{l.name}</h2><p>{l.line}</p></li>)}</ol>
        </section>
      )}
    </>
  );
}
