import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOCALITIES } from "@/data/bengaluru";
import { LAYERS, LIFE } from "@/data/profile";
import { PROJECTS } from "@/data/projects";
import { FILTERS, LISTING, REQUIREMENTS } from "@/data/worlds";

const onDisk = (src: string) => existsSync(`public${src}`);

describe("projects", () => {
  it("stand in the intended order, alternating sides", () => {
    expect(PROJECTS.map((p) => [p.name, p.side])).toEqual([["NIVAAS", "left"], ["ANSME", "right"], ["SPECORA", "left"], ["KAL-KAR", "right"]]);
  });
  it.each(PROJECTS)("$name has every part of a technical page", (p) => {
    for (const list of [p.problem, p.solution, p.flow, p.decisions, p.stack, p.results, p.limits, p.shots]) expect(list.length).toBeGreaterThan(0);
    expect(p.repo).toMatch(/^https:\/\/github\.com\/zmuskan\//);
    expect(p.resultsSource.href).toMatch(/^https:\/\/github\.com\/zmuskan\//);
  });
  it("only point at media that exists", () => {
    for (const p of PROJECTS) for (const src of [...p.shots.map((s) => s.src), ...(p.video ? [p.video.src] : [])]) expect(onDisk(src), src).toBe(true);
    for (const l of LIFE) expect(onDisk(l.src), l.src).toBe(true);
  });
  it("give every picture a description", () => {
    for (const s of [...PROJECTS.flatMap((p) => p.shots), ...LIFE]) expect(s.alt.length).toBeGreaterThan(10);
  });
});

describe("world data", () => {
  it("has six layers in the mind", () => expect(LAYERS).toHaveLength(6));
  it("narrows SPECORA's catalogue from 500 to 36", () => {
    const n = FILTERS.map((f) => f.left);
    expect([n[0], n[n.length - 1]]).toEqual([500, 36]);
    expect([...n].sort((a, b) => b - a)).toEqual(n);
  });
  it("only quotes lines that are on the listing", () => {
    for (const r of REQUIREMENTS) {
      if (r.line < 0) expect(r.status).toBe("Unknown");
      else expect(LISTING.lines[r.line].replace(/\s{3,}/, ": ")).toContain(r.quote);
    }
  });
  it("places localities on the plate with sane figures", () => {
    expect(LOCALITIES.length).toBeGreaterThan(80);
    for (const l of LOCALITIES) { expect(l.rent).toBeGreaterThan(1000); expect(l.listings).toBeGreaterThan(0); }
  });
});
