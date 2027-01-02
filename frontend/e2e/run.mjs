// Walks the built site in Chromium. Usage: npm run build && npm run e2e   (BASE=http://… to test another address)
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? "/opt/node22/lib/node_modules/")("playwright")); }

const BASE = process.env.BASE ?? "http://localhost:4173";
const server = process.env.BASE ? null : spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--port", "4173", "--strictPort"], { stdio: "ignore" });
for (let i = 0; i < 40; i++) { try { await fetch(BASE); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let failed = 0;
const ok = (name, pass, extra = "") => { if (!pass) failed++; console.log(`${pass ? "ok  " : "FAIL"} ${name}${extra ? `  (${extra})` : ""}`); };
async function open(path, options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 600 }, ...options });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") page.errors.push(m.text()); });
  await page.goto(BASE + path);
  return page;
}
const phase = (p, v, t = 45000) => p.waitForFunction((v) => document.querySelector(".journey")?.dataset.phase === v, v, { timeout: t });
const text = (p, s) => p.locator(s).innerText();
const done = async (name, p) => { ok(`${name}: no page errors`, p.errors.length === 0, p.errors.slice(0, 2).join(" | ").slice(0, 300)); await p.context().close(); };
const safely = (name, fn) => fn().catch((e) => ok(name, false, e.message.split("\n")[0]));

