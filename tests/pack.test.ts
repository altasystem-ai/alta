// Lot W, the world creator: reference packs, broken packs each refused for its reason, the parametric renderer on
// every kind and state, the forge (offline and with a fake Claude API), the store of forged worlds, and the server
// routes (403 without --allow-forge, the key in no response). No test calls the network or reads the real home.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validate } from "../packages/sdk/src/index";
import { assemblePack, type UniversePack } from "../packages/sdk/src/world/index";
import { ENTITY_KINDS, AGENT_ROLES, type Entity, type EntityState } from "../core/worldmodel/types";
import { GLYPH_SHAPES, GROUND_STYLES, LINK_STYLES, PARTICLES, universeFromPack, type ArtDirection } from "../core/universe/pack";
import { checkUniverse, type Palette } from "../core/universe/contract";
import { layout } from "../core/layout/layout";
import { normalize } from "../core/worldmodel/normalize";
import { parametricRenderer, resolveFill, stateLook } from "../universes/_kit/parametric";
import { repoEnv, checkForged, type ForgeEnv } from "../tools/forge/src/check";
import { forge, packFiles, cleanDescription } from "../tools/forge/src/forge";
import { fakeSpec } from "../tools/forge/src/fake";
import { normalizeSpec, AXES } from "../tools/forge/src/spec";
import { askClaude, requestBody, MODEL, API_URL, ForgeApiError } from "../tools/forge/src/claude";
import { createStore } from "../tools/forge/src/store";
import { startServer, type Running } from "./helpers/server";

const FIX = join(__dirname, "fixtures", "packs");
const readFolder = (dir: string) => assemblePack(name => (existsSync(join(dir, name)) ? JSON.parse(readFileSync(join(dir, name), "utf8")) : undefined));
const REFS = ["ref-tide", "ref-neon"];
const STATES: EntityState[] = ["running", "building", "degraded", "incomplete", "paused", "dormant", "archived", "available", "declared", "unknown", "ok", "error", "disabled", "absent"];

let env: ForgeEnv;
beforeAll(async () => { env = await repoEnv(); }, 60_000);

// ---------------------------------------------------------------- packs

describe("universe packs: references and refusals (SDK check)", () => {
  it.each(REFS)("the reference pack %s is valid, with its guide variants", ref => {
    const dir = join(FIX, ref);
    const pack = readFolder(dir);
    const r = validate(pack, { game: env.game, neutralTokens: env.neutralTokens, otherNames: env.otherNames, denylist: env.denylist }, "universe");
    expect(r.problems.map(p => p.message)).toEqual([]);
    const variants = Object.fromEntries(readdirSync(dir).filter(f => /^onboarding\.[a-z]+\.json$/.test(f)).map(f => [f.split(".")[1], JSON.parse(readFileSync(join(dir, f), "utf8"))]));
    expect(Object.keys(variants).length).toBeGreaterThan(1);
    expect(checkForged(pack, variants, env).ok).toBe(true);
    // Only data: every file of the folder is JSON.
    const all = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? all(join(d, e.name)) : [e.name]);
    expect(all(dir).every(f => f.endsWith(".json"))).toBe(true);
  });

  const broken = readdirSync(join(FIX, "broken")).filter(f => f.endsWith(".json")).sort();
  it("ten broken packs at least", () => expect(broken.length).toBeGreaterThanOrEqual(10));
  it.each(broken)("broken/%s is refused for its reason", f => {
    const c = JSON.parse(readFileSync(join(FIX, "broken", f), "utf8"));
    const pack: any = readFolder(join(FIX, c.base));
    const walk = (path: string) => { const keys = path.split("."); const last = keys.pop()!; let o = pack; for (const k of keys) o = o[k]; return { o, last }; };
    for (const [path, v] of Object.entries(c.set ?? {})) { const { o, last } = walk(path); o[last] = v; }
    for (const path of c.unset ?? []) { const { o, last } = walk(path); delete o[last]; }
    for (const [path, [s, n]] of Object.entries(c.repeat ?? {}) as [string, [string, number]][]) { const { o, last } = walk(path); o[last] = s.repeat(n); }
    const r = validate(pack, { game: env.game, neutralTokens: env.neutralTokens, otherNames: env.otherNames, denylist: env.denylist }, "universe");
    expect(r.ok).toBe(false);
    expect(r.problems.map(p => p.message).join("\n")).toContain(c.reason);
  });
});

