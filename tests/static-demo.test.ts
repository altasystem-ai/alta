// Lot DM (PLAN-V4 §6.3): the static demo answers the client's API in the page, from its own files, and writes nothing;
// its data are built from the demo state without running a program or making a request; the capture script is
// driven by options only (no human step), with a fixed seed and a timer labelled "non réel".
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";

// Any program started while the demo's data are built fails the test (vi.mock reaches the server modules too).
const spawned: string[] = [];
vi.mock("node:child_process", async importOriginal => {
  const real = await importOriginal<typeof import("node:child_process")>();
  const trap = (name: string) => (...args: unknown[]) => { spawned.push(`${name} ${String(args[0])}`); throw new Error(`${name} called`); };
  return { ...real, default: { ...real, execFile: trap("execFile"), spawn: trap("spawn"), spawnSync: trap("spawnSync"), exec: trap("exec") },
    execFile: trap("execFile"), spawn: trap("spawn"), spawnSync: trap("spawnSync"), exec: trap("exec") };
});

import { DATA, install, route } from "../client/features/static-demo/shim";
import * as feature from "../client/features/static-demo/index";
import { initFeatures } from "../client/app/registry";
const { CAPS, CSP, FIXED_CHECKS, HOST, MAP_CHECKS, gameData, withPolicy, worldData } = await import("../scripts/demo-build.mjs" as any);
const { CLOCK_START, RUN_LABEL, SEED, SHOTS, parseArgs, seedScript } = await import("../scripts/capture/capture.mjs" as any);

const ROOT = join(__dirname, "..");
const O = "https://demo.example";

describe("the shim: the API of the static demo, in the page", () => {
  it("reads come from the demo's own files; the save stays in the browser", () => {
    expect(route("GET", `${O}/api/world`, O)).toEqual({ kind: "file", file: DATA.world });
    expect(route("GET", `${O}/api/game`, O)).toEqual({ kind: "file", file: DATA.game });
    expect(route("GET", `${O}/api/system`, O)).toEqual({ kind: "file", file: DATA.system });
    // Deployed in a folder: the same.
    expect(route("GET", `${O}/try/api/game`, O)).toEqual({ kind: "file", file: DATA.game });
    expect(route("GET", `${O}/api/save`, O)).toMatchObject({ kind: "answer", status: 404 });
    expect(route("GET", `${O}/api/missions`, O)).toMatchObject({ kind: "answer", status: 404 });
    expect(route("GET", `${O}/assets/index.js`, O)).toEqual({ kind: "pass" });
  });

  it("every write is refused, every other origin too", () => {
    for (const p of ["/api/save", "/api/ask", "/api/missions", "/api/runs/run", "/api/quests/core.wake/run", "/api/store/install"])
      expect(route("POST", `${O}${p}`, O)).toMatchObject({ kind: "answer", status: 403 });
    expect(route("DELETE", `${O}/api/save`, O)).toMatchObject({ kind: "answer", status: 403 });
    expect(route("POST", `${O}/index.html`, O)).toMatchObject({ kind: "answer", status: 405 });
    expect(route("GET", "https://elsewhere.example/x.json", O)).toMatchObject({ kind: "answer", status: 403 });
    expect(route("GET", "http://127.0.0.1:8790/api/world", O)).toMatchObject({ kind: "answer", status: 403 });
  });

  it("only own files reach the network, each data file once", async () => {
    const asked: string[] = [];
    const win = { location: { origin: O }, fetch: (async (u: RequestInfo | URL) => { asked.push(String(u)); return new Response('{"ok":1}', { status: 200 }); }) as typeof fetch };
    const journal = install(win, `${O}/try/`);
    expect(await (await win.fetch("/try/api/world")).json()).toEqual({ ok: 1 });
    await win.fetch("/try/api/world");
    await win.fetch("api/game");
    expect((await win.fetch("/api/save")).status).toBe(404);
    expect((await win.fetch("/api/ask", { method: "POST", body: "{}" })).status).toBe(403);
    expect((await win.fetch("https://elsewhere.example/beacon")).status).toBe(403);
    await win.fetch(`${O}/try/assets/a.css`);
    expect(asked).toEqual([`${O}/try/demo-data/world.json`, `${O}/try/demo-data/game.json`, `${O}/try/assets/a.css`]);
    expect(journal.refused).toEqual(["POST https://demo.example/api/ask", "GET https://elsewhere.example/beacon"]);
  });

  it("a missing data file answers 503 and is asked again later", async () => {
    let n = 0;
    const win = { location: { origin: O }, fetch: (async () => new Response("", { status: n++ ? 200 : 404 })) as typeof fetch };
    install(win, `${O}/`);
    expect((await win.fetch("/api/game")).status).toBe(503);
    expect((await win.fetch("/api/game")).status).toBe(200);
  });

  it("outside the static build the feature does nothing", async () => {
    expect(feature.STATIC_DEMO).toBe(false);
    const app = { S: {}, bus: { on: () => () => {} }, T: (k: string) => k, ui: { el: () => { throw new Error("DOM touched"); } } } as any;
    expect(await initFeatures({ "../features/static-demo/index.ts": feature }, app)).toContain("static-demo");
  });
});

