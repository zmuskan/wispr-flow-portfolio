import { LAYERS, LINKS } from "@/data/profile";
import "./portfolio.css";

/** The same entrance without the motion, for reduced-motion settings and machines without WebGL. */
export default function StillHero({ waiting = false }: { waiting?: boolean }) {
  return (
    <>
      <header className="still">
        <img src="/media/portrait/poster.webp" alt="" />
        <div className="still-name" aria-hidden="true"><span>Zaiba</span><span>Muskan</span></div>
        <img className="still-front" src="/media/portrait/portrait.webp" alt={waiting ? "" : "Zaiba Muskan, lit in amber, looking over one shoulder"} />
        <div className="still-text">
          <h1 className="sr">Zaiba Muskan, developer</h1>
          <p className="role">Developer</p>
          <p className="role-detail">Applied AI <i>·</i> Intelligent Systems <i>·</i> Creative Engineering</p>
          <p className="still-creed">Somewhere between curiosity and chaos.</p>
          {waiting ? <p className="still-links">Lighting the lamps</p> : (
            <p className="still-links">
              <a href="#work">See the work</a>
              <a href={LINKS.resume} target="_blank" rel="noreferrer">Résumé</a>
              <a href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
            </p>
          )}
        </div>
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