// ---------------------------------------------------------------- renderer

/** A 2D context that records nothing but refuses non-finite numbers. */
function fakeCtx() {
  const bad: string[] = [];
  const gradient = { addColorStop: (o: number) => { if (!Number.isFinite(o) || o < 0 || o > 1) bad.push(`stop ${o}`); } };
  const calls = { n: 0 };
  const ctx = new Proxy({} as any, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === "createRadialGradient" || k === "createLinearGradient") return (...a: number[]) => { if (a.some(x => !Number.isFinite(x))) bad.push(`${String(k)} ${a}`); return gradient; };
      return (...a: unknown[]) => { calls.n++; if (a.some(x => typeof x === "number" && !Number.isFinite(x))) bad.push(`${String(k)} ${a.join(",")}`); };
    },
    set(t, k, v) { if (typeof v === "number" && !Number.isFinite(v)) bad.push(`${String(k)}=${v}`); t[k] = v; return true; },
  });
  return { ctx, bad, calls };
}

const demo = normalize(JSON.parse(readFileSync(join(__dirname, "..", "content", "demo", "system-map.demo.json"), "utf8")), { demo: true });

describe("the parametric renderer", () => {
  const packs = [...REFS.map(r => readFolder(join(FIX, r))), readFolder(join(__dirname, "..", "examples", "universe"))];
  it.each(packs.map(p => [p.manifest.id, p] as const))("%s: draws every kind in every state, links, ground, avatar, light", (_id, pack) => {
    const { ctx, bad, calls } = fakeCtx();
    const R = parametricRenderer(pack.art);
    const d = { ctx, t: 3.7, palette: pack.palette };
    const cam = { x: 0, y: 0, w: 1400, h: 860, zoom: 1 };
    for (const kind of ENTITY_KINDS) for (const state of STATES) for (const enabled of [true, false]) {
      const e: Entity = { id: `${kind}-${state}`, kind, name: kind, state, prov: "measured", src: null, enabled, ...(kind === "agent" || kind === "core" ? { role: kind === "core" ? "daemon" : "operator" } : {}) };
      R.entity(d, { e, x: 10, y: 20, r: 30 }, state === "ok", 0.5);
      R.entity(d, { e, x: -10, y: -20, r: 30 }, false, 0);
    }
    for (const role of AGENT_ROLES) R.entity(d, { e: { id: role, kind: "agent", name: role, state: "running", prov: "measured", src: null, role }, x: 0, y: 0, r: 30 }, false, 0);
    const a = { e: { id: "a", kind: "module", name: "a", state: "running", prov: "measured", src: null } as Entity, x: 0, y: 0, r: 10 };
    const b = { e: { id: "b", kind: "automation", name: "b", state: "available", prov: "measured", src: null } as Entity, x: 200, y: 50, r: 10 };
    for (const k of ["flow", "cycle", "control"] as const) { R.link(d, a, b, k); R.link(d, a, { ...b, e: { ...b.e, state: "running" } }, k); }
    const lay = layout(demo);
    R.background(d, cam, lay, demo);
    R.avatar(d, 0, 0, 1, true); R.avatar(d, 0, 0, 0, false);
    R.foreground?.(d, cam, lay);
    expect(bad).toEqual([]);
    expect(calls.n).toBeGreaterThan(500);
  });

  it("draws every shape, ground, particle and link style the standard allows", () => {
    const base = readFolder(join(FIX, "ref-neon")).art;
    const { ctx, bad } = fakeCtx();
    const lay = layout(demo);
    const palette = readFolder(join(FIX, "ref-neon")).palette;
    for (const style of GROUND_STYLES) for (const shape of PARTICLES) for (const ls of LINK_STYLES) {
      const art: ArtDirection = { ...base, ground: { style, colors: ["bg", "#123456", "accent"], particles: { shape, count: 50, drift: [3, -2], twinkle: true } }, links: { flow: { style: ls, width: 2, color: "line" }, cycle: { style: ls, width: 1, color: "muted" }, control: { style: ls, width: 3, color: "#ff00aa" } } };
      const R = parametricRenderer(art);
      R.background({ ctx, t: 1, palette }, { x: 100, y: -50, w: 1200, h: 800, zoom: 1 }, lay, demo);
      R.link({ ctx, t: 1, palette }, { e: lay.placed[0].e, x: 0, y: 0, r: 1 }, { e: lay.placed[1].e, x: 90, y: 40, r: 1 }, "control");
    }
    for (const shape of GLYPH_SHAPES) {
      const art: ArtDirection = { ...base, core: { shape, size: 60, fill: "accent", stroke: "ink", sides: 7, glow: 1, spin: 1, wobble: -1, layers: [{ shape, size: 20, fill: "#ffffff" }] } };
      parametricRenderer(art).entity({ ctx, t: 2, palette }, { e: lay.placed.find(p => p.e.kind === "core")!.e, x: 0, y: 0, r: 40 }, true, 0.3);
    }
    expect(bad).toEqual([]);
  });

  it("every state has a look; fills resolve to colours", () => {
    for (const s of STATES) expect(stateLook(s).alpha).toBeGreaterThan(0);
    const p = readFolder(join(FIX, "ref-tide")).palette as Palette;
    expect(resolveFill("accent", p)).toBe(p.accent);
    expect(resolveFill("#abcdef", p)).toBe("#abcdef");
    expect(resolveFill("nope" as any, p)).toBe(p.accent);
  });

  it("a pack becomes a universe that holds the contract", () => {
    for (const r of REFS) expect(checkUniverse(universeFromPack(readFolder(join(FIX, r)), parametricRenderer))).toEqual([]);
  });
});

