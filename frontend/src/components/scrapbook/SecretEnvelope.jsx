import { useEffect, useRef, useState } from "react";
import { SECRET_NOTE } from "@/data/content";
import "./SecretEnvelope.css";

function Bird({ className, delay, scale = 1 }) {
  return (
    <svg
      className={`bird-svg ${className}`}
      viewBox="0 0 84 52"
      aria-hidden="true"
      style={{ animationDelay: `${delay}s`, transform: `scale(${scale})` }}
    >
      <g className="bird-body">
        <g className="bird-wing bird-wing--upper">
          <path d="M36 30c-8.5-9.5-17.6-13.7-29.4-13.5 8.2 4.8 16.4 12.5 20.9 21.2 2.4 4.5 7.1 7 11.1 6.6-2.5-4.7-3.1-9.5-2.6-14.3z" />
        </g>
        <g className="bird-wing bird-wing--lower">
          <path d="M36 29.5c11.4-10.6 24-15.4 36.2-13.1-9.1 6.4-18.7 15.9-22.6 25.4-1.8 4.4-7.6 6.8-10.8 6.1 0-5.3 0-10.9-2.8-18.4z" />
        </g>
        <ellipse className="bird-core" cx="40" cy="26" rx="18" ry="12" />
        <circle className="bird-eye" cx="56" cy="22" r="2.2" />
        <path className="bird-beak" d="M58 25l11 3-11 4 2-7z" />
        <path className="bird-tail" d="M20 30l-12 4 12 4-1-8z" />
      </g>
    </svg>
  );
}


/** The secret envelope, now small enough to be found rather than announced. */
export default function SecretEnvelope({ className = "" }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !wrap.current?.contains(e.target)) setOpen(false);
    };
    window.addEventListener("keydown", close);
    window.addEventListener("pointerdown", close);
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("pointerdown", close);
    };
  }, [open]);

  return (
    <div ref={wrap} className={`envelope-wrap ${open ? "is-open" : ""} ${className}`}>
      {open && (
        <div className="envelope-note" id="secret-note" role="status">
          <strong>{SECRET_NOTE.title}</strong>
          {SECRET_NOTE.lines.map((l) => (
            <span key={l}>{l}</span>
          ))}
          <em>{SECRET_NOTE.sign}</em>
        </div>
      )}
      <div className="envelope-birds" aria-hidden="true">
        <Bird className="bird" delay={0.1} />
        <Bird className="bird" delay={0.35} scale={0.75} />
      </div>
      <button
        type="button"
        className="envelope"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="secret-note"
        aria-label={open ? "Close the secret envelope" : "Open the secret envelope"}
        data-testid="secret-envelope"
      >
        <span className="envelope-flap" />
        <span className="envelope-seal">♡</span>
      </button>
      <span className="envelope-hint hand" aria-hidden="true">
        {open ? "nosy ♡" : "don’t open me"}
      </span>
    </div>
  );
}