describe("demo-build: the data of the static demo", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("world: the demo state of content/", () => {
    const w = worldData();
    expect(w.demo).toBe(true);
    expect(w.map).toEqual(JSON.parse(readFileSync(join(ROOT, "content/demo/system-map.demo.json"), "utf8")));
  });

  it("game: every capability off, a fixed host, checks without a program or a request", async () => {
    const fetched: string[] = [];
    vi.stubGlobal("fetch", async (u: unknown) => { fetched.push(String(u)); throw new Error("network"); });
    const g = await gameData();
    expect(spawned).toEqual([]);
    expect(fetched).toEqual([]);
    expect(g.caps).toEqual({ ask: false, setup: false, install: false, forge: false, pay: false, repair: false });
    expect(Object.values(CAPS).some(Boolean)).toBe(false);
    expect(g.allowAsk).toBe(false);
    expect(g.controlUi).toBeNull();
    expect(g.identity).toEqual({ name: null });
    expect(g.host).toEqual(HOST);
    expect(g.game.branches.length).toBeGreaterThan(0);
    const bridges = JSON.parse(readFileSync(join(ROOT, "content/check-bridges.json"), "utf8"));
    expect(Object.keys(g.checks).length).toBeGreaterThan(0);
    for (const [key, r] of Object.entries<any>(g.checks)) {
      const c = JSON.parse(key), real = c.type === "script" ? bridges.script[c.name] : c;
      // Only the map decides, or a fixed answer that reads nothing; anything else never passes.
      if (real && FIXED_CHECKS[real.type]) { expect(r).toEqual(FIXED_CHECKS[real.type]); continue; }
      if (r.status === "pass") expect(MAP_CHECKS.has(real?.type)).toBe(true);
      if (real && !MAP_CHECKS.has(real.type)) expect(r).toEqual({ status: "fail", detail: `the online demo reads no machine (${real.type})` });
    }
    // The same sources give the same data.
    expect(JSON.stringify(await gameData())).toBe(JSON.stringify(g));
  });

  it("index.html gets a policy that keeps every request on the demo's origin", () => {
    const html = "<!doctype html><html><head><meta charset=\"utf-8\"></head><body></body></html>";
    const out = withPolicy(html);
    expect(out).toContain(`content="${CSP}"`);
    expect(CSP).toContain("connect-src 'self'");
    expect(CSP).toContain("default-src 'self'");
    expect(CSP).not.toMatch(/https?:/);
    expect(withPolicy(out)).toBe(out);
  });
});

describe("capture: a script, no human step", () => {
  it("options only: every shot by default, in English and French", () => {
    const o = parseArgs([]);
    expect(o.only).toEqual(SHOTS);
    expect(SHOTS).toEqual(["loop", "quest", "level", "tour", "universes", "run"]);
    expect(o.langs).toEqual(["en", "fr"]);
    expect(o.fps).toBe(30);
    expect(parseArgs(["--only", "quest,run", "--lang", "fr", "--no-encode"])).toMatchObject({ only: ["quest", "run"], langs: ["fr"], encode: false });
    expect(() => parseArgs(["--only", "selfie"])).toThrow(/unknown shot/);
  });

  it("a fixed seed and a fixed clock: the same random numbers at every run", () => {
    const draw = () => { const ctx = { Math: Object.create(Math) }; runInNewContext(seedScript(SEED), ctx); return [1, 2, 3, 4].map(() => ctx.Math.random()); };
    const a = draw();
    expect(draw()).toEqual(a);
    expect(new Set(a).size).toBe(4);
    for (const x of a) expect(x >= 0 && x < 1).toBe(true);
    expect(new Date(CLOCK_START).toISOString()).toBe("2026-12-01T09:00:00.000Z");
  });

  it("the full-run timer is labelled not real", () => {
    expect(RUN_LABEL.fr).toMatch(/^non réel/);
    expect(RUN_LABEL.en).toMatch(/^not real/);
    expect(RUN_LABEL.fr).toContain("H7");
  });
});