// ---------------------------------------------------------------- the forge

describe("the forge", () => {
  it("two descriptions give two different, complete and valid worlds (offline)", async () => {
    const a = await forge("A floating city above the clouds, with kites that carry messages", { env, source: "fake", axes: ["play"] });
    const b = await forge("Une forêt profonde, de la mousse et des lucioles", { env, source: "fake", axes: [...AXES] });
    for (const r of [a, b]) {
      expect(r.check.problems.map(p => p.message)).toEqual([]);
      expect(r.pack.onboarding).toBeTruthy();
      expect(Object.keys((r.pack.cinematics as any).scenes)).toContain((r.pack.cinematics as any).trailer);
      expect(r.pack.manifest.generated?.by).toBe("offline");
    }
    expect(a.id).not.toBe(b.id);
    expect(a.pack.palette).not.toEqual(b.pack.palette);
    expect(a.pack.art.ground.style).not.toBe(b.pack.art.ground.style);
    expect(Object.keys(b.variants).sort()).toEqual([...AXES].sort());
    // Same description, same world.
    expect((await forge("A floating city above the clouds, with kites that carry messages", { env, source: "fake" })).id).toBe(a.id);
  });

  it("never writes code: the files are JSON data without markup or script", async () => {
    const r = await forge("A desert of glass dunes under two suns", { env, source: "fake", axes: ["agent"] });
    const files = packFiles(r.pack, r.variants);
    expect(Object.keys(files).every(f => f.endsWith(".json"))).toBe(true);
    const text = JSON.stringify(files);
    for (const bad of ["<script", "function(", "=>", "javascript:", "import ", "http"]) expect(text).not.toContain(bad);
  });

  it("avoids names already taken and neutral words", async () => {
    const r = await forge("A city of neon", { env, source: "fake" });
    const again = await forge("A city of neon", { env: { ...env, otherNames: [...env.otherNames, r.id, r.pack.manifest.name] }, source: "fake" });
    expect(again.check.ok).toBe(true);
    expect(again.id).not.toBe(r.id);
  });

  it("refuses a description too short or too long", () => {
    expect(() => cleanDescription("tiny")).toThrow(/at least/);
    expect(() => cleanDescription("x".repeat(2001))).toThrow(/at most/);
  });

  it("keeps what holds in a model's answer and repairs the rest", () => {
    const base = fakeSpec("a reef", ["play"]);
    const s = normalizeSpec({ name: "Corallune", palette: { bg: "nope", ink: "#ffffff" }, art: { core: { shape: "sword", size: 999 } }, kinds: { module: { label: "Lagoon tower" } } }, base, ["play"]);
    expect(s.name).toBe("Corallune");
    expect(s.palette.bg).toBe(base.palette.bg);
    expect(s.palette.ink).toBe("#ffffff");
    expect(s.art.core.shape).toBe(base.art.core.shape);
    expect(s.art.core.size).toBe(120);
    expect(s.kinds.module.label).toBe("Lagoon tower");
    expect(s.axes?.play?.length).toBeGreaterThan(0);
  });

  it("a forged world has its words and texts in French too, and the French texts use the French words", async () => {
    for (const d of ["Un monde sous la mer, des récifs de corail", "A neon city in the rain", "A floating city above the clouds"]) {
      const r = await forge(d, { env, source: "fake" });
      const en = r.pack.copy.en as Record<string, any>, fr = r.pack.copy.fr as Record<string, any>;
      expect(fr.tagline).toMatch(/^Chaque esprit est /);
      expect(fr.tagline).not.toBe(en.tagline);
      for (const k of ENTITY_KINDS) { expect(fr[`vocab.kind.${k}`]).toBeTruthy(); expect(fr[`vocab.kind.${k}.gloss`]).toBeTruthy(); }
      for (const role of AGENT_ROLES) {
        expect(en[`vocab.role.${role}`]).toBe(r.pack.vocabulary.roles[role].label);
        expect(fr[`vocab.role.${role}`]).toBeTruthy();
        expect(fr[`vocab.role.${role}`]).not.toBe(en[`vocab.role.${role}`]);
        // No French line names an agent by its English word.
        const frText = JSON.stringify([fr.intro, fr["giver.daemon"], fr["giver.architect"], fr["giver.operator"], fr["giver.reviewer"], fr["giver.guardian"]]);
        expect(frText).not.toContain(r.pack.vocabulary.roles[role].label);
      }
      for (const w of ["avatar", "level", "xp", "edge"]) expect(fr[`vocab.${w}`]).not.toBe(en[`vocab.${w}`]);
      // The vocabulary keeps the contract's form (no French inside it).
      expect(JSON.stringify(r.pack.vocabulary)).not.toContain('"fr"');
      // The universe's own check holds the French copy.
      expect(r.check.ok).toBe(true);
    }
  });

  it("a model's answer: its French words are kept; a word it names without a French form keeps that name", () => {
    const base = fakeSpec("a reef");
    const s = normalizeSpec({
      roles: { architect: { label: "Shell Smith", creature: "crab", fr: { label: "Forgeron des coquilles", gloss: "Bois · construit", creature: "crabe" } } },
      kinds: { module: { label: "Lagoon tower" } },
    }, base);
    expect(s.roles.architect.fr).toEqual({ label: "Forgeron des coquilles", gloss: "Bois · construit", creature: "crabe" });
    expect(s.kinds.module.fr?.label).toBe("Lagoon tower");
    expect(s.kinds.device.fr?.label).toBe(base.kinds.device.fr?.label);
    // The schema the model answers in asks for the French forms.
    const schema = requestBody("a reef of glass", []).output_config.format!.schema as any;
    expect(schema.properties.kinds.properties.module.required).toContain("fr");
    expect(schema.properties.roles.properties.guardian.properties.fr.required).toEqual(["label", "gloss", "creature"]);
    expect(requestBody("a reef of glass", []).system).toMatch(/French form/);
  });
});

