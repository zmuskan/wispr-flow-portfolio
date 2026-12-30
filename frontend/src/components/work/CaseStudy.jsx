import { useEffect, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, X } from "lucide-react";
import { PROJECTS } from "@/data/projects";
import { Clip } from "@/components/media/MediaBits";
import Flow from "./Flow";

export function ProjectLinks({ project }) {
  return (
    <>
      {project.live && (
        <a className="btn btn-line" href={project.live} target="_blank" rel="noopener noreferrer" data-testid={`${project.id}-live-link`}>
          Live demo <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      )}
      <a className="btn btn-line" href={project.github} target="_blank" rel="noopener noreferrer" data-testid={`${project.id}-github-link`}>
        GitHub <ArrowUpRight size={16} aria-hidden="true" />
      </a>
    </>
  );
}

function Study({ project }) {
  const next = PROJECTS[(PROJECTS.indexOf(project) + 1) % PROJECTS.length];
  return (
    <article className="study">
      <header className="study-head">
        <p className="study-kind">{project.kind}</p>
        <Dialog.Title className="display">{project.name}</Dialog.Title>
        <Dialog.Description>{project.problem}</Dialog.Description>
        <div className="row">
          <ProjectLinks project={project} />
        </div>
      </header>
      <img className="study-hero" src={project.hero.src} alt={project.hero.alt} />

      <div className="study-facts">
        <section>
          <h3>My part</h3>
          <p>{project.role}</p>
        </section>
        <section>
          <h3>Built with</h3>
          <p>{project.stack.join(", ")}</p>
        </section>
      </div>

      <section className="study-flow">
        <h3 className="display">How it works</h3>
        <Flow steps={project.flow} label={`${project.name} architecture`} />
      </section>

      <section className="study-decisions">
        <h3 className="display">Choices that mattered</h3>
        {project.decisions.map((d) => (
          <div key={d.title}>
            <h4>{d.title}</h4>
            <p>{d.text}</p>
          </div>
        ))}
      </section>

      <section className="study-gallery" aria-label="Screens">
        {[project.second, ...project.gallery].map((g) => (
          <figure key={g.src}>
            <img src={g.src} alt={g.alt} loading="lazy" />
            {g.note && <figcaption>{g.note}</figcaption>}
          </figure>
        ))}
      </section>

      {project.video && (
        <section className="study-video">
          <h3 className="display">{project.video.title}</h3>
          <Clip {...project.video} />
        </section>
      )}

      <div className="study-ends">
        <section>
          <h3>What it does today</h3>
          <ul>
            {project.capabilities.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
        <section>
          <h3>What it doesn't do yet</h3>
          <ul>
            {project.limits.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
      </div>
      <a className="study-next" href={`#projects/${next.id}`}>
        <span>Next</span>
        <span className="display">{next.name}</span>
      </a>
    </article>
  );
}

export default function CaseStudy({ id }) {
  const project = PROJECTS.find((p) => p.id === id);
  const body = useRef(null);
  const opener = useRef(null);
  useEffect(() => {
    if (id) opener.current = id;
    body.current?.scrollTo(0, 0);
  }, [id]);

  return (
    <Dialog.Root open={!!project} onOpenChange={(open) => !open && (window.location.hash = "projects")}>
      <Dialog.Portal>
        <Dialog.Overlay className="study-overlay" />
        <Dialog.Content
          ref={body}
          className="study-sheet"
          style={project && { "--accent": project.accent, "--ground": project.ground }}
          data-testid="case-study"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            body.current?.focus();
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            document.querySelector(`[data-open="${opener.current}"]`)?.focus();
          }}
        >
          <Dialog.Close className="study-close" aria-label="Close case study">
            <X size={22} />
          </Dialog.Close>
          {project && <Study project={project} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
