import fs from "fs";
import path from "path";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { computeVerdict } from "@/lib/verdict";
import { parseHash } from "@/lib/route";
import { LINKS, SCENES, STORY } from "@/data/content";
import { MEDIA } from "@/data/media";
import { BENCH, PROCESS, PROJECTS, STAGES } from "@/data/projects";
import { LEVELS, REPOS, TOOL_GROUPS } from "@/data/tools";
import App from "@/App";

const PUBLIC = path.join(__dirname, "..", "public");
const strings = (v) => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);

describe("verdict rules, against ANSME's own expectations", () => {
  const good = { price: 90000, budget: 100000, rating: 4.8, reviews: null, met: 0, notMet: 0 };
  test("a well-rated product inside the budget is worth it", () => {
    const r = computeVerdict({ ...good, reviews: 1240 });
    expect(r.verdict).toBe("Worth it");
    expect(r.capped).toBe(false);
  });
  test("one broken must-have can never be worth it", () => {
    const r = computeVerdict({ ...good, reviews: 1240, met: 2, notMet: 1 });
    expect(r.score).toBe(7.9);
    expect(r.verdict).toBe("Consider");
  });
  test("breaking as many must-haves as it meets is a skip", () => {
    expect(computeVerdict({ ...good, reviews: 1240, met: 1, notMet: 1 })).toMatchObject({ score: 5.9, verdict: "Skip" });
  });
  test("a missing rating is left out, not guessed", () => {
    const r = computeVerdict({ ...good, rating: null });
    expect(r.parts.rating).toBeUndefined();
    expect(r.verdict).not.toBe("Worth it");
  });
  test("over budget is held back", () => {
    expect(computeVerdict({ ...good, price: 150000, reviews: 1240 }).verdict).not.toBe("Worth it");
  });
});

describe("content", () => {
  test("every local picture, video and poster exists", () => {
    const files = strings([MEDIA, PROJECTS, LINKS]).filter((s) => s.startsWith("/"));
    expect(files.length).toBeGreaterThan(40);
    expect(files.filter((f) => !fs.existsSync(path.join(PUBLIC, f)))).toEqual([]);
  });
  test("every external link is a real https address", () => {
    const urls = strings([LINKS, STORY, PROJECTS, BENCH, REPOS]).filter((s) => /^https?:/.test(s));
    urls.forEach((u) => expect(new URL(u).protocol).toBe("https:"));
    expect(LINKS.email).toMatch(/^[^@\s]+@[^@\s]+$/);
  });
  test("every tool has a level; every level above learning and familiar has proof", () => {
    const tools = TOOL_GROUPS.flatMap((g) => g.tools);
    tools.forEach((t) => {
      expect(LEVELS[t.level]).toBeDefined();
      Object.keys(t.proof).forEach((r) => expect(REPOS[r]).toBeDefined());
    });
    // Netlify is proved by this repository, which is not one of the board's projects.
    const unproven = tools.filter((t) => ["built", "used"].includes(t.level) && !Object.keys(t.proof).length && t.id !== "netlify").map((t) => t.id);
    expect(unproven).toEqual([]);
  });
  test("each process story covers all seven stages", () => {
    Object.values(PROCESS).forEach((p) => expect(p.steps).toHaveLength(STAGES.length));
  });
});

describe("routes", () => {
  test("hashes resolve to scenes and case studies, unknown ones to home", () => {
    SCENES.forEach((s, i) => expect(parseHash(`#${s.id}`).index).toBe(i));
    expect(parseHash("#projects/ansme")).toMatchObject({ index: 4, detail: "ansme" });
    expect(parseHash("#nope").index).toBe(0);
  });

  describe("rendering", () => {
    let host, root;
    beforeEach(() => {
      global.IS_REACT_ACT_ENVIRONMENT = true;
      const Observer = class { observe() {} unobserve() {} disconnect() {} };
      Object.assign(window, { IntersectionObserver: Observer, ResizeObserver: Observer });
      window.matchMedia = (q) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
      window.HTMLMediaElement.prototype.play = () => Promise.resolve();
      window.HTMLMediaElement.prototype.pause = () => {};
      window.HTMLElement.prototype.scrollTo = () => {};
      window.HTMLCanvasElement.prototype.getContext = () => null;
      host = document.body.appendChild(document.createElement("div"));
      root = createRoot(host);
    });
    afterEach(async () => {
      await act(async () => root.unmount());
      host.remove();
    });

    const open = async (hash) => {
      window.location.hash = hash;
      await act(async () => root.render(<App />));
      // Scenes after the first are loaded on demand.
      for (let i = 0; i < 50 && document.querySelector(".scene-wait"); i += 1) await act(async () => new Promise((r) => setTimeout(r, 20)));
    };
    test.each(SCENES.map((s) => s.id))("%s renders with one main heading", async (id) => {
      await open(id);
      const scene = document.querySelector(`[data-testid="scene-${id}"]`);
      expect(scene).not.toBeNull();
      expect(scene.querySelectorAll("h1, h2")).toHaveLength(1);
      expect(scene.textContent).not.toContain("came unstuck");
      expect(document.querySelector(".nav-row [aria-current=page]").textContent).toBe(SCENES.find((s) => s.id === id).label);
    });
    test.each(PROJECTS.map((p) => p.id))("the %s case study opens from its address", async (id) => {
      await open(`projects/${id}`);
      const p = PROJECTS.find((x) => x.id === id);
      const sheet = document.querySelector('[data-testid="case-study"]');
      expect(sheet.textContent).toContain(p.problem);
      p.limits.forEach((l) => expect(sheet.textContent).toContain(l));
    });
  });
});
