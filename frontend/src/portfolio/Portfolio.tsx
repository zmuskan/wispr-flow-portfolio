import { Link } from "react-router-dom";
import { CAPABILITIES, CERTIFICATES, EDUCATION, EXPERIENCE, HACKATHONS, LIFE, LINKS, SKILLS } from "@/data/profile";
import { EXPERIMENTS, PROJECTS } from "@/data/projects";
import "./portfolio.css";

const out = { target: "_blank", rel: "noreferrer" };

export default function Portfolio({ embedded = false }: { embedded?: boolean }) {
  return (
    <div className="folio" id="portfolio">
      <header className="folio-bar">
        <Link to="/" className="folio-name" onClick={() => embedded && window.scrollTo({ top: 0 })}>Zaiba Muskan</Link>
        <nav aria-label="Portfolio">
          <a href="#work">Work</a>
          <a href="#practice">Practice</a>
          <a href="#background">Background</a>
          <a href="#contact">Contact</a>
          <a href={LINKS.resume} {...out}>Résumé</a>
          <a href={LINKS.github} {...out}>GitHub</a>
        </nav>
      </header>

      <section className="about" aria-labelledby="about-h">
        {embedded
          ? <h2 id="about-h">I trained as a chemical engineer. Now I build AI systems that have to show their working.</h2>
          : <h1 id="about-h">I trained as a chemical engineer. Now I build AI systems that have to show their working.</h1>}
        <div className="about-text">
          <p>In a reactor, whatever goes in must come out somewhere, and if the numbers don’t balance you go looking for the leak. I have yet to find a better introduction to language models.</p>
          <p>I work on retrieval, ranking, recommendation and agents, and on the backend that keeps them honest. My projects share one stubborn habit: the model may suggest, but something I can test decides. Where the evidence runs out, they say so.</p>
          <p>I’m Zaiba Muskan, in Bengaluru, and I’m looking for applied AI and machine learning engineering work.</p>
        </div>
        <img className="about-eye" src="/media/portrait/eye.webp" alt="Close view of my eye in amber light" loading="lazy" />
      </section>

      <section id="work" aria-labelledby="work-h">
        <h2 id="work-h" className="section-h">Four things I built properly</h2>
        {PROJECTS.map((p) => (
          <article key={p.slug} className="feature" data-side={p.side}>
            <Link to={`/projects/${p.slug}`} className="feature-shot" tabIndex={-1} aria-hidden="true">
              <img src={p.shots[0].src} alt="" loading="lazy" />
            </Link>
            <div className="feature-text">
              <h3><Link to={`/projects/${p.slug}`}>{p.name}</Link></h3>
              <p className="feature-kind">{p.kind}</p>
              <p>{p.hook}</p>
              <p className="feature-proof"><strong>{p.results[0].figure}</strong> {p.results[0].label}</p>
              <p className="feature-links">
                <Link to={`/projects/${p.slug}`}>Architecture and evidence<span className="sr"> for {p.name}</span></Link>
                <a href={p.repo} {...out}>Code<span className="sr"> for {p.name}</span></a>
                {p.live && <a href={p.live.href} {...out}>Live<span className="sr"> site for {p.name}</span></a>}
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
        <h2 id="skills-h" className="section-h">Tools I’ve actually used</h2>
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

      <footer id="contact" className="contact">
        <h2>If you have a system that needs to be right, or at least to know when it isn’t, write to me.</h2>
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
