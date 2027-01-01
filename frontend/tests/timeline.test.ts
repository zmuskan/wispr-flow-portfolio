import { describe, expect, it } from "vitest";
import { STOPS } from "@/journey/layout";
import { rig } from "@/journey/state";
import { buildEntry, buildTrack, marks } from "@/journey/timeline";

describe("the journey", () => {
  it("gets through the eye in under five seconds and responds on the first frame", () => {
    const tl = buildEntry();
    expect(tl.duration()).toBeLessThan(5);
    tl.time(0.05);
    expect(rig.dolly).toBeGreaterThan(0.03);
    tl.time(tl.duration());
    expect([rig.shatter, rig.arrive]).toEqual([1, 1]);
  });
  it("has one ordered mark per stop", () => {
    buildTrack();
    expect(marks).toHaveLength(STOPS.length);
    expect([...marks].sort((a, b) => a - b)).toEqual(marks);
    expect(marks[marks.length - 1]).toBeLessThanOrEqual(1);
  });
  it("never walks backwards once past the mind, and faces each world at its mark", () => {
    const tl = buildTrack();
    let z = Infinity;
    for (let t = marks[0]; t <= 1; t += 0.01) { tl.progress(t); expect(rig.z).toBeLessThanOrEqual(z + 1e-3); z = rig.z; }
    STOPS.forEach((s, i) => { if (s.side) { tl.progress(marks[i]); expect(Math.sign(rig.lx)).toBe(s.side); expect(Math.abs(rig.z - s.z)).toBeLessThan(3); } });
  });
});
