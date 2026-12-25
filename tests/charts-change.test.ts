// A need bound to another provider after the release is Ready (docs/standards/alta-chart-extensions-0.2.md §14, "A provider changed
// after Ready"): a new revision by plan, then the owner's agreement. Before Ready, the need step's answer rewrites the
// current revision (unchanged); after, POST /api/charts/answer answers 409 Ready, POST /api/charts/change/plan shows
// the new revision and writes nothing, POST /api/charts/change (capability install) writes it and keeps the record of
// the revision before as it is. In a temporary home with the fakes: nothing runs, only the engine's markers are read.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { changePlan, type ChangePlan } from "../core/charts/plan";
import { bind } from "../core/charts/needs";
import type { Chart } from "../core/charts/chart";
import { REF_HOSTS } from "../core/platform/platform";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const OS = chartAt(join(ROOT, "engine/chart.json")) as Chart;
const VALUES = { name: "Nova", slug: "nova", "display-name": "Nova Owner", language: "English", timezone: "Europe/Paris" };

describe("changePlan (pure): the steps a provider change runs again or brings", () => {
  const plan = (from: Record<string, string>, to: Record<string, string>, setup: object = {}): ChangePlan => {
    const now = bind(OS, { picked: from, connected: Object.values(from), ...setup }, REF_HOSTS.local);
    const next = bind(OS, { picked: { ...from, ...to }, connected: Object.values(from), ...setup }, REF_HOSTS.local);
    return changePlan(OS, { values: VALUES, bindings: now, host: REF_HOSTS.local }, next, Object.keys(to)[0]);
  };

  it("Claude → local: the bind into the runtime and the part mind run again (their proofs name the mind); nothing leaves the machine more", () => {
    const p = plan({ mind: "claude", channel: "inbox" }, { mind: "local" });
    expect(p).toMatchObject({ need: "mind", from: "claude", to: "local", widens: [], services: [] });
    expect(p.steps.map(s => [s.id, s.again])).toEqual([["part-bind-need-mind", true], ["part-mind", true]]);
    expect(p.line.en).toBe("Alta OS: Thinking with a model on this machine");
    expect(p.line.fr).toMatch(/^« Alta OS » : Réflexion avec /);
  });

  it("local → ChatGPT: its sign-in comes (new), then the bind and the part mind; the service it adds is a widening", () => {
    const p = plan({ mind: "local", channel: "inbox" }, { mind: "codex" });
    expect(p.steps.map(s => [s.id, s.again])).toEqual([["signin-need-codex", false], ["part-bind-need-mind", true], ["part-mind", true]]);
    expect(p.widens).toContain("service need-mind");
    expect(p.services.map(s => [s.id, s.name, s.data])).toEqual([["need-mind", "ChatGPT", ["prompts"]]]);
  });

  it("the channel: the part agents runs again (its proof names the channel), nothing of the mind", () => {
    const p = plan({ mind: "claude", channel: "inbox" }, { channel: "telegram" });
    expect(p.steps.map(s => s.id)).toContain("part-agents");
    expect(p.steps.map(s => s.id).some(id => /mind/.test(id))).toBe(false);
  });
});