// ---------------------------------------------------------------- the Claude API call (fake transport)

describe("the call to the Claude API (never real in tests)", () => {
  const KEY = "sk-ant-test-SENTINEL-0123456789";
  it("sends the description to the current model, the key in a header only", async () => {
    const seen: { url: string; init: RequestInit }[] = [];
    const answer = fakeSpec("a tide", []);
    const fetchFn = (async (url: string, init: RequestInit) => {
      seen.push({ url, init });
      return new Response(JSON.stringify({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ ...answer, name: "Thalassine" }) }] }), { status: 200 });
    }) as unknown as typeof fetch;
    const raw = await askClaude("A world under the sea", { apiKey: KEY, axes: ["play"], fetchFn });
    expect((raw as any).name).toBe("Thalassine");
    expect(seen).toHaveLength(1);
    expect(seen[0].url).toBe(API_URL);
    expect(seen[0].url).not.toContain(KEY);
    const body = JSON.parse(String(seen[0].init.body));
    expect(body.model).toBe(MODEL);
    expect(MODEL).toBe("claude-opus-5-5");
    expect(String(seen[0].init.body)).not.toContain(KEY);
    expect((seen[0].init.headers as Record<string, string>)["x-api-key"]).toBe(KEY);
    expect(body.messages[0].content).toContain("A world under the sea");
    expect(body.output_config.format.type).toBe("json_schema");
  });

  it("errors never carry the key or the API's message", async () => {
    const fetchFn = (async () => new Response(JSON.stringify({ error: { type: "authentication_error", message: `invalid x-api-key ${KEY}` } }), { status: 401 })) as unknown as typeof fetch;
    const e = await askClaude("A world under the sea", { apiKey: KEY, fetchFn }).catch(x => x);
    expect(e).toBeInstanceOf(ForgeApiError);
    expect(JSON.stringify({ m: e.message, r: e.reason })).not.toContain(KEY);
    await expect(askClaude("x".repeat(20), { apiKey: "" })).rejects.toThrow(/no API key/);
  });

  it("a forge through the (fake) API gives a valid world made by the model", async () => {
    const answer = fakeSpec("dunes", ["agent"]);
    const fetchFn = (async () => new Response(JSON.stringify({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ ...answer, name: "Sablemire", distinctive: ["sablemire", "duneholt", "mirasol", "qarsand"] }) }] }), { status: 200 })) as unknown as typeof fetch;
    const r = await forge("A desert of moving dunes", { env, source: "claude", apiKey: KEY, fetchFn, axes: ["agent"] });
    expect(r.check.problems.map(p => p.message)).toEqual([]);
    expect(r.by).toBe(MODEL);
    expect(JSON.stringify(r.pack)).not.toContain(KEY);
  });

  it("the request asks for data, never code", () => {
    const b = requestBody("a reef", ["play"]);
    expect(b.system).toMatch(/no code/);
    expect(JSON.stringify(b.output_config.format?.schema)).toContain("\"distinctive\"");
  });
});

