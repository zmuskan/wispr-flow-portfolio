import { Component, Suspense, lazy, useCallback, useEffect, useRef } from "react";
import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import Navigation from "@/components/Navigation";
import SceneFooter from "@/components/SceneFooter";
import { usePaperTurn } from "@/components/motion/PaperTurn";
import { SCENES } from "@/data/content";
import { goToScene, parseHash, useHash } from "@/lib/route";
import HomeScene from "@/scenes/HomeScene";
import { afterLoad } from "@/lib/afterLoad";

// The first scene ships with the page. The rest are fetched when the browser is idle,
// so they are there before the paper has finished turning.
const later = [
  () => import("@/scenes/StoryScene"),
  () => import("@/scenes/ToolkitScene"),
  () => import("@/scenes/ProcessScene"),
  () => import("@/scenes/ProjectsScene"),
  () => import("@/scenes/ContactScene"),
];
const VIEWS = [HomeScene, ...later.map((load) => lazy(load))];
const LAST = SCENES.length - 1;

const ownsKeys = (el) =>
  !!el?.closest?.('input, textarea, select, [contenteditable="true"], [role="tablist"], [role="dialog"], [data-no-scene-nav]');

class SceneErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="scene-error">
        <p className="display">Something came unstuck in this scene.</p>
        <button type="button" className="btn btn-rose" onClick={() => this.setState({ failed: false })}>
          Try again
        </button>
      </div>
    );
  }
}

export default function App() {
  const { index, detail } = parseHash(useHash());
  const reduced = useReducedMotion();
  const [shown, sheet] = usePaperTurn(index, reduced);
  const sceneRef = useRef(null);
  const first = useRef(true);

  const live = useRef({ index, detail, turning: false });
  live.current = { index, detail, turning: shown !== index };

  useEffect(() => afterLoad(() => later.forEach((load) => load().catch(() => {}))), []);

  const step = useCallback((dir) => {
    if (!live.current.turning) goToScene(live.current.index + dir);
  }, []);

  // New scene: tell the tab, and move focus so keyboard and screen-reader users arrive too.
  useEffect(() => {
    document.title = shown === 0 ? "Zaiba Muskan D.M. | Software, data and applied AI" : `${SCENES[shown].label} | Zaiba Muskan D.M.`;
    if (first.current) first.current = false;
    else sceneRef.current?.focus({ preventScroll: true });
  }, [shown]);

  useEffect(() => {
    const room = (dir) => {
      const el = sceneRef.current;
      if (!el) return false;
      return dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 1;
    };

    // Scrolling reads the scene first. Only a fresh gesture at the very end turns the page.
    let pushed = 0;
    let lastWheel = 0;
    let armed = true;
    const onWheel = (e) => {
      if (live.current.detail || ownsKeys(e.target) || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const now = performance.now();
      if (now - lastWheel > 220) {
        armed = true;
        pushed = 0;
      }
      lastWheel = now;
      const dir = Math.sign(e.deltaY);
      if (live.current.turning || room(dir)) {
        armed = false;
        return;
      }
      if (!armed) return;
      pushed += e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
      if (Math.abs(pushed) > 90) {
        armed = false;
        step(dir);
      }
    };

    const onKey = (e) => {
      if (live.current.detail || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || ownsKeys(e.target)) return;
      const el = sceneRef.current;
      const vertical = { ArrowDown: [1, 90], PageDown: [1, 600], ArrowUp: [-1, 90], PageUp: [-1, 600] }[e.key];
      if (vertical) {
        const [dir, by] = vertical;
        e.preventDefault();
        if (room(dir)) el.scrollBy({ top: dir * by, behavior: "smooth" });
        else if (!e.repeat) step(dir);
      } else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Home") goToScene(0);
      else if (e.key === "End") goToScene(LAST);
    };

    let touch = null;
    const onTouchStart = (e) => {
      const t = e.touches[0];
      touch = e.touches.length === 1 && !live.current.detail ? { x: t.clientX, y: t.clientY, down: !room(1), up: !room(-1), target: e.target } : null;
    };
    const onTouchEnd = (e) => {
      if (!touch) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touch.x;
      const dy = t.clientY - touch.y;
      const { down, up, target } = touch;
      touch = null;
      if (Math.abs(dy) < 90 || Math.abs(dy) < Math.abs(dx) * 1.6 || ownsKeys(target)) return;
      if (dy < 0 && down) step(1);
      else if (dy > 0 && up) step(-1);
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [step]);

  const View = VIEWS[shown];
  const id = SCENES[shown].id;

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app on-${id}`} data-testid="app-root">
        <Navigation index={index} onSkip={() => sceneRef.current?.focus()} />
        <motion.main
          key={id}
          ref={sceneRef}
          id="content"
          tabIndex={-1}
          className={`scene scene-${id}`}
          data-testid={`scene-${id}`}
          initial={first.current ? false : { opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1], delay: reduced ? 0 : 0.1 }}
        >
          <SceneErrorBoundary>
            <Suspense fallback={<div className="scene-wait" />}>
              <View detail={index === shown ? detail : null} scroller={sceneRef} />
              {shown < LAST && shown > 0 && <SceneFooter next={shown + 1} />}
            </Suspense>
          </SceneErrorBoundary>
        </motion.main>
        {sheet}
      </div>
    </MotionConfig>
  );
}