describe("POST /api/charts/change/plan and /api/charts/change: a new revision after Ready", () => {
  const env = sandboxEnv(undefined, {});
  const HOME = env.ALTA_USER_HOME;
  const STEPS = join(HOME, ".local/state/alta/steps");
  const DIR = join(HOME, ".local/state/alta/charts/alta-os");
  let srv: Running | undefined, off: Running | undefined;
  const H = (base: string) => ({ "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" });
  const post = async (s: Running, path: string, body: unknown) => { const r = await fetch(s.base + path, { method: "POST", headers: H(s.base), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const raw = (f: string) => readFileSync(join(DIR, f), "utf8");
  const rel = () => JSON.parse(raw("release.json"));
  const answers = () => readFileSync(join(HOME, ".config/alta/onboarding.json"), "utf8");
  const mark = (part: string, inputs: Record<string, string> = {}) =>
    writeFileSync(join(STEPS, `${part}.json`), JSON.stringify({ part, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs }));
  const game = async (s: Running) => { await new Promise(r => setTimeout(r, 2100)); return (await (await fetch(`${s.base}/api/game?fresh=1`, { headers: H(s.base) })).json()); };

  beforeAll(async () => {
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    off = await launchServer([], { env });
  });
  afterAll(() => { srv?.stop(); off?.stop(); });

  it("before Ready: the need step's answer rewrites revision 1 (unchanged); the plan says in place, the agreement NotReady", async () => {
    expect((await post(srv!, "/api/charts/consent", { id: "alta-os" })).status).toBe(200);
    for (const [need, provider] of [["mind", "local"], ["channel", "inbox"], ["embeddings", "ollama"], ["mind", "claude"]]) expect((await post(srv!, "/api/charts/answer", { id: "alta-os", need, provider })).body).toMatchObject({ revision: 1 });
    for (const [value, answer] of Object.entries(VALUES)) expect((await post(srv!, "/api/charts/answer", { id: "alta-os", value, answer })).status).toBe(200);
    expect(rel()).toMatchObject({ revision: 1, reason: "install", bindings: { mind: "claude", channel: "inbox" } });
    // The history record of revision 1 follows while it is not Ready, bindings included.
    expect(JSON.parse(raw("releases/1.json"))).toMatchObject({ revision: 1, bindings: { mind: "claude", channel: "inbox" }, values: VALUES });
    // No part applied yet: not Ready.
    expect((await post(srv!, "/api/charts/change/plan", { id: "alta-os", need: "mind", provider: "local" }))).toMatchObject({ status: 200, body: { inPlace: true, from: { revision: 1 } } });
    expect((await post(srv!, "/api/charts/change", { id: "alta-os", need: "mind", provider: "local", revision: 1 }))).toMatchObject({ status: 409, body: { reason: "NotReady" } });
  });

  it("Ready: another value or provider is 409 Ready, the one it has is accepted; the plan of another mind writes nothing", async () => {
    mkdirSync(STEPS, { recursive: true });
    mark("machine"); mark("mind", { model: "claude" }); mark("memory"); mark("agents", { channel: "none" });
    expect((await post(srv!, "/api/charts/answer", { id: "alta-os", value: "name", answer: "Ada" }))).toMatchObject({ status: 409, body: { reason: "Ready" } });
    expect((await post(srv!, "/api/charts/answer", { id: "alta-os", need: "mind", provider: "local" }))).toMatchObject({ status: 409, body: { reason: "Ready" } });

    const before = { release: raw("release.json"), history: raw("releases/1.json"), answers: answers(), files: readdirSync(join(DIR, "releases")) };
    const p = await post(srv!, "/api/charts/change/plan", { id: "alta-os", need: "mind", provider: "local" });
    expect(p.status, JSON.stringify(p.body)).toBe(200);
    expect(p.body).toMatchObject({ chart: "alta-os", need: "mind", provider: "local", from: { revision: 1, provider: "claude" }, to: { revision: 2, bindings: { mind: "local", channel: "inbox" } } });
    expect(p.body.plan.steps.map((s: { id: string }) => s.id)).toEqual(["part-bind-need-mind", "part-mind"]);
    // Read only, even on a server without the capability.
    expect((await post(off!, "/api/charts/change/plan", { id: "alta-os", need: "mind", provider: "local" })).status).toBe(200);
    // The same provider: nothing to plan.
    expect((await post(srv!, "/api/charts/change/plan", { id: "alta-os", need: "mind", provider: "claude" })).body).toMatchObject({ same: true });
    // A provider of another kind, an unknown need: 400.
    expect((await post(srv!, "/api/charts/change/plan", { id: "alta-os", need: "mind", provider: "telegram" })).status).toBe(400);
    expect((await post(srv!, "/api/charts/change/plan", { id: "alta-os", need: "nope", provider: "local" })).status).toBe(400);
    // The answers it already has, said again: accepted (a setup that reads the machine a moment late says them again).
    expect((await post(srv!, "/api/charts/answer", { id: "alta-os", need: "mind", provider: "claude" }))).toMatchObject({ status: 200, body: { ok: true, revision: 1, provider: "claude" } });
    expect((await post(srv!, "/api/charts/answer", { id: "alta-os", value: "name", answer: VALUES.name }))).toMatchObject({ status: 200, body: { ok: true, revision: 1, value: "name" } });
    // Nothing was written: the release, its history, the owner profile.
    expect({ release: raw("release.json"), history: raw("releases/1.json"), answers: answers(), files: readdirSync(join(DIR, "releases")) }).toEqual(before);
  });

  it("the agreement: the capability gate, a stale revision, a pin; then revision 2 is current and revision 1's record is kept", async () => {
    const history1 = raw("releases/1.json");
    // Without the capability install: refused, nothing written.
    expect((await post(off!, "/api/charts/change", { id: "alta-os", need: "mind", provider: "local", revision: 1 })).status).toBe(403);
    expect((await post(srv!, "/api/charts/change", { id: "alta-os", need: "mind", provider: "local" })).status).toBe(400);
    expect((await post(srv!, "/api/charts/change", { id: "alta-os", need: "mind", provider: "local", revision: 7 }))).toMatchObject({ status: 409, body: { reason: "Stale" } });
    expect((await post(srv!, "/api/charts/pin", { id: "alta-os", reason: "holding still" })).status).toBe(200);
    expect((await post(srv!, "/api/charts/change", { id: "alta-os", need: "mind", provider: "local", revision: 1 }))).toMatchObject({ status: 409, body: { reason: "Pinned" } });
    expect((await post(srv!, "/api/charts/unpin", { id: "alta-os" })).status).toBe(200);
    expect(rel()).toMatchObject({ revision: 1, bindings: { mind: "claude" } });

    const r = await post(srv!, "/api/charts/change", { id: "alta-os", need: "mind", provider: "local", revision: 1 });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ ok: true, chart: "alta-os", revision: 2, written: true, from: 1, need: "mind", provider: "local" });
    const now = rel();
    expect(now).toMatchObject({ revision: 2, reason: "change", values: VALUES, bindings: { mind: "local", channel: "inbox" }, replaced: { revision: 1 }, conditions: {} });
    expect(now.valuesDigest).toBe(JSON.parse(history1).valuesDigest);
    // The record of revision 1 is the same, byte for byte; revision 2 has its own.
    expect(raw("releases/1.json")).toBe(history1);
    expect(JSON.parse(raw("releases/2.json"))).toMatchObject({ revision: 2, reason: "change", bindings: { mind: "local", channel: "inbox" }, values: VALUES });
    // A system chart: the owner's default of the kind follows.
    expect(JSON.parse(answers())).toMatchObject({ model: "local" });
    const h = await (await fetch(`${srv!.base}/api/charts/history?id=alta-os`, { headers: H(srv!.base) })).json();
    expect(h.current).toBe(2);
    expect(h.releases.map((x: { revision: number; reason: string }) => [x.revision, x.reason])).toEqual([[1, "install"], [2, "change"]]);

    // The part mind was applied with Claude: its step and the bind are to do again, the need step keeps "change".
    const g = await game(srv!);
    const wake = g.game.branches.flatMap((b: { quests: unknown[] }) => b.quests).find((q: { uid: string }) => q.uid === "core.wake");
    const need = wake.steps.find((s: { id: string }) => s.id === "need-mind");
    expect(need.choices.map((c: { id: string }) => c.id)).toEqual(expect.arrayContaining(["local", "claude"]));
    expect(need.choices.length).toBeGreaterThan(1);
    expect(JSON.stringify(wake.steps.find((s: { id: string }) => s.id === "part-mind").check)).toContain('"model":"local"');
    // The same agreement again: nothing to write.
    expect((await post(srv!, "/api/charts/change", { id: "alta-os", need: "mind", provider: "local", revision: 2 })).body).toMatchObject({ written: false, revision: 2 });
  }, 20_000);

  it("a value after Ready stays 409 Ready", async () => {
    expect((await post(srv!, "/api/charts/answer", { id: "alta-os", value: "timezone", answer: "UTC" }))).toMatchObject({ status: 409, body: { reason: "Ready" } });
    rmSync(STEPS, { recursive: true, force: true });
    expect(existsSync(join(DIR, "releases/3.json"))).toBe(false);
  });
});