// ---------------------------------------------------------------- the store

describe("the store of forged worlds", () => {
  it("draft → active → archived, nothing deleted; a world changed by hand is refused", async () => {
    const dir = mkdtempSync(join(tmpdir(), "forge-store-"));
    const store = createStore(dir);
    const r = await forge("A frozen north with auroras", { env, source: "fake", axes: ["fleet"] });
    store.saveDraft(r.pack, r.variants, r.by);
    expect(() => store.saveDraft(r.pack, r.variants, r.by)).toThrow(/already there/);
    const envFor = { ...env, otherNames: [...env.otherNames] };
    expect(store.read(r.id, envFor)?.state).toBe("draft");
    expect(store.read(r.id, envFor)?.check.ok).toBe(true);
    expect(store.setState(r.id, "active", envFor).state).toBe("active");
    expect(store.setState(r.id, "archived", envFor).state).toBe("archived");
    expect(existsSync(join(dir, r.id, "universe.json"))).toBe(true);
    const st = JSON.parse(readFileSync(join(dir, r.id, "state.json"), "utf8"));
    expect(st.history.map((h: any) => h.state)).toEqual(["draft", "active", "archived"]);
    // Changed by hand: an address in the tagline.
    const f = join(dir, r.id, "universe.json");
    writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, "utf8")), tagline: "see http://x" }));
    expect(store.read(r.id, envFor)?.check.ok).toBe(false);
    expect(() => store.setState(r.id, "active", envFor)).toThrow(/does not pass/);
    expect(() => store.read("../etc", envFor)).toThrow();
  });

  it("a world whose state file cannot be read hides itself, not the others", async () => {
    const dir = mkdtempSync(join(tmpdir(), "forge-store-"));
    const store = createStore(dir);
    const a = await forge("A frozen north with auroras", { env, source: "fake" }), b = await forge("A warm reef full of lanterns", { env, source: "fake" });
    for (const r of [a, b]) store.saveDraft(r.pack, r.variants, r.by);
    writeFileSync(join(dir, a.id, "state.json"), "{ half");
    expect(store.list(env).map(s => s.id)).toEqual([b.id]);
  });
});

