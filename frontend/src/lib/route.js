import { useSyncExternalStore } from "react";
import { SCENES } from "@/data/content";

// The URL hash is the single source of truth: #projects/ansme opens that case study.
// Back, forward, refresh and shared links all work without a router.
export function parseHash(hash) {
  const [scene, detail] = hash.replace(/^#\/?/, "").split("/");
  const index = SCENES.findIndex((s) => s.id === scene);
  return { index: index < 0 ? 0 : index, detail: index >= 0 && detail ? detail : null };
}

const subscribe = (cb) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash);

export const sceneHref = (index) => `#${SCENES[index].id}`;

export const goToScene = (index) => {
  if (index >= 0 && index < SCENES.length) window.location.hash = SCENES[index].id;
};
