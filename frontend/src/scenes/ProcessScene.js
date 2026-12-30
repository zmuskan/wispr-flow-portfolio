import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { WISPR } from "@/data/content";
import { PROCESS, STAGES } from "@/data/projects";
import { MEDIA } from "@/data/media";
import Flow from "@/components/work/Flow";
import VerdictBench from "@/components/process/VerdictBench";
import { TypeInText, Waveform, WhatsAppDemo } from "@/components/process/WisprBits";
import { Clip } from "@/components/media/MediaBits";
import { ArrowDoodle, Tape } from "@/components/scrapbook/Scrapbook";

function AuntyCard() {
  const [open, setOpen] = useState(false);
  return (
    <div className="aunty paper">
      <Tape small />
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <strong>CLICK AT YOUR OWN RISK 👀</strong>
        <span>ik this doesn't belong here but I find it funny 😭</span>
        {!open && <img src={MEDIA.aunty.poster} alt="" loading="lazy" />}
      </button>
      {open && <Clip {...MEDIA.aunty} />}
      {open && <p className="hand">I swear this woman makes my day 😭</p>}
    </div>
  );
}

export default function ProcessScene() {
  const [project, setProject] = useState("nivaas");
  const [replay, setReplay] = useState(0);
  const steps = PROCESS[project].steps.map((s, i) => ({ ...s, title: STAGES[i] }));

  return (
    <div className="process" data-testid="process-content">
      <header className="process-head">
        <h2 className="display">How an idea becomes a thing that works</h2>
        <p>The same seven steps, told with what really happened in two of my projects.</p>
        <div className="switch" role="group" aria-label="Choose a project">
          {Object.entries(PROCESS).map(([id, p]) => (
            <button key={id} type="button" aria-pressed={project === id} onClick={() => setProject(id)}>
              {p.name}
            </button>
          ))}
        </div>
      </header>
      <Flow key={project} steps={steps} label={`${PROCESS[project].name}, step by step`} />

      <section className="lab-bench" aria-labelledby="bench-h">
        <div className="lab-intro">
          <h3 id="bench-h" className="display">Try to talk it into a bad buy</h3>
          <p>
            These are ANSME's real scoring rules, running in your browser. There is no model behind it. Drop the budget, hide the
            rating or untick a must-have, and see which rule stops you.
          </p>
        </div>
        <VerdictBench />
      </section>

      <section className="voice" aria-labelledby="voice-h">
        <div className="voice-intro">
          <h3 id="voice-h" className="display">{WISPR.heading}</h3>
          <p>{WISPR.copy}</p>
        </div>
        <ol className="voice-log">
          <li className="voice-said">
            <h4>What I said</h4>
            <Waveform height={34} />
            <p>“{WISPR.spoken}”</p>
          </li>
          <li className="paper voice-typed">
            <h4>What went into the build</h4>
            <TypeInText key={replay} text={WISPR.typed} testid="wispr-typein" />
            <button type="button" className="text-link" onClick={() => setReplay((k) => k + 1)} data-testid="wispr-replay-btn">
              <RotateCcw size={14} aria-hidden="true" /> Replay
            </button>
          </li>
          <li className="voice-versions">
            <h4>What came back</h4>
            <figure>
              <img src={MEDIA.before.src} alt={MEDIA.before.alt} loading="lazy" />
              <figcaption className="hand">“{WISPR.correction}”</figcaption>
              <ArrowDoodle />
              <img src={MEDIA.after.src} alt={MEDIA.after.alt} loading="lazy" />
            </figure>
          </li>
        </ol>
        <div className="voice-play">
          <WhatsAppDemo />
          <AuntyCard />
        </div>
      </section>
    </div>
  );
}