// ---------------------------------------------------------------- the server

describe("server: /api/forge and /api/universes", () => {
  const KEY = "sk-ant-test-SENTINEL-server-987654321";
  let off: Running, on: Running;
  const h = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
  const get = (s: Running, p: string) => fetch(s.base + p, { headers: h(s) });
  const post = (s: Running, p: string, b: unknown) => fetch(s.base + p, { method: "POST", headers: h(s), body: JSON.stringify(b) });
  beforeAll(async () => {
    [off, on] = await Promise.all([startServer([], { ANTHROPIC_API_KEY: KEY }), startServer(["--allow-forge"], { ANTHROPIC_API_KEY: KEY })]);
  }, 30_000);
  afterAll(() => { off?.stop(); on?.stop(); });

  it("403 without --allow-forge; the forged worlds are still listed", async () => {
    expect((await get(off, "/api/forge")).status).toBe(403);
    expect((await post(off, "/api/forge", { description: "A reef of glass", consent: true })).status).toBe(403);
    const l = await get(off, "/api/universes");
    expect(l.status).toBe(200);
    expect((await l.json()).packs).toEqual([]);
  });

  it("with --allow-forge in a sandbox: offline, agreement required, draft → active → archived, key in no response", async () => {
    const texts: string[] = [];
    const keep = async (r: Response) => { const t = await r.text(); texts.push(t); return { status: r.status, body: JSON.parse(t) }; };
    const info = await keep(await get(on, "/api/forge"));
    expect(info.body.mode).toBe("offline");
    expect(info.body.keySet).toBe(true);
    expect((await keep(await post(on, "/api/forge", { description: "A reef of glass and slow currents" }))).status).toBe(400);
    const made = await keep(await post(on, "/api/forge", { description: "A reef of glass and slow currents", axes: ["play"], consent: true }));
    expect(made.status).toBe(200);
    expect(made.body.state).toBe("draft");
    expect(made.body.axes).toEqual(["play"]);
    const id = made.body.id;
    const act = await keep(await post(on, `/api/universes/${id}/activate`, {}));
    expect(act.body.state).toBe("active");
    const list = await keep(await get(on, "/api/universes"));
    expect(list.body.active.map((p: any) => p.id)).toEqual([id]);
    expect((await keep(await post(on, `/api/universes/${id}/archive`, {}))).body.state).toBe("archived");
    expect((await keep(await get(on, "/api/universes"))).body.active).toEqual([]);
    expect((await keep(await get(on, "/api/universes/nope"))).status).toBe(404);
    for (const t of texts) expect(t).not.toContain(KEY);
    expect(on.out()).not.toContain(KEY);
  }, 60_000);
});
