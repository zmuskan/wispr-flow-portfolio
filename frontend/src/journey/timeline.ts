import gsap from "gsap";
import { BRAIN, STOPS } from "./layout";
import { rig } from "./state";

/**
 * Entry: opening to glass brain. Plays by itself the moment someone shows intent,
 * and plays faster if they keep scrolling.
 */
export function buildEntry() {
  const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  // Starts at full speed on purpose. An ease-in here would read as lag.
  tl.to(rig, { dolly: 1, duration: 1.55, ease: "power1.out" }, 0)
    .to(rig, { iris: 1, duration: 1.3, ease: "power2.inOut" }, 1.0)
    .to(rig, { crack: 1, duration: 0.75, ease: "power2.out" }, 2.1)
    .to(rig, { shatter: 1, duration: 1.9, ease: "power1.in" }, 2.7)
    .to(rig, { arrive: 1, duration: 1.7, ease: "power2.out" }, 2.75)
    .fromTo(rig, { ez: 4 }, { ez: -1.9, duration: 1.95, ease: "power2.inOut" }, 2.75);
  return tl;
}

/** Track positions, 0 to 1, where each stop is centred. Filled in by buildTrack. */
export const marks: number[] = [];

/** Everything after the brain is revealed. Scrubbed by scroll. */
export function buildTrack() {
  const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  const look = (o: Partial<typeof rig>, duration: number, at: number | string, ease = "sine.inOut") =>
    tl.to(rig, { ...o, duration, ease }, at);

  // The mind comes apart, and the way through is between its layers.
  tl.fromTo(rig, { split: 0, heat: 0 }, { split: 0.6, heat: 1, duration: 2.6, ease: "power2.inOut" }, 0);
  // Held there long enough to read, then opened the rest of the way as you go through.
  tl.to(rig, { split: 1, duration: 1.7, ease: "power2.inOut" }, 3.5);
  tl.fromTo(rig, { x: 0, y: 0, z: -1.9, lx: 0, ly: 0, lz: BRAIN.z }, { z: -0.7, duration: 2.6, ease: "sine.inOut", immediateRender: false }, 0);
  const raw = [2.7];
  look({ z: -13.2, lz: -22 }, 3.4, 3.7, "power1.in");

  let t = 7.1;
  const projects = STOPS.filter((s) => s.side !== 0);
  for (const s of projects) {
    const near = s.z + 2.5;
    look({ x: -s.side * 1.0, z: near, lx: s.side * 6.2, ly: -0.55, lz: s.z - 0.5 }, 3, t);
    t += 3;
    raw.push(t + 0.7);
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
  tl.to({}, { duration: 0.4 });
  marks.splice(0, marks.length, ...raw.map((r) => r / tl.duration()));
  return tl;
}
