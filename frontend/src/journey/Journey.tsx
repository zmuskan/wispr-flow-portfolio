import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { guessTier, type Tier } from "@/lib/capabilities";
import type { Slug } from "@/data/projects";
import Experience from "./scene/Experience";
import Overlay from "./Overlay";
import { STOPS } from "./layout";
import { actions, getUI, rig, setUI, useUI } from "./state";
import { buildJourney, ENTRY, marks, TRACK, zones } from "./timeline";
import "./journey.css";

gsap.registerPlugin(ScrollTrigger);

const INSIDE_EYE = ENTRY / (ENTRY + TRACK);
const FORWARD = new Set(["ArrowDown", "ArrowRight", "PageDown", " "]);
const BACK = new Set(["ArrowUp", "ArrowLeft", "PageUp"]);
const onControl = (t: EventTarget | null) => t instanceof Element && !!t.closest("a,button,input,video,[role=dialog]");

/**
 * The journey is an ordinary tall page. The browser scrolls it, and the camera follows the scrollbar,
 * so wheels, trackpads, fingers and keys all behave the way they do everywhere else.
 */
export default function Journey({ covered }: { covered: boolean }) {
  const ui = useUI();
  const [tier, setTier] = useState<Tier>(guessTier);
  const runway = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger>(null);
  const glide = useRef<gsap.core.Tween>(null);

  useEffect(() => {
    const all = buildJourney();
    all.eventCallback("onUpdate", () => {
      const t = all.progress();
      const phase = t < 0.002 ? "idle" : t < INSIDE_EYE - 0.004 ? "entering" : "open";
      setUI({ phase, stop: zones.findIndex(([a, b]) => t >= a && t <= b), labels: t > INSIDE_EYE + 0.02 && t < zones[0][1] });
    });
    const st = ScrollTrigger.create({
      trigger: runway.current!,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.5,
      animation: all,
      onUpdate: (self) => runway.current?.parentElement?.style.setProperty("--along", self.progress.toFixed(4)),
      onLeave: () => setUI({ paused: true }),
      onEnterBack: () => setUI({ paused: false }),
    });
    trigger.current = st;
    if (import.meta.env.DEV) Object.assign((window as unknown as { __j: object }).__j, { marks });
    return () => {
      st.kill();
      all.kill();
      gsap.killTweensOf(rig);
      Object.assign(rig, { dolly: 0, iris: 0, crack: 0, shatter: 0, arrive: 0, inside: 0, z: 4 });
      setUI({ phase: "idle", stop: -1, world: null, labels: false, ready: false, paused: false });
    };
  }, []);

  /** Scrolls the real page. Any input from the visitor takes over at once. */
  const glideTo = useCallback((to: number, duration: number, ease = "sine.inOut") => {
    const y = { v: window.scrollY };
    glide.current?.kill();
    glide.current = gsap.to(y, { v: to, duration, ease, onUpdate: () => window.scrollTo(0, y.v), onComplete: () => { glide.current = null; } });
  }, []);
  const goTo = useCallback((i: number) => {
    const st = trigger.current!;
    const to = i < 0 ? st.start : st.start + (st.end - st.start) * marks[i];
    glideTo(to, Math.min(3.4, 0.9 + Math.abs(to - window.scrollY) / (innerHeight * 2.1)));
  }, [glideTo]);

  const enter = useCallback((slug: Slug) => {
    if (getUI().world) return;
    glide.current?.kill();
    setUI({ world: slug });
    gsap.to(rig, { inside: 1, duration: 1.5, ease: "power2.inOut", overwrite: "auto" });
  }, []);
  const leave = useCallback(() => {
    gsap.to(rig, { inside: 0, duration: 1.1, ease: "power2.inOut", overwrite: "auto", onComplete: () => setUI({ world: null }) });
  }, []);
  useEffect(() => {
    actions.enter = enter;
  }, [enter]);

  /* Inside a world, scrolling on is the same as walking out. */
  useEffect(() => {
    if (!ui.world) return;
    const y0 = window.scrollY;
    const out = () => { if (Math.abs(window.scrollY - y0) > innerHeight * 0.1) { window.removeEventListener("scroll", out); leave(); } };
    window.addEventListener("scroll", out, { passive: true });
    return () => window.removeEventListener("scroll", out);
  }, [ui.world, leave]);

  useEffect(() => {
    if (covered) return;
    let held = false, timer = 0, lastY = window.scrollY, way = 1;
    const progress = () => { const st = trigger.current!; return (window.scrollY - st.start) / (st.end - st.start); };
    const yours = () => { glide.current?.kill(); glide.current = null; };
    // The one place the page helps: nobody should be left standing halfway through an eye.
    const settle = () => {
      window.clearTimeout(timer);
      if (glide.current) return;
      timer = window.setTimeout(() => {
        const p = progress();
        if (held || glide.current || p <= 0.001 || p >= INSIDE_EYE) return;
        const st = trigger.current!, total = st.end - st.start;
        const to = way > 0 ? st.start + total * (INSIDE_EYE + 0.002) : st.start;
        glideTo(to, 0.35 + 2.6 * (Math.abs(to - window.scrollY) / (total * INSIDE_EYE)), "sine.out");
      }, 110);
    };
    const scroll = () => {
      if (!glide.current && window.scrollY !== lastY) way = window.scrollY > lastY ? 1 : -1;
      lastY = window.scrollY;
      settle();
    };
    const down = () => { held = true; yours(); };
    const up = () => { held = false; settle(); };
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape" && getUI().world) return leave();
      const p = progress(), forward = FORWARD.has(e.key) && !e.shiftKey, back = BACK.has(e.key) || (e.key === " " && e.shiftKey);
      if (p > 1.001 || (!forward && !back && e.key !== "Enter")) return;
      if ((e.key === " " || e.key === "Enter") && onControl(e.target)) return;
      if (e.key === "Enter") {
        const { stop, world } = getUI(), here = STOPS[stop];
        if (!world && here?.side) { e.preventDefault(); enter(here.id as Slug); }
        else if (stop < 0 && p < 0.01) { e.preventDefault(); goTo(0); }
        return;
      }
      // At the last stop, let the browser scroll on into the portfolio.
      const next = forward ? marks.findIndex((m) => m > p + 0.008) : marks.findLastIndex((m) => m < p - 0.008);
      if (forward && next < 0) return;
      e.preventDefault();
      if (!e.repeat) goTo(next);
    };
    const click = (e: MouseEvent) => { if (getUI().phase === "idle" && progress() < 0.01 && !onControl(e.target)) goTo(0); };
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("wheel", yours, { passive: true });
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchend", up, { passive: true });
    window.addEventListener("touchcancel", up, { passive: true });
    window.addEventListener("keydown", key);
    window.addEventListener("click", click);
    return () => {
      window.clearTimeout(timer);
      yours();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("wheel", yours);
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchend", up);
      window.removeEventListener("touchcancel", up);
      window.removeEventListener("keydown", key);
      window.removeEventListener("click", click);
    };
  }, [covered, enter, leave, goTo, glideTo]);

  useEffect(() => {
    const m = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      rig.pointer.x = (e.clientX / innerWidth) * 2 - 1;
      rig.pointer.y = -((e.clientY / innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", m, { passive: true });
    return () => window.removeEventListener("pointermove", m);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("locked", covered);
    setUI({ paused: covered });
    return () => document.documentElement.classList.remove("locked");
  }, [covered]);

  return (
    <div className="journey" data-phase={ui.phase} inert={covered}>
      <div className="stage">
        <Experience tier={tier} onSlow={() => startTransition(() => setTier("low"))} />
        <Overlay onEnter={enter} onLeave={leave} onGo={goTo} />
      </div>
      <div ref={runway} className="runway" style={{ height: `${100 + ENTRY + TRACK}vh` }} />
    </div>
  );
}
