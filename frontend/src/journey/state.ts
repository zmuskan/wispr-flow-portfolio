import { useSyncExternalStore } from "react";
import type { Slug } from "@/data/projects";

export type Phase = "idle" | "entering" | "open";

/** Written by GSAP every frame, read by the scene. Never triggers a React render. */
export const rig = {
  // entry, 0 to 1 each
  dolly: 0,
  iris: 0,
  crack: 0,
  shatter: 0,
  arrive: 0,
  // brain
  split: 0,
  heat: 0,
  // camera
  x: 0, y: 0, z: 4,
  lx: 0, ly: 0, lz: -8,
  // inside a project world
  inside: 0,
  exit: 0,
  pointer: { x: 0, y: 0 },
};

/** Lets things in the scene do what the buttons do. Set by Journey. */
export const actions = { enter: (() => undefined) as (slug: Slug) => void };

export interface UI {
  phase: Phase;
  /** index into STOPS, or -1 */
  stop: number;
  world: Slug | null;
  /** scene chunks are ready to be shown */
  ready: boolean;
  labels: boolean;
  paused: boolean;
}

let ui: UI = { phase: "idle", stop: -1, world: null, ready: false, labels: false, paused: false };
const listeners = new Set<() => void>();

export const getUI = () => ui;
export function setUI(patch: Partial<UI>) {
  if ((Object.keys(patch) as (keyof UI)[]).every((k) => ui[k] === patch[k])) return;
  ui = { ...ui, ...patch };
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const useUI = () => useSyncExternalStore(subscribe, getUI);

/** What a visitor has done inside each world. Plain data, so the scene and the panel agree. */
export interface Worlds {
  city: number;
  cityLens: "listings" | "rent";
  requirement: number;
  filters: number;
  lamps: number;
  kal: number;
}
let worlds: Worlds = { city: 0, cityLens: "listings", requirement: 0, filters: 0, lamps: 1, kal: 0 };
const worldListeners = new Set<() => void>();
export const getWorlds = () => worlds;
export function setWorlds(patch: Partial<Worlds>) {
  worlds = { ...worlds, ...patch };
  worldListeners.forEach((l) => l());
}
export const useWorlds = () =>
  useSyncExternalStore((l) => (worldListeners.add(l), () => void worldListeners.delete(l)), getWorlds);

// Lets the browser tests pose the scene without replaying the whole journey.
if (import.meta.env.DEV && typeof window !== "undefined") Object.assign(window, { __j: { rig, setUI, getUI, setWorlds } });
