import { describe, expect, it } from "vitest";
import { STOPS } from "@/journey/layout";
import { rig } from "@/journey/state";
import { buildJourney, ENTRY, marks, TRACK, zones } from "@/journey/timeline";

const eye = ENTRY / (ENTRY + TRACK);

describe("the journey", () => {
  it("moves towards the eye on the first scroll, and is through it by the end of the entry", () => {
    const all = buildJourney();
    all.progress(eye * 0.05);
    expect(rig.dolly).toBeGreaterThan(0.1);
    all.progress(eye);
    expect(rig.shatter).toBeCloseTo(1, 2);
    expect(rig.arrive).toBeCloseTo(1, 2);
  });
  it("has one ordered mark per stop, each inside its own zone", () => {
    buildJourney();
    expect(marks).toHaveLength(STOPS.length);
    expect([...marks].sort((a, b) => a - b)).toEqual(marks);
    marks.forEach((m, i) => { expect(m).toBeGreaterThanOrEqual(zones[i][0]); expect(m).toBeLessThanOrEqual(zones[i][1]); });
    zones.slice(1).forEach(([a], i) => expect(a).toBeGreaterThanOrEqual(zones[i][1]));
  });
  it("only ever walks forward, and faces each world at its mark", () => {
    const all = buildJourney();
    let z = Infinity;
    for (let t = marks[0]; t <= 1; t += 0.01) { all.progress(t); expect(rig.z).toBeLessThanOrEqual(z + 1e-3); z = rig.z; }
    STOPS.forEach((s, i) => { if (s.side) { all.progress(marks[i]); expect(Math.sign(rig.lx)).toBe(s.side); expect(Math.abs(rig.z - s.z)).toBeLessThan(3); } });
  });
  it("comes back the way it went", () => {
    const all = buildJourney();
    all.progress(0.4);
    const there = { ...rig };
    all.progress(0.9).progress(0.4);
    for (const k of ["x", "z", "lx", "split", "shatter"] as const) expect(rig[k]).toBeCloseTo(there[k], 3);
    all.progress(0);
    expect(rig.dolly).toBeCloseTo(0, 3);
  });
});