const tasks = {
  async journey() {
    const p = await open("/?q=low");
    await phase(p, "idle");
    await p.waitForSelector(".cue");
    const words = (await text(p, ".opening")).toLowerCase();
    ok("opening says developer and carries the creed", words.includes("developer") && words.includes("somewhere between curiosity and chaos"));
    await p.waitForTimeout(1500);
    await p.mouse.move(480, 300);
    const t = Date.now();
    await p.mouse.wheel(0, 100);
    await phase(p, "entering", 4000);
    ok("the first notch of the wheel starts the eye", true, `${Date.now() - t} ms, software rendering`);
    await phase(p, "open");
    ok("stopping halfway still gets you through", true);
    // nothing but the wheel, all the way down
    const seen = [];
    for (let i = 0; i < 90 && seen.length < 4; i++) {
      await p.mouse.wheel(0, 100);
      await p.waitForTimeout(160);
      const n = await p.evaluate(() => document.querySelector(".plaque h2")?.textContent);
      if (n && !seen.includes(n)) seen.push(n);
    }
    ok("the wheel alone passes all four projects in order", seen.join() === "NIVAAS,ANSME,SPECORA,KAL-KAR", seen.join());
    let back = "";
    for (let i = 0; i < 40 && back !== "SPECORA"; i++) {
      await p.mouse.wheel(0, -100);
      await p.waitForTimeout(160);
      back = (await p.evaluate(() => document.querySelector(".plaque h2")?.textContent)) ?? "";
    }
    ok("scrolling up goes back a project", back === "SPECORA");
    await p.mouse.wheel(0, 9000);
    await p.waitForFunction(() => document.querySelector("#portfolio").getBoundingClientRect().top < 300, null, { timeout: 15000 });
    ok("the hall leads out to the portfolio", true);
    await p.locator(".sitenav nav a", { hasText: "Home" }).click();
    await phase(p, "idle");
    ok("Home returns to the opening", true);
    await done("journey", p);
  },
  async worlds() {
    const p = await open("/?q=low");
    await phase(p, "idle");
    await p.waitForTimeout(1500);
    for (const [i, name] of [[1, "NIVAAS"], [2, "ANSME"], [3, "SPECORA"], [4, "KAL-KAR"]]) {
      await p.evaluate((i) => document.querySelectorAll(".stops button")[i].click(), i);
      await p.waitForFunction((n) => document.querySelector(".plaque h2")?.textContent === n, name, { timeout: 30000 });
      ok(`${name}: its mark is at the door`, await p.locator(".plaque header").evaluate((h) => h.children.length > 1 && [...h.querySelectorAll("img")].every((m) => m.complete && m.naturalWidth > 0)));
      await p.waitForTimeout(3500);
      if (name === "SPECORA") await p.mouse.click(400, 200); // the room itself is a door too
      else await p.locator(".enter").click();
      await p.waitForSelector(".world", { timeout: 15000 });
      const before = await text(p, ".readout");
      await p.locator(name === "ANSME" ? ".asks button >> nth=4" : name === "NIVAAS" ? ".controls button >> nth=1" : ".controls button >> nth=0").click();
      await p.waitForFunction((b) => document.querySelector(".readout").innerText !== b, before, { timeout: 5000 });
      ok(`${name}: enter, and the world answers`, true, (await text(p, ".readout")).replace("\n", ": "));
      if (name === "KAL-KAR") {
        await p.locator(".world-exits a").first().click();
        await p.waitForSelector("[role=dialog]");
        ok("dossier opens over the journey with focus inside", await p.evaluate(() => document.activeElement.closest("[role=dialog]") !== null));
        await p.keyboard.press("Shift+Tab");
        ok("focus stays in the dialog", await p.evaluate(() => document.activeElement.closest("[role=dialog]") !== null));
        await p.keyboard.press("Escape");
        await p.waitForSelector("[role=dialog]", { state: "detached" });
        ok("Escape closes it, back inside the same world", await p.locator(".world").isVisible());
      }
      if (name === "ANSME") { await p.mouse.move(700, 200); await p.mouse.wheel(0, 200); } else await p.keyboard.press("Escape");
      await p.waitForSelector(".world", { state: "detached", timeout: 20000 });
      if (name === "ANSME") ok("scrolling on walks out of a world", true);
    }
    await done("worlds", p);
  },
  async keyboard() {
    const p = await open("/?q=low");
    await phase(p, "idle");
    await p.waitForTimeout(800);
    await p.keyboard.press("Tab");
    ok("first Tab lands in the main menu", await p.evaluate(() => document.activeElement.closest(".sitenav nav") !== null));
    await p.evaluate(() => document.activeElement.blur());
    await p.keyboard.press("ArrowDown");
    await phase(p, "open");
    ok("arrow key enters the eye", true);
    await p.waitForTimeout(3000);
    await p.keyboard.press("ArrowDown");
    await p.waitForSelector(".plaque", { timeout: 30000 });
    await p.waitForTimeout(2500);
    await p.keyboard.press("Enter");
    await p.waitForSelector(".world");
    ok("Enter goes into the project", true);
    await p.keyboard.press("Escape");
    await p.waitForSelector(".world", { state: "detached", timeout: 20000 });
    for (let i = 0; i < 3 && (await p.evaluate(() => scrollY)) > 5; i++) { await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press("ArrowUp"); await p.waitForTimeout(4500); }
    await phase(p, "idle");
    ok("arrow up comes all the way back", true);
    for (const [label, id] of [["Projects", "work"], ["About", "about"], ["Contact", "contact"]]) {
      await p.locator(".sitenav nav a", { hasText: label }).click();
      await p.waitForFunction((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.top < innerHeight * 0.75 && r.bottom > 60; }, id, { timeout: 8000 });
      ok(`menu: ${label}`, true);
    }
    ok("menu: Résumé opens the PDF link", /^https?:/.test(await p.locator(".sitenav nav a", { hasText: "Résumé" }).getAttribute("href")));
    await done("keyboard", p);
  },
  async phone() {
    const p = await open("/?q=low", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await phase(p, "idle");
    await p.waitForTimeout(1200);
    const cdp = await p.context().newCDPSession(p);
    const touch = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: y ? [{ x: 200, y }] : [] });
    await touch("touchStart", 600);
    for (const y of [580, 540, 490, 430, 370]) { await touch("touchMove", y); await p.waitForTimeout(30); }
    await touch("touchEnd");
    await phase(p, "open");
    ok("a swipe up enters the eye", true);
    await p.evaluate(() => document.querySelectorAll(".stops button")[2].click());
    await p.waitForSelector(".plaque", { timeout: 30000 });
    await p.waitForTimeout(2500);
    await p.locator(".enter").tap();
    await p.waitForSelector(".world");
    await p.waitForTimeout(1500);
    const box = await p.locator(".world").boundingBox();
    ok("world panel fits a phone", box.y > 0 && box.y + box.height <= 845 && box.x + box.width <= 391);
    const nav = await p.locator(".sitenav nav a:visible").evaluateAll((a) => a.map((e) => e.getBoundingClientRect()).every((r) => r.left >= 0 && r.right <= innerWidth));
    ok("the whole menu fits a phone", nav);
    await done("phone", p);
  },
  async plain() {
    for (const [name, path, o] of [["reduced motion", "/", { reducedMotion: "reduce" }], ["no WebGL", "/?nowebgl", {}]]) {
      const p = await open(path, o);
      await p.waitForSelector(".still h1");
      ok(`${name}: still version, no canvas`, (await p.locator("canvas").count()) === 0 && (await p.locator("#work").count()) === 1);
      await done(name, p);
    }
    for (const size of [{ width: 360, height: 740 }, { width: 820, height: 1180 }, { width: 1440, height: 900 }]) {
      for (const path of ["/portfolio", "/projects/nivaas", "/projects/ansme", "/projects/specora", "/projects/kal-kar"]) {
        const p = await open(path, { viewport: size });
        await p.waitForSelector("h1");
        await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 25)); } });
        await p.waitForLoadState("networkidle");
        const bad = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src), h1: document.querySelectorAll("h1").length }));
        ok(`${path} at ${size.width}px`, bad.over <= 0 && !bad.broken.length && bad.h1 === 1 && !p.errors.length, bad.over > 0 || bad.broken.length || p.errors.length ? JSON.stringify([bad, p.errors]) : "");
        await p.context().close();
      }
    }
    const p = await open("/projects/nothing-here");
    await p.waitForSelector(".about");
    ok("unknown project falls back to the portfolio", true);
    await p.context().close();
  },
};
const only = process.argv.slice(2).filter((a) => a in tasks);
await Promise.all((only.length ? only : Object.keys(tasks)).map((k) => safely(k, tasks[k])));
await browser.close();
server?.kill();
console.log(failed ? `\n${failed} failed` : "\nall passed");
process.exit(failed ? 1 : 0);
