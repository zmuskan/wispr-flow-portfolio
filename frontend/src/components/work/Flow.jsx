import { useId, useState } from "react";

/** An architecture you can walk through: pick a stage, read what happens there. */
export default function Flow({ steps, label }) {
  const [on, setOn] = useState(0);
  const id = useId();
  const move = (e) => {
    const next = { ArrowRight: on + 1, ArrowDown: on + 1, ArrowLeft: on - 1, ArrowUp: on - 1, Home: 0, End: steps.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = Math.max(0, Math.min(steps.length - 1, next));
    setOn(i);
    document.getElementById(`${id}-${i}`)?.focus();
  };
  return (
    <div className="flow">
      <div className="flow-rail" role="tablist" aria-label={label} onKeyDown={move}>
        {steps.map((s, i) => (
          <button
            key={s.title}
            type="button"
            role="tab"
            id={`${id}-${i}`}
            aria-selected={i === on}
            aria-controls={`${id}-panel`}
            tabIndex={i === on ? 0 : -1}
            className={`flow-node ${i <= on ? "is-past" : ""} ${s.optional ? "is-optional" : ""}`}
            onClick={() => setOn(i)}
          >
            <span className="flow-dot" />
            <span className="flow-name">
              {s.title}
              {s.optional && <small>optional</small>}
            </span>
          </button>
        ))}
      </div>
      <div className="flow-panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${on}`} key={on}>
        {steps[on].head && <h3 className="display">{steps[on].head}</h3>}
        <p>{steps[on].text}</p>
      </div>
    </div>
  );
}
