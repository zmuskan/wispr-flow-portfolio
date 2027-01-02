import { useEffect, useRef } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { bySlug, PROJECTS } from "@/data/projects";
import Mark from "@/components/Mark";
import { prefersStill } from "@/lib/capabilities";
import "./dossier.css";

const out = { target: "_blank", rel: "noreferrer" };

export default function Dossier({ over = false }: { over?: boolean }) {
  const { slug } = useParams();
  const go = useNavigate();
  const p = bySlug(slug);
  const box = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!over) return;
    const before = document.activeElement as HTMLElement | null;
    return () => before?.focus?.({ preventScroll: true });
  }, [over]);
  useEffect(() => {
    if (!over || !p) return;
    document.title = `${p.name}, by Zaiba Muskan`;
    box.current?.scrollTo(0, 0);
    head.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); go(-1); }
      if (e.key !== "Tab") return;
      const all = [...box.current!.querySelectorAll<HTMLElement>("a[href],button,video[controls]")];
      const first = all[0], last = all[all.length - 1], on = document.activeElement;
      if (e.shiftKey && (on === first || on === head.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && on === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [over, p, go]);

  if (!p) return <Navigate to="/portfolio" replace />;
  const next = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length];

  return (
    <div ref={box} className="dossier" data-over={over || undefined} {...(over ? { role: "dialog", "aria-modal": true, "aria-labelledby": "dossier-h" } : {})}>
      {over && (
        <div className="dossier-bar">
          <button onClick={() => go(-1)}>Back to the journey</button>
          <nav aria-label={`${p.name} links`}>
            {p.live && <a href={p.live.href} {...out}>Live demo</a>}
            <a href={p.repo} {...out}>GitHub</a>
          </nav>
        </div>
      )}

      <header className="dossier-head">
        <div className="dossier-id"><Mark slug={p.slug} /><h1 ref={head} id="dossier-h" tabIndex={-1}>{p.name}</h1></div>
        <p className="dossier-kind">{p.kind}</p>
        <p className="dossier-hook">{p.hook}</p>
        <p className="actions">
          {p.live && <a className="solid" href={p.live.href} {...out}>Open the live demo</a>}
          <a className={p.live ? undefined : "solid"} href={p.repo} {...out}>Read the code on GitHub</a>
          {!p.live && <span>No live demo. It runs on your own machine.</span>}
        </p>
      </header>
      <figure className="dossier-lead">
        {p.video
          ? <video src={p.video.src} poster={p.shots[0].src} controls muted loop playsInline preload="none" autoPlay={!prefersStill()} aria-label={p.video.caption} />
          : <img src={p.shots[0].src} alt={p.shots[0].alt} />}
        <figcaption>{p.video ? p.video.caption : p.shots[0].caption}</figcaption>
      </figure>

      <div className="dossier-two">
        <section><h2>Problem</h2>{p.problem.map((t) => <p key={t}>{t}</p>)}</section>
        <section><h2>Solution</h2>{p.solution.map((t) => <p key={t}>{t}</p>)}</section>
      </div>

      <section>
        <h2>Architecture</h2>
        <ol className="flow">
          {p.flow.map((f) => (
            <li key={f.step}><h3>{f.step}</h3><p>{f.detail}</p>{f.aside && <p className="flow-aside">{f.aside}</p>}</li>
          ))}
        </ol>
        <p className="flow-note">{p.flowNote}</p>
      </section>

      <section>
        <h2>Engineering decisions</h2>
        <dl className="decisions">{p.decisions.map((d) => <div key={d.choice}><dt>{d.choice}</dt><dd>{d.why}</dd></div>)}</dl>
      </section>

      <section>
        <h2>Verified results</h2>
        <dl className="results">
          {p.results.map((r) => <div key={r.label}><dt>{r.label}</dt><dd className="figure">{r.figure}</dd><dd className="note">{r.note}</dd></div>)}
        </dl>
        <p className="source">Source: <a href={p.resultsSource.href} {...out}>{p.resultsSource.label}</a></p>
      </section>

      <div className="dossier-two">
        <section><h2>What it can’t do</h2><ul className="limits">{p.limits.map((l) => <li key={l}>{l}</li>)}</ul></section>
        <section><h2>Technology stack</h2><dl className="stack">{p.stack.map((s) => <div key={s.group}><dt>{s.group}</dt><dd>{s.items.join(", ")}</dd></div>)}</dl></section>
      </div>

      <section>
        <h2>Screenshots</h2>
        <div className="shots">
          {p.shots.slice(p.video ? 0 : 1).map((s) => <figure key={s.src}><a href={s.src} {...out}><img src={s.src} alt={s.alt} loading="lazy" /></a><figcaption>{s.caption}</figcaption></figure>)}
        </div>
      </section>

      <footer className="dossier-foot">
        <p><a href={p.repo} {...out}>Read the source on GitHub</a></p>
        {p.live && <p><a href={p.live.href} {...out}>Open the live demo</a> <span>{p.live.note}</span></p>}
        {p.demo && <p><a href={p.demo.href} {...out}>Watch the demo</a> <span>{p.demo.note}</span></p>}
        <p className="dossier-next">Next: <Link to={`/projects/${next.slug}`} replace={over} state={over ? { over: true } : undefined}>{next.name}</Link></p>
      </footer>
    </div>
  );
}
