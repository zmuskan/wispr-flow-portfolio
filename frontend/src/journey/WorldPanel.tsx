import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { LOCALITIES } from "@/data/bengaluru";
import Mark from "@/components/Mark";
import { bySlug, type Slug } from "@/data/projects";
import { FILTERS, REQUIREMENTS } from "@/data/worlds";
import { setWorlds, useWorlds } from "./state";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function City() {
  const { city, cityLens } = useWorlds();
  const l = LOCALITIES[city];
  const turn = (d: number) => setWorlds({ city: (city + d + LOCALITIES.length) % LOCALITIES.length });
  return (
    <>
      <div className="readout" aria-live="polite">
        <strong>{l.name}</strong>
        <span>{rupees(l.rent)} median asking rent, {l.listings.toLocaleString("en-IN")} {l.listings === 1 ? "listing" : "listings"}</span>
      </div>
      <div className="controls">
        <button onClick={() => turn(-1)}>Previous</button>
        <button onClick={() => turn(1)}>Next locality</button>
        <button aria-pressed={cityLens === "rent"} onClick={() => setWorlds({ cityLens: cityLens === "rent" ? "listings" : "rent" })}>
          Height by {cityLens === "rent" ? "rent" : "listings"}
        </button>
      </div>
      <p className="fine">{LOCALITIES.length} of NIVAAS’s verified reference points, where they really are. Rents are June 2021 medians across all home sizes, so the app’s own figures differ. Pick any spot on the map.</p>
    </>
  );
}

function Knowledge() {
  const { requirement } = useWorlds();
  const r = REQUIREMENTS[requirement];
  return (
    <>
      <ul className="asks" aria-label="Requirements">
        {REQUIREMENTS.map((q, i) => (
          <li key={q.ask}><button aria-pressed={i === requirement} onClick={() => setWorlds({ requirement: i })}>{q.ask}</button></li>
        ))}
      </ul>
      <div className="readout" aria-live="polite"><strong>{r.status}</strong><span>{r.line < 0 ? r.quote : `“${r.quote}”`}</span></div>
      <p className="fine">ANSME’s real output for its sample listing. Verdict: Consider, 7.9.</p>
    </>
  );
}

function Product() {
  const { filters } = useWorlds();
  return (
    <>
      <div className="readout" aria-live="polite"><strong>{FILTERS[filters].left} phones</strong><span>{filters === 0 ? "You haven’t asked for anything yet." : filters === 4 ? "Now they can be ranked. Not before." : `${FILTERS[filters - 1].left - FILTERS[filters].left} sat down.`}</span></div>
      <div className="controls">
        {FILTERS.slice(1).map((f, i) => (
          <button key={f.label} aria-pressed={i < filters} onClick={() => setWorlds({ filters: i < filters ? i : i + 1 })}>{f.label}</button>
        ))}
      </div>
      <p className="fine">The counts are from a recorded SPECORA run over its 500-phone catalogue. Requirements stack in order.</p>
    </>
  );
}

const KAL = [
  "It is now tomorrow. The task is still here.",
  "Tomorrow again. You two should talk.",
  "The clocks are fine with this. That’s the problem.",
  "Technically this is also yesterday.",
];
function Unexpected() {
  const { lamps, kal } = useWorlds();
  const last = useRef<"do" | "kal" | null>(null);
  const line = lamps >= 6 ? "Every lamp is lit. Close the tab and go outside." : last.current === "kal" ? KAL[(kal - 1) % KAL.length] : lamps === 1 ? "One lamp, because you turned up." : "Small, done, lit. That is the whole mechanic.";
  return (
    <>
      <div className="readout" aria-live="polite"><strong>{lamps} of 6 lamps</strong><span>{line}</span></div>
      <div className="controls">
        <button disabled={lamps >= 6} onClick={() => { last.current = "do"; setWorlds({ lamps: lamps + 1 }); }}>Do two minutes of it</button>
        <button onClick={() => { last.current = "kal"; setWorlds({ kal: kal + 1 }); }}>Kal</button>
      </div>
      <p className="fine">In the real game the lamps come on after you do the thing. Here, we’re trusting you.</p>
    </>
  );
}

const PANELS: Record<Slug, () => React.ReactNode> = { nivaas: City, ansme: Knowledge, specora: Product, "kal-kar": Unexpected };

export default function WorldPanel({ slug, onLeave }: { slug: Slug; onLeave: () => void }) {
  const p = bySlug(slug)!;
  const Panel = PANELS[slug];
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []);
  return (
    <section className="world" aria-label={`Inside ${p.name}`}>
      <header><Mark slug={slug} /><h2 ref={head} tabIndex={-1}>{p.name}</h2></header>
      <p className="world-kind">{p.kind}</p>
      <Panel />
      <p className="world-exits">
        <Link to={`/projects/${slug}`} state={{ over: true }}>Read the engineering</Link>
        <button onClick={onLeave}>Back to the hall</button>
        <a href={p.repo} target="_blank" rel="noreferrer">GitHub</a>
        {p.live && <a href={p.live.href} target="_blank" rel="noreferrer">Live demo</a>}
      </p>
    </section>
  );
}
