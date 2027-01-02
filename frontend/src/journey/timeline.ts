import gsap from "gsap";
import { BRAIN, STOPS } from "./layout";
import { rig } from "./state";

/** How much scrolling each half takes, in hundredths of the viewport height. */
export const ENTRY = 150;
export const TRACK = 720;

/** Entry: opening to glass brain. */
export function buildEntry() {
  const tl = gsap.timeline({ defaults: { ease: "none" } });
  // Starts at full speed on purpose. An ease-in here would read as lag.
  tl.fromTo(rig, { dolly: 0 }, { dolly: 1, duration: 1.55, ease: "power1.out" }, 0)
    .fromTo(rig, { iris: 0 }, { iris: 1, duration: 1.3, ease: "power2.inOut" }, 1.0)
    .fromTo(rig, { crack: 0 }, { crack: 1, duration: 0.75, ease: "power2.out" }, 2.1)
    .fromTo(rig, { shatter: 0 }, { shatter: 1, duration: 1.9, ease: "power1.in" }, 2.7)
    .fromTo(rig, { arrive: 0 }, { arrive: 1, duration: 1.7, ease: "power2.out" }, 2.75)
    .fromTo(rig, { z: 4 }, { z: -1.9, duration: 1.95, ease: "power2.inOut" }, 2.75);
  return tl;
}

/** Where each stop is centred, and the stretch that counts as being there. 0 to 1 over the whole journey. */
export const marks: number[] = [];
export const zones: [number, number][] = [];

/** Everything after the brain is revealed. Scrubbed by scroll. */
export function buildTrack() {
  const tl = gsap.timeline({ defaults: { ease: "none" } });
  const look = (o: Partial<typeof rig>, duration: number, at: number | string, ease = "sine.inOut") =>
    tl.to(rig, { ...o, duration, ease }, at);

  // The mind comes apart, and the way through is between its layers.
  tl.fromTo(rig, { split: 0, heat: 0 }, { split: 0.6, heat: 1, duration: 2.6, ease: "power2.inOut" }, 0);
  // Held there long enough to read, then opened the rest of the way as you go through.
  tl.to(rig, { split: 1, duration: 1.7, ease: "power2.inOut" }, 3.5);
  tl.fromTo(rig, { x: 0, y: 0, z: -1.9, lx: 0, ly: 0, lz: BRAIN.z }, { z: -0.7, duration: 2.6, ease: "sine.inOut", immediateRender: false }, 0);
  const raw = [2.7];
  const spans: [number, number][] = [[0.9, 3.6]];
  look({ z: -13.2, lz: -22 }, 3.4, 3.7, "power1.in");

  let t = 7.1;
  const projects = STOPS.filter((s) => s.side !== 0);
  for (const s of projects) {
    const near = s.z + 2.5;
    look({ x: -s.side * 1.0, z: near, lx: s.side * 6.2, ly: -0.55, lz: s.z - 0.5 }, 3, t);
    t += 3;
    raw.push(t + 0.7);
    spans.push([t - 0.8, t + 1.9]);
    // Linger. Scrolling here barely moves you, which is the point.
    look({ z: near - 0.7, lx: s.side * 6.2, lz: s.z - 0.35 }, 1.5, t, "none");
    t += 1.5;
    look({ x: 0, z: s.z - 2.6, lx: 0, ly: 0, lz: s.z - 15 }, 1.7, t);
    t += 1.7;
  }
  look({ z: -71.6, lz: -90, ly: 0.1 }, 1.8, t);
  tl.fromTo(rig, { exit: 0 }, { exit: 1, duration: 1.8, ease: "power2.in" }, t);
  t += 1.8;
  raw.push(t);
  spans.push([t - 0.5, 99]);
  tl.to({}, { duration: 0.4 });
  const at = (v: number) => (ENTRY + (Math.min(v, tl.duration()) / tl.duration()) * TRACK) / (ENTRY + TRACK);
  marks.splice(0, marks.length, ...raw.map(at));
  zones.splice(0, zones.length, ...spans.map(([a, b]) => [at(a), at(b)] as [number, number]));
  return tl;
}

/** The whole way in, as one line the scrollbar can hold. */
export function buildJourney() {
  const entry = buildEntry(), track = buildTrack();
  entry.duration(ENTRY);
  track.duration(TRACK);
  const all = gsap.timeline({ paused: true });
  all.add(entry, 0).add(track, ENTRY);
  all.progress(1e-5); // settles every starting value
  return all;
}
