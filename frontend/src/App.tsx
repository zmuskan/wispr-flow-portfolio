import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { hasWebGL, prefersStill } from "@/lib/capabilities";
import Dossier from "./projects/Dossier";
import Portfolio from "./portfolio/Portfolio";
import StillHero from "./portfolio/StillHero";
import { bySlug } from "./data/projects";
import { useUI } from "./journey/state";

const Journey = lazy(() => import("./journey/Journey"));

function Home({ covered }: { covered: boolean }) {
  const [still] = useState(() => prefersStill() || !hasWebGL());
  const { phase, world } = useUI();
  // Out of reach of the keyboard until you have arrived, so focus can't wander off behind the eye.
  const away = covered || (!still && (phase !== "open" || world !== null));
  return (
    <main>
      {still ? <StillHero /> : (
        <Suspense fallback={<StillHero waiting />}>
          <Journey covered={covered} />
        </Suspense>
      )}
      <div inert={away}><Portfolio embedded /></div>
    </main>
  );
}

function Title() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const p = bySlug(pathname.split("/projects/")[1]);
    document.title = p ? `${p.name}, by Zaiba Muskan` : pathname === "/portfolio" ? "Work, Zaiba Muskan" : "Zaiba Muskan, Applied AI Engineer";
  }, [pathname]);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else if (pathname !== "/") window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const location = useLocation();
  // Opened from inside the journey, a project lies over it, so closing it puts you back where you stood.
  const over = (location.state as { over?: boolean } | null)?.over && location.pathname.startsWith("/projects/");
  return (
    <>
      {!over && <Title />}
      <Routes location={over ? "/" : location}>
        <Route path="/" element={<Home covered={!!over} />} />
        <Route path="/portfolio" element={<main><Portfolio /></main>} />
        <Route path="/projects/:slug" element={<main><Dossier /></main>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {over && (
        <Routes>
          <Route path="/projects/:slug" element={<Dossier over />} />
        </Routes>
      )}
    </>
  );
}
