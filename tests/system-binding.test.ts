// The machine's default provider of a kind of account (RFC 0031 §6, docs/standards/alta-system-1.md §3d): the
// document's `defaults` (pure, core/system/defaults.ts), then the two routes on a sandboxed server with the fakes in a
// temporary home: POST /api/system/binding/plan (read only) and POST /api/system/binding (capability install), the
// default written in the answers file, each instance that follows changed (a new revision after Ready, the current one
// rewritten before), a stale plan refused; and a connector that other instances use refused at removal (409 InUse).
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bindingChoices, defaultRows, defaultsProblems, machineDefault, refusedOn } from "../core/system/defaults";
import { checkSystem } from "../core/system/document";
import { REF_HOSTS } from "../core/platform/platform";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { chartAt, writtenAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");

describe("defaultRows (pure): who follows the machine's default and who keeps their own", () => {
  const mind = { kind: "mind" as const };
  const rel = (chart: string, space: string, needs: Record<string, object>, bindings: Record<string, string>) => ({ chart, space, needs: needs as never, bindings });
  it("the owner's answer is the default; a need bound to it follows; another pick, a pinned model, `ask`, a space's own are kept", () => {
    const rows = defaultRows({
      owner: { mind: "claude" },
      spaces: [{ id: "default" }, { id: "atelier", bindings: { mind: "gemini" } }],
      releases: [
        rel("alta-os", "machine", { mind: { ...mind, accept: ["claude", "codex", "local"] }, channel: { kind: "channel" } }, { mind: "claude", channel: "inbox" }),
        rel("briefing", "machine", { mind: { ...mind, tier: "mid" } }, { mind: "claude" }),
        rel("cto", "default", { mind: { ...mind, tier: "strongest" } }, { mind: "gemini" }),
        rel("pinned", "default", { mind: { ...mind, model: "anthropic/claude-opus-5-5" } }, { mind: "claude" }),
        rel("asker", "default", { mind: { ...mind, reuse: "ask" } }, { mind: "claude" }),
        rel("lead", "atelier", { mind }, { mind: "gemini" }),
        rel("none", "default", { mind: { ...mind, optional: true } }, { mind: "none" }),
      ],
    });
    expect(rows.find(r => r.kind === "channel")).toEqual({ kind: "channel", provider: "inbox", follow: [{ instance: "machine/alta-os", need: "channel", provider: "inbox" }], own: [] });
    expect(rows.filter(r => r.kind !== "channel")).toEqual([{
      kind: "mind", provider: "claude",
      follow: [{ instance: "machine/alta-os", need: "mind", provider: "claude", tier: "strong" }, { instance: "machine/briefing", need: "mind", provider: "claude", tier: "mid" }],
      own: [
        { instance: "default/cto", need: "mind", provider: "gemini", tier: "strongest", why: "picked" },
        { instance: "default/pinned", need: "mind", provider: "claude", why: "pinned" },
        { instance: "default/asker", need: "mind", provider: "claude", tier: "strong", why: "ask" },
        { instance: "atelier/lead", need: "mind", provider: "gemini", tier: "strong", why: "space" },
      ],
    }]);
    // Every follower asks one tier: the row says it.
    expect(defaultRows({ owner: { mind: "claude" }, spaces: [], releases: [rel("a", "machine", { mind }, { mind: "claude" })] })[0].tier).toBe("strong");
  });
  it("no answer: the default space's binding; neither: what is bound already (the system chart's, else the one every need has)", () => {
    expect(machineDefault("embeddings", { owner: {}, spaces: [{ id: "default", bindings: { embeddings: "ollama" } }] })).toBe("ollama");
    expect(machineDefault("embeddings", { owner: { embeddings: "openai" }, spaces: [{ id: "default", bindings: { embeddings: "ollama" } }] })).toBe("openai");
    // A machine set up: the one provider its charts are bound to is the default, never "not chosen yet".
    const rows = defaultRows({ owner: {}, spaces: [], releases: [rel("b", "machine", { speech: { kind: "speech" } }, { speech: "qwen3-tts" })] });
    expect(rows).toEqual([{ kind: "speech", provider: "qwen3-tts", follow: [{ instance: "machine/b", need: "speech", provider: "qwen3-tts" }], own: [] }]);
    // The system chart's binding wins when the charts differ; the other one is then a pick of its own.
    const emb = { kind: "embeddings" as const };
    const sys = { ...rel("alta-os", "machine", { embeddings: emb }, { embeddings: "ollama" }), system: true };
    const two = defaultRows({ owner: {}, spaces: [], releases: [rel("c", "default", { embeddings: emb }, { embeddings: "openai" }), sys] });
    expect(two).toEqual([{ kind: "embeddings", provider: "ollama", follow: [{ instance: "machine/alta-os", need: "embeddings", provider: "ollama" }], own: [{ instance: "default/c", need: "embeddings", provider: "openai", why: "picked" }] }]);
    // Charts that differ with no system chart's word, or only another space's charts: no default is guessed.
    const differ = defaultRows({ owner: {}, spaces: [], releases: [rel("c", "default", { embeddings: emb }, { embeddings: "openai" }), rel("d", "machine", { embeddings: emb }, { embeddings: "ollama" })] });
    expect(differ[0].provider).toBeUndefined();
    expect(defaultRows({ owner: {}, spaces: [{ id: "atelier" }], releases: [rel("c", "atelier", { embeddings: emb }, { embeddings: "openai" })] })[0].provider).toBeUndefined();
    // A kind nobody uses and nobody chose is not listed.
    expect(defaultRows({ owner: {}, spaces: [], releases: [] })).toEqual([]);
    // The channel is a default too (RFC 0040 §2), kept by the default space first: the answers file has no word for
    // every channel.
    expect(defaultRows({ owner: { channel: "telegram" }, spaces: [], releases: [] })).toEqual([{ kind: "channel", provider: "telegram", follow: [], own: [] }]);
    expect(machineDefault("channel", { owner: { channel: "telegram" }, spaces: [{ id: "default", bindings: { channel: "whatsapp" } }] })).toBe("whatsapp");
    expect(machineDefault("channel", { owner: { channel: "telegram" }, spaces: [{ id: "default" }] })).toBe("telegram");
  });
  it("defaultsProblems: the closed lists, a provider of another kind, an instance not in the document, a follower bound elsewhere", () => {
    const instances = new Set(["machine/ab"]);
    expect(defaultsProblems([{ kind: "mind", provider: "claude", follow: [{ instance: "machine/ab", need: "mind", provider: "claude" }], own: [] }], { instances })).toEqual([]);
    const rules = (x: unknown) => defaultsProblems(x, { instances }).map(p => `${p.rule} ${p.field}`);
    expect(rules({})).toEqual(["system.defaults defaults"]);
    expect(rules([{ kind: "channel", provider: "slack", follow: [], own: [] }])).toEqual([]);
    expect(rules([{ kind: "source", follow: [], own: [] }])).toEqual(["system.status defaults[0].kind"]);
    expect(rules([{ kind: "mind", provider: "ollama", follow: [], own: [] }])).toEqual(["system.defaults defaults[0].provider"]);
    expect(rules([{ kind: "speech", tier: "mid", follow: [], own: [] }])).toEqual(["system.defaults defaults[0].tier"]);
    expect(rules([{ kind: "mind", provider: "claude", follow: [{ instance: "machine/ab", need: "mind", provider: "gemini" }], own: [] }])).toEqual(["system.defaults defaults[0].follow[0].provider"]);
    expect(rules([{ kind: "mind", follow: [{ instance: "machine/bc", need: "mind", provider: "claude" }], own: [{ instance: "machine/ab", need: "mind", provider: "claude", why: "because" }] }]))
      .toEqual(["system.defaults defaults[0].follow[0].instance", "system.status defaults[0].own[0].why"]);
    expect(rules([{ kind: "mind", follow: [], own: [], more: 1 }])).toEqual(["system.key defaults[0].more"]);
    expect(rules([{ kind: "mind", follow: [], own: [] }, { kind: "mind", follow: [], own: [] }])).toEqual(["system.defaults defaults[1].kind"]);
  });
  it("bindingChoices: the current one marked, connected or not, a provider this host cannot take refused with why", () => {
    const small = { ...REF_HOSTS.local, machine: { cpu: 8, memory: 8 * 2 ** 30, disk: 500 * 2 ** 30, gpu: false } };
    const c = bindingChoices("mind", "claude", { host: small, connected: ["claude", "gemini"] });
    expect(c.map(x => x.provider)).toEqual(["claude", "codex", "gemini", "antigravity", "local"]);
    expect(c[0]).toEqual({ provider: "claude", current: true, connected: true });
    expect(c[1]).toEqual({ provider: "codex", connected: false });
    expect(c[4].refused?.en).toMatch(/^Needs 16 GB of memory/);
    expect(c[4].connected).toBe(true);
    // An opt-in provider is never offered here.
    expect(bindingChoices("browser", "agent-chrome", { host: REF_HOSTS.local }).map(x => x.provider)).not.toContain("owner-chrome");
    expect(refusedOn({ id: "x", hostedOnly: true } as never, REF_HOSTS.local)?.en).toBe("Only on a hosted machine.");
  });
});

/** A folder of two charts: the example connector, and a chart that requires it. */
function connectorCharts(): string {
  const dir = mkdtempSync(join(tmpdir(), "connector-charts-"));
  const c = writtenAt(join(ROOT, "examples/chart-module/connector")), { "ai.altasystem.engine": engine, "ai.altasystem.store": store } = c.extensions;
  const requires = { charts: [...engine.requires.charts, { id: "connector", version: ">=0.1.0" }] };
  for (const [id, chart] of [["connector", c], ["reader", { ...c, name: "reader", displayName: { en: "Reader", fr: "Lecteur" }, extensions: { "ai.altasystem.engine": { ...engine, requires }, "ai.altasystem.store": { why: store.why } } }]] as const) {
    mkdirSync(join(dir, id), { recursive: true });
    writeFileSync(join(dir, id, "chart.json"), JSON.stringify(chart));
    cpSync(join(ROOT, "examples/chart-module/connector/plugins"), join(dir, id, "plugins"), { recursive: true });
  }
  return dir;
}

describe("POST /api/system/binding/plan and /api/system/binding: the default changed on a machine", () => {
  const env = sandboxEnv(undefined, { ALTA_CHARTS: `${join(ROOT, "examples/chart-agent")}:${connectorCharts()}` });
  const HOME = env.ALTA_USER_HOME;
  const STEPS = join(HOME, ".local/state/alta/steps");
  let srv: Running | undefined, off: Running | undefined, demo: Running | undefined;
  const H = (base: string) => ({ "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" });
  const post = async (s: Running, path: string, body: unknown) => { const r = await fetch(s.base + path, { method: "POST", headers: H(s.base), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as any }; };
  const get = async (s: Running, path: string) => { const r = await fetch(s.base + path, { headers: H(s.base) }); return { status: r.status, body: await r.json() as any }; };
  const rel = (id: string, scope: string) => JSON.parse(readFileSync(join(HOME, ".local/state/alta/charts", ...(scope === "machine" ? [] : [scope]), id, "release.json"), "utf8"));
  const answers = () => JSON.parse(readFileSync(join(HOME, ".config/alta/onboarding.json"), "utf8"));
  const mark = (part: string, inputs: Record<string, string> = {}) =>
    writeFileSync(join(STEPS, `${part}.json`), JSON.stringify({ part, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs }));
  const VALUES = { name: "Nova", slug: "nova", "display-name": "Nova Owner", language: "English", timezone: "Europe/Paris" };

  beforeAll(async () => {
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    off = await launchServer([], { env });
    const d = sandboxEnv();
    demo = await launchServer(["--demo"], { env: d, home: d.ALTA_USER_HOME });
    // Alta OS installed and Ready with Claude (every part's marker), and the morning brief agreed to, not Ready yet.
    expect((await post(srv, "/api/charts/consent", { id: "alta-os" })).status).toBe(200);
    for (const [need, provider] of [["mind", "claude"], ["channel", "inbox"], ["embeddings", "ollama"]]) expect((await post(srv, "/api/charts/answer", { id: "alta-os", need, provider })).status).toBe(200);
    for (const [value, answer] of Object.entries(VALUES)) expect((await post(srv, "/api/charts/answer", { id: "alta-os", value, answer })).status).toBe(200);
    mkdirSync(STEPS, { recursive: true });
    mark("machine"); mark("mind", { model: "claude" }); mark("memory"); mark("agents", { channel: "none" });
    const c = await post(srv, "/api/charts/consent", { id: "morning-brief" });
    expect(c.status, JSON.stringify(c.body)).toBe(200);
  }, 60_000);
  afterAll(() => { srv?.stop(); off?.stop(); demo?.stop(); });

  it("the plan: read only, what follows and its plan, what leaves the machine, the sign-in to come; 400 for a wrong kind or provider", async () => {
    expect(answers()).toMatchObject({ model: "claude" });
    const p = await post(srv!, "/api/system/binding/plan", { kind: "mind", provider: "codex" });
    expect(p.status, JSON.stringify(p.body)).toBe(200);
    expect(p.body).toMatchObject({ kind: "mind", provider: "codex", from: "claude", services: [{ name: "ChatGPT", data: ["prompts"] }], was: [{ name: "Claude" }], signins: [{ id: "need-codex" }] });
    const byInstance = Object.fromEntries(p.body.follow.map((f: any) => [f.instance, f]));
    expect(byInstance["machine/alta-os"]).toMatchObject({ chart: "alta-os", space: "machine", need: "mind", from: "claude", revision: 1 });
    expect(byInstance["machine/alta-os"].plan.steps.map((s: any) => s.id)).toEqual(["signin-need-codex", "part-bind-need-mind", "part-mind"]);
    expect(byInstance["machine/morning-brief"]).toMatchObject({ need: "mind", from: "claude", revision: 1, inPlace: true });
    expect(p.body.choices.find((c: any) => c.provider === "claude")).toMatchObject({ current: true, connected: true });
    // The same provider: nothing to change.
    expect((await post(srv!, "/api/system/binding/plan", { kind: "mind", provider: "claude" })).body).toMatchObject({ same: true, follow: [] });
    expect((await post(srv!, "/api/system/binding/plan", { kind: "source", provider: "telegram" }))).toMatchObject({ status: 400, body: { reason: "Kind" } });
    expect((await post(srv!, "/api/system/binding/plan", { kind: "channel", provider: "claude" }))).toMatchObject({ status: 400, body: { reason: "Provider" } });
    expect((await post(srv!, "/api/system/binding/plan", { kind: "mind", provider: "ollama" }))).toMatchObject({ status: 400, body: { reason: "Provider" } });
    // Read only, without the capability too.
    expect((await post(off!, "/api/system/binding/plan", { kind: "mind", provider: "local" })).status).toBe(200);
    expect(rel("alta-os", "machine").revision).toBe(1);
  });

  it("the agreement: the capability gate, a stale plan; then the default written and each instance changed", async () => {
    const p = (await post(srv!, "/api/system/binding/plan", { kind: "mind", provider: "local" })).body;
    const revisions = Object.fromEntries(p.follow.map((f: any) => [f.instance, f.revision]));
    expect((await post(off!, "/api/system/binding", { kind: "mind", provider: "local", revisions })).status).toBe(403);
    expect((await post(srv!, "/api/system/binding", { kind: "mind", provider: "local" })).status).toBe(400);
    expect((await post(srv!, "/api/system/binding", { kind: "mind", provider: "local", revisions: { "machine/alta-os": 7, "machine/morning-brief": 1 } }))).toMatchObject({ status: 409, body: { reason: "Stale" } });
    expect((await post(srv!, "/api/system/binding", { kind: "mind", provider: "local", revisions: { "machine/alta-os": 1 } }))).toMatchObject({ status: 409, body: { reason: "Stale" } });
    expect(answers()).toMatchObject({ model: "claude" });

    const r = await post(srv!, "/api/system/binding", { kind: "mind", provider: "local", revisions });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ kind: "mind", provider: "local", written: true, failed: [], signins: [] });
    expect(r.body.changed).toEqual(expect.arrayContaining([{ instance: "machine/alta-os", revision: 2 }, { instance: "machine/morning-brief", revision: 1, inPlace: true }]));
    expect(answers()).toMatchObject({ model: "local" });
    expect(rel("alta-os", "machine")).toMatchObject({ revision: 2, reason: "change", bindings: { mind: "local" } });
    expect(rel("morning-brief", "machine")).toMatchObject({ revision: 1, bindings: { mind: "local" } });
    // The document says it: the default, and who follows it.
    // The document may be written between the two changes: read until both are in it.
    let d: any;
    for (let i = 0; i < 40; i++) { d = (await get(srv!, "/api/system")).body; const m = d?.defaults?.find((x: any) => x.kind === "mind"); if (m?.provider === "local" && !m.own.length) break; await new Promise(res => setTimeout(res, 250)); }
    expect(checkSystem(d)).toEqual([]);
    expect(d.defaults.find((x: any) => x.kind === "mind")).toMatchObject({ provider: "local", own: [] });
    expect(d.defaults.find((x: any) => x.kind === "mind").follow.map((f: any) => f.instance).sort()).toEqual(["machine/alta-os", "machine/morning-brief"]);
  }, 30_000);

  it("a connector other instances use is not removed: 409 InUse, with them; once alone, its removal starts", async () => {
    const k = await post(srv!, "/api/charts/consent", { id: "connector" });
    expect(k.status, JSON.stringify(k.body)).toBe(200);
    const k2 = await post(srv!, "/api/charts/consent", { id: "reader" });
    expect(k2.status, JSON.stringify(k2.body)).toBe(200);
    const r = await post(srv!, "/api/charts/remove", { id: "connector" });
    expect(r).toMatchObject({ status: 409, body: { reason: "InUse", usedBy: ["default/reader"] } });
    const doc = await get(srv!, "/api/charts?space=default");
    expect(doc.body.charts.find((c: any) => c.id === "connector")).toMatchObject({ installed: "0.1.1" });
    expect(doc.body.charts.find((c: any) => c.id === "connector").removing).toBeUndefined();
    expect((await post(srv!, "/api/charts/remove", { id: "reader" })).status).toBe(200);
    expect((await post(srv!, "/api/charts/remove", { id: "connector" })).status).toBe(200);
  });

  it("a demo server plans from its document and refuses the agreement", async () => {
    const p = await post(demo!, "/api/system/binding/plan", { kind: "mind", provider: "gemini" });
    expect(p.status).toBe(200);
    expect(p.body).toMatchObject({ from: "claude", signins: [], kept: [{ instance: "default/core-agents", why: "picked" }] });
    expect(p.body.follow.map((f: any) => f.instance)).toEqual(["machine/alta-os"]);
    expect((await post(demo!, "/api/system/binding", { kind: "mind", provider: "gemini", revisions: {} })).status).toBe(403);
  });

  it("a catalog row says when a newer version waits", async () => {
    const { body } = await get(demo!, "/api/charts?space=default");
    expect(body.charts.find((c: any) => c.id === "rhythms")).toMatchObject({ installed: "0.1.1", update: "pinned" });
    expect(body.charts.find((c: any) => c.id === "briefing").update).toBeUndefined();
  });
});
