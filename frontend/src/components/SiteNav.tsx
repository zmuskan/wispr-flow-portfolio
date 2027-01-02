import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LINKS } from "@/data/profile";
import { useUI } from "@/journey/state";
import "./sitenav.css";

const PLACES = [
  { id: "work", label: "Projects" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

/** The same five doors on every page, in the same place. */
export default function SiteNav() {
  const { pathname } = useLocation();
  const go = useNavigate();
  const { phase, stop } = useUI();
  const [at, setAt] = useState("");

  useEffect(() => {
    let queued = false;
    const look = () => {
      queued = false;
      const folio = document.getElementById("portfolio");
      const line = window.innerHeight * 0.4;
      const passed = PLACES.filter((p) => { const el = document.getElementById(p.id); return el && el.getBoundingClientRect().top < line; });
      // document order differs from menu order, so take whichever heading was passed last
      passed.sort((a, b) => document.getElementById(b.id)!.getBoundingClientRect().top - document.getElementById(a.id)!.getBoundingClientRect().top);
      setAt(passed[0]?.id ?? "");
      document.documentElement.toggleAttribute("data-onpaper", !folio || folio.getBoundingClientRect().top < 64);
      const max = document.documentElement.scrollHeight - innerHeight;
      document.documentElement.style.setProperty("--read", (max > 0 ? window.scrollY / max : 0).toFixed(4));
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(look); } };
    look();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => { window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };
  }, [pathname]);

  const jump = (id: string) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return go(`/portfolio#${id}`);
    el.scrollIntoView();
    el.focus({ preventScroll: true });
  };
  const home = (e: React.MouseEvent) => {
    if (pathname !== "/" || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    window.scrollTo(0, 0);
  };
  const current = at || (pathname === "/" ? (stop > 0 && stop < 5 ? "work" : "home") : pathname.startsWith("/projects/") ? "work" : "");
  const mark = (id: string) => (current === id ? "true" : undefined);

  return (
    <header className="sitenav" data-hero={(pathname === "/" && phase === "idle") || undefined}>
      <Link to="/" className="sitenav-name" onClick={home} tabIndex={-1} aria-hidden="true">Zaiba Muskan</Link>
      <nav aria-label="Main">
        <Link to="/" onClick={home} aria-current={mark("home")}>Home</Link>
        <a href="/portfolio#work" onClick={jump("work")} aria-current={mark("work")}>Projects</a>
        <a href="/portfolio#about" onClick={jump("about")} aria-current={mark("about")}>About</a>
        <a href={LINKS.resume} target="_blank" rel="noreferrer">Résumé</a>
        <a href="/portfolio#contact" onClick={jump("contact")} aria-current={mark("contact")}>Contact</a>
        <a className="sitenav-gh" href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
      </nav>
      <i className="sitenav-line" aria-hidden="true" />
    </header>
  );
}
