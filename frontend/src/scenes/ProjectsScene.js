import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { BENCH, PROJECTS } from "@/data/projects";
import CaseStudy, { ProjectLinks } from "@/components/work/CaseStudy";
import { Tape } from "@/components/scrapbook/Scrapbook";

function Spread({ project, scroller, flip }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: ref, container: scroller, offset: ["start end", "end start"] });
  // The big screen tips upright as it arrives; the small print drifts past it.
  const tip = useTransform(p, [0, 0.45], reduced ? [0, 0] : [14, 0]);
  const drift = useTransform(p, [0, 1], reduced ? [0, 0] : [70, -70]);

  return (
    <section
      ref={ref}
      className={`spread ${flip ? "is-flipped" : ""}`}
      style={{ "--accent": project.accent, "--ground": project.ground }}
      aria-labelledby={`p-${project.id}`}
      data-testid={`project-${project.id}`}
    >
      <div className="spread-inner">
        <a className="spread-stage" href={`#projects/${project.id}`} tabIndex={-1} aria-hidden="true">
          <motion.img className="spread-screen" src={project.hero.src} alt="" loading="lazy" style={{ rotateX: tip }} />
          <motion.span className="spread-print" style={{ y: drift }}>
            <Tape tone={flip ? "pink" : "cream"} small />
            <img src={project.second.src} alt="" loading="lazy" />
          </motion.span>
        </a>
        <div className="spread-text">
          <h3 id={`p-${project.id}`} className="display">{project.name}</h3>
          <p className="spread-kind">{project.kind}</p>
          <p className="spread-hook">{project.hook}</p>
          <dl className="proof">
            {project.proof.map((x) => (
              <div key={x.figure + x.label}>
                <dt>{x.figure}</dt>
                <dd>{x.label}</dd>
              </div>
            ))}
          </dl>
          <p className="spread-stack">{project.stack.join(" · ")}</p>
          <div className="row">
            <a className="btn btn-accent" href={`#projects/${project.id}`} data-open={project.id} data-testid={`open-${project.id}`}>
              Read the case study
            </a>
            <ProjectLinks project={project} />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function ProjectsScene({ detail, scroller }) {
  const jump = (id) => (e) => {
    e.preventDefault();
    const el = document.querySelector(`[data-testid="project-${id}"]`);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
    el.querySelector("[data-open]").focus({ preventScroll: true });
  };
  return (
    <div className="projects" data-testid="projects-content">
      <header className="projects-head">
        <h2 className="display">Selected work</h2>
        <ul>
          {PROJECTS.map((p) => (
            <li key={p.id}>
              <a href={`#projects/${p.id}`} onClick={jump(p.id)}>
                <span className="display">{p.name}</span>
                <span>{p.kind}</span>
              </a>
            </li>
          ))}
        </ul>
      </header>

      {PROJECTS.map((p, i) => (
        <Spread key={p.id} project={p} scroller={scroller} flip={i % 2 === 1} />
      ))}

      <section className="also" aria-labelledby="also-h">
        <h3 id="also-h" className="display">Also on the bench</h3>
        <div className="also-row">
          {BENCH.map((b) => (
            <article key={b.id}>
              <h4 className="display">{b.name}</h4>
              <p className="also-status">{b.status}</p>
              <p>{b.text}</p>
              {b.credit && <p>{b.credit}</p>}
              <p className="spread-stack">{b.stack.join(" · ")}</p>
              <a className="text-link" href={b.github} target="_blank" rel="noopener noreferrer">
                View {b.name} on GitHub <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </section>
      <CaseStudy id={detail} />
    </div>
  );
}
