import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCallback, useEffect, useRef, useState } from "react";
import { guessTier, type Tier } from "@/lib/capabilities";
import type { Slug } from "@/data/projects";
import Experience from "./scene/Experience";
import Overlay from "./Overlay";
import { STOPS } from "./layout";
import { getUI, rig, setUI, useUI } from "./state";
import { buildEntry, buildTrack, marks } from "./timeline";
import "./journey.css";

gsap.registerPlugin(ScrollTrigger);

const ONWARD = new Set(["ArrowDown", "ArrowRight", "PageDown", " ", "Enter"]);
const onControl = (t: EventTarget | null) => t instanceof Element && !!t.closest("a,button,input,[role=dialog]");

export default function Journey({ covered }: { covered: boolean }) {
  const ui = useUI();
  const [tier, setTier] = useState<Tier>(guessTier);
  const runway = useRef<HTMLDivElement>(null);
  const entry = useRef<gsap.core.Timeline>(null);
  const scrub = useRef<ScrollTrigger>(null);
  const jump = useRef<number | null>(null);

  /* ---- timelines ---- */
  useEffect(() => {
    const track = buildTrack();
    const tl = buildEntry();
    tl.eventCallback("onComplete", () => {
      setUI({ phase: "open" });
      if (jump.current !== null) {
        const i = jump.current;
        jump.current = null;
        requestAnimationFrame(() => goTo.current(i));
      }
    });
    tl.eventCallback("onReverseComplete", () => setUI({ phase: "idle" }));
    entry.current = tl;

    const st = ScrollTrigger.create({
      trigger: runway.current!,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.9,
      animation: track,
      onUpdate: (self) => {
        if (getUI().phase !== "open") return;
        const t = self.progress;
        let near = -1;
        marks.forEach((m, i) => { if (Math.abs(m - t) < (i === 0 ? 0.11 : 0.045)) near = i; });
        setUI({ stop: near, labels: t > 0.025 && t < marks[0] + 0.045 });
      },
      onLeave: () => setUI({ paused: true }),
      onEnterBack: () => setUI({ paused: false }),
    });
    scrub.current = st;
    return () => {
      st.kill();
      tl.kill();
      track.kill();
      gsap.killTweensOf(rig);
      Object.assign(rig, { dolly: 0, iris: 0, crack: 0, shatter: 0, arrive: 0, inside: 0, ez: 4 });
      setUI({ phase: "idle", stop: -1, world: null, labels: false, ready: false, paused: false });
    };
  }, []);

  const begin = useCallback(() => {
    if (getUI().phase !== "idle") return;
    setUI({ phase: "entering" });
    entry.current!.timeScale(1).play();
  }, []);
  const hurry = useCallback((amount: number) => {
    const tl = entry.current!;
    if (!tl.reversed()) tl.timeScale(Math.min(2.4, tl.timeScale() + amount));
  }, []);
  const back = useCallback(() => {
    if (getUI().phase !== "open") return;
    setUI({ phase: "entering", stop: -1, labels: false });
    entry.current!.timeScale(1.9).reverse();
  }, []);

  /* ---- intent: wheel, swipe, key or click all open the eye ---- */
  useEffect(() => {
    if (covered) return;
    let y0 = 0, pulled = 0;
    const atTop = () => window.scrollY <= 1 && !getUI().world;
    const push = (d: number) => {
      const { phase } = getUI();
      if (phase === "idle" && d > 0) begin();
      else if (phase === "entering" && d > 0) hurry(0.05);
      else if (phase === "open" && d < 0 && atTop()) {
        pulled -= d;
        if (pulled > 90) { pulled = 0; back(); }
      } else pulled = 0;
    };
    const wheel = (e: WheelEvent) => push(e.deltaY);
    const start = (e: TouchEvent) => { y0 = e.touches[0].clientY; };
    const move = (e: TouchEvent) => {
      const y = e.touches[0].clientY;
      if (Math.abs(y0 - y) > 6) { push(y0 - y); y0 = y; }
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter" ? onControl(e.target) : false) return;
      if (ONWARD.has(e.key)) {
        if (getUI().phase === "idle") { e.preventDefault(); begin(); }
      } else if ((e.key === "ArrowUp" || e.key === "PageUp") && atTop()) back();
    };
    const click = (e: MouseEvent) => { if (getUI().phase === "idle" && !onControl(e.target)) begin(); };
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("keydown", key);
    window.addEventListener("click", click);
    return () => {
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("keydown", key);
      window.removeEventListener("click", click);
    };
  }, [begin, hurry, back, covered]);

  useEffect(() => {
    const m = (e: PointerEvent) => {
      rig.pointer.x = (e.clientX / innerWidth) * 2 - 1;
      rig.pointer.y = -((e.clientY / innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", m, { passive: true });
    return () => window.removeEventListener("pointermove", m);
  }, []);

  /* The page can only scroll once you are in, and never while you are inside a world. */
  const locked = ui.phase !== "open" || ui.world !== null || covered;
  useEffect(() => {
    document.documentElement.classList.toggle("locked", locked);
    return () => document.documentElement.classList.remove("locked");
  }, [locked]);

  const goTo = useRef<(stop: number) => void>(() => {});
  goTo.current = (i: number) => {
    const st = scrub.current!;
    const { phase } = getUI();
    if (phase !== "open") {
      jump.current = i;
      if (phase === "idle") begin();
      entry.current!.play().timeScale(2.4);
      return;
    }
    const y = { v: window.scrollY };
    const to = st.start + (st.end - st.start) * marks[i];
    gsap.to(y, { v: to, duration: Math.min(3.2, 0.9 + Math.abs(to - y.v) / 3800), ease: "sine.inOut", onUpdate: () => window.scrollTo(0, y.v) });
  };

  const enter = useCallback((slug: Slug) => {
    setUI({ world: slug });
    gsap.to(rig, { inside: 1, duration: 1.7, ease: "power2.inOut", overwrite: "auto" });
  }, []);
  const leave = useCallback(() => {
    gsap.to(rig, { inside: 0, duration: 1.3, ease: "power2.inOut", overwrite: "auto", onComplete: () => setUI({ world: null }) });
  }, []);

  useEffect(() => {
    if (covered) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && getUI().world) leave(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [leave, covered]);

  useEffect(() => { setUI({ paused: covered }); }, [covered]);

  return (
    <div className="journey" data-phase={ui.phase} inert={covered}>
      <div className="stage">
        <Experience tier={tier} onSlow={() => setTier("low")} />
        <Overlay onEnter={enter} onLeave={leave} onGo={(i) => goTo.current(i)} />
      </div>
      <div ref={runway} className="runway" style={{ height: `${STOPS.length * 190}vh` }} />
    </div>
  );
}
