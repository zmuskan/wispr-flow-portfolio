import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { LINKS, SCENES } from "@/data/content";
import { sceneHref } from "@/lib/route";

export default function Navigation({ index, onSkip }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const links = SCENES.map((s, i) => (
    <a
      key={s.id}
      href={sceneHref(i)}
      className="nav-link"
      aria-current={i === index ? "page" : undefined}
      onClick={() => setOpen(false)}
      data-testid={`nav-${s.id}`}
    >
      {s.label}
    </a>
  ));
  const resume = (
    <a className="nav-resume" href={LINKS.resume} target="_blank" rel="noopener noreferrer">
      Résumé
    </a>
  );

  return (
    <header className={`nav ${open ? "is-open" : ""}`}>
      <a
        className="skip-link"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          onSkip();
        }}
      >
        Skip to content
      </a>
      <a href={sceneHref(0)} className="nav-name" onClick={() => setOpen(false)}>
        Zaiba Muskan
      </a>
      <nav className="nav-row" aria-label="Scenes">
        {links}
        {resume}
      </nav>
      <button
        ref={button}
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="nav-sheet"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>
      {open && (
        <nav id="nav-sheet" className="nav-sheet" aria-label="Scenes" data-no-scene-nav>
          {links}
          {resume}
        </nav>
      )}
    </header>
  );
}
