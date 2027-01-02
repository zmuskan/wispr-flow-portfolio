import { Link } from "react-router-dom";
import { CAPABILITIES, CERTIFICATES, EDUCATION, EXPERIENCE, HACKATHONS, LIFE, LINKS, SKILLS } from "@/data/profile";
import Mark from "@/components/Mark";
import { EXPERIMENTS, PROJECTS } from "@/data/projects";
import "./portfolio.css";

const out = { target: "_blank", rel: "noreferrer" };

export default function Portfolio({ embedded = false }: { embedded?: boolean }) {
  const H = embedded ? "h2" : "h1";
  return (
    <div className="folio" id="portfolio">
      <section id="about" className="about" tabIndex={-1} aria-labelledby="about-h">
        <H id="about-h">I trained as a chemical engineer. Now I build AI that has to <em>show its working.</em></H>
        <div className="about-text">
          <p>In a reactor, whatever goes in must come out somewhere. If the numbers don’t add up, you go looking for the leak. I have yet to find a better introduction to language models.</p>
          <p>I’m Zaiba Muskan, a developer in Bengaluru. I build search, recommenders and agents, plus the backends that keep them honest. My projects share one stubborn rule: the model can suggest, but code I can test decides.</p>
          <p>I’m looking for Applied AI, machine learning and software engineering roles.</p>
          <p className="actions">
            <a className="solid" href={LINKS.resume} {...out}>Read my résumé</a>
            <a href={LINKS.github} {...out}>GitHub</a>
            <a href={LINKS.linkedin} {...out}>LinkedIn</a>
            <a href={`mailto:${LINKS.email}`}>Email me</a>
          </p>
        </div>
        <img className="about-eye" src="/media/portrait/eye.webp" alt="Close view of my eye in amber light" loading="lazy" />
      </section>

      <section id="work" tabIndex={-1} aria-labelledby="work-h">
        <h2 id="work-h" className="section-h">Four things I built properly</h2>
        {PROJECTS.map((p) => (
          <article key={p.slug} className="feature" data-side={p.side} data-slug={p.slug}>
            <Link to={`/projects/${p.slug}`} className="feature-shot" tabIndex={-1} aria-hidden="true">
              <img src={p.shots[0].src} alt="" loading="lazy" />
            </Link>
            <div className="feature-text">
              <header><Mark slug={p.slug} /><h3><Link to={`/projects/${p.slug}`}>{p.name}</Link></h3></header>
              <p className="feature-kind">{p.kind}</p>
              <p>{p.matters}</p>
              <p className="feature-proof"><strong>{p.results[0].figure}</strong> {p.results[0].label}</p>
              <p className="feature-stack">{p.stack.flatMap((g) => g.items.slice(0, 2)).slice(0, 6).join(", ")}</p>
              <p className="actions">
                <Link className="solid" to={`/projects/${p.slug}`}>How it works<span className="sr">: {p.name}</span></Link>
                {p.live && <a href={p.live.href} {...out}>Live demo<span className="sr"> of {p.name}</span></a>}
                <a href={p.repo} {...out}>GitHub<span className="sr"> repository for {p.name}</span></a>
              </p>
            </div>
          </article>
        ))}
      </section>

      <section className="split" aria-labelledby="exp-h">
        <h2 id="exp-h" className="section-h">Still on the bench</h2>
        <div>
          {EXPERIMENTS.map((e) => (
            <article key={e.name} className="bench">
              <h3><a href={e.href} {...out}>{e.name}</a></h3>
              <p>{e.what}</p>
              <p className="quiet">{e.fact}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="practice" aria-labelledby="practice-h">
        <h2 id="practice-h" className="section-h">What I’m useful for</h2>
        <dl className="practice">
          {CAPABILITIES.map((c) => (
            <div key={c.title}>
              <dt>{c.title}</dt>
              <dd>{c.body}</dd>
              <dd className="quiet">Seen in {c.proof}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="split" aria-labelledby="skills-h">
        <h2 id="skills-h" className="section-h">Tools I actually use</h2>
        <dl className="rows">
          {SKILLS.map((s) => <div key={s.group}><dt>{s.group}</dt><dd>{s.items}</dd></div>)}
        </dl>
      </section>

      <div id="background">
        <section className="split" aria-labelledby="xp-h">
          <h2 id="xp-h" className="section-h">Experience</h2>
          <div className="log">
            {EXPERIENCE.map((e) => (
              <article key={e.role + e.where}><p className="when">{e.when}</p><div><h3>{e.role}</h3><p className="quiet">{e.where}</p><p>{e.body}</p></div></article>
            ))}
          </div>
        </section>
        <section className="split" aria-labelledby="hack-h">
          <h2 id="hack-h" className="section-h">Hackathons</h2>
          <div className="log">
            {HACKATHONS.map((h) => (
              <article key={h.name}>
                <p className="when">{h.name}</p>
                <div><h3>{h.href.startsWith("/") ? <Link to={h.href}>{h.entry}</Link> : <a href={h.href} {...out}>{h.entry}</a>}</h3><p>{h.body}</p></div>
              </article>
            ))}
          </div>
        </section>
        <section className="split" aria-labelledby="edu-h">
          <h2 id="edu-h" className="section-h">Education</h2>
          <div className="log">
            {EDUCATION.map((e) => (
              <article key={e.what}><p className="when">{e.when}</p><div><h3>{e.what}</h3><p className="quiet">{e.where}{e.note && `. ${e.note}`}</p></div></article>
            ))}
            <h3 className="certs-h">Certificates</h3>
            <ul className="certs">{CERTIFICATES.map((c) => <li key={c.name}><a href={c.href} {...out}>{c.name}</a> <span className="quiet">{c.by}</span></li>)}</ul>
          </div>
        </section>
      </div>

      <section aria-labelledby="life-h">
        <h2 id="life-h" className="section-h">When the laptop is shut</h2>
        <div className="life">
          {LIFE.map((l) => <figure key={l.src}><img src={l.src} alt={l.alt} loading="lazy" /><figcaption>{l.caption}</figcaption></figure>)}
        </div>
      </section>

      <footer id="contact" className="contact" tabIndex={-1}>
        <h2>Have something that needs to be right? Or at least to know when it’s wrong? Write to me.</h2>
        <p className="contact-mail"><a href={`mailto:${LINKS.email}`}>{LINKS.email}</a></p>
        <p className="contact-links">
          <a href={LINKS.resume} {...out}>Résumé (PDF)</a>
          <a href={LINKS.github} {...out}>GitHub</a>
          <a href={LINKS.linkedin} {...out}>LinkedIn</a>
          {embedded
            ? <button onClick={() => window.scrollTo({ top: 0 })}>Back to the eye</button>
            : <Link to="/">Enter through the eye</Link>}
        </p>
      </footer>
    </div>
  );
}
