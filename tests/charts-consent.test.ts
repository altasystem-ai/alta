// The release of a chart installed through its generated quest (RFC 0003 §7; docs/standards/alta-chart-extensions-0.2.md §14):
// written at the consent step, then each value step and need step writes its answer into it; a need of a `system`
// chart also becomes the owner's default in the engine's answers file. In a temporary home with the fakes.
import { chartState, releaseFile } from "./helpers/releases";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");

describe("the consent writes the release; answers rewrite it until Ready", () => {
  const env = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") });
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const rel = (id: string) => JSON.parse(readFileSync(releaseFile(env.ALTA_USER_HOME, id), "utf8"));
  const game = async () => { await new Promise(r => setTimeout(r, 2100)); return (await (await fetch(`${base}/api/game?fresh=1`, { headers: H })).json()); };
  const checkOf = (g: any, c: any) => g.checks[JSON.stringify(Object.keys(c).sort().reduce((o: any, k) => ({ ...o, [k]: c[k] }), {}))];
  const answers = () => join(env.ALTA_USER_HOME, ".config/alta/onboarding.json");

  beforeAll(async () => {
    // What the engine detected from the machine: a value of alta-os would read it with `from`.
    mkdirSync(join(env.ALTA_USER_HOME, ".config/alta"), { recursive: true });
    writeFileSync(answers(), JSON.stringify({ language: "French" }));
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(() => srv?.stop());

  it("a provider a chart's need step picks is connected then: its sign-in comes right after the step", async () => {
    expect((await post("/api/charts/consent", { id: "issue-scout" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "issue-scout", need: "mind", provider: "claude" })).status).toBe(200);
    const q = (await game()).game.branches.flatMap((b: any) => b.quests).find((x: any) => x.uid === "core.issue-scout.install");
    const ids = q.steps.map((s: any) => s.id);
    expect(ids.indexOf("signin-need-claude")).toBe(ids.indexOf("need-mind") + 1);
  }, 20_000);

  it("the core agents' chart is admitted: its links to files of its own folder are those files", async () => {
    // agents/automations/*.md and *.trigger.js link to ../<agent>/automation/… inside the same folder.
    const c = await post("/api/charts/consent", { id: "core-agents" });
    expect(c.status, JSON.stringify(c.body)).toBe(200);
    expect(rel("core-agents")).toMatchObject({ chart: "core-agents", revision: 1 });
  });

  it("an answer before the consent is refused; an unknown chart too", async () => {
    expect((await post("/api/charts/answer", { id: "teaser-editor", value: "rushes", answer: "~/Movies/x" })).status).toBe(409);
    expect((await post("/api/charts/consent", { id: "nope-chart" })).status).toBe(404);
  });

  it("a chart: revision 1 at the consent with its default value answered; the value step and the need step write into it", async () => {
    const c = await post("/api/charts/consent", { id: "teaser-editor" });
    expect(c.status, JSON.stringify(c.body)).toBe(200);
    expect(c.body).toMatchObject({ chart: "teaser-editor", revision: 1, written: true });
    const file = releaseFile(env.ALTA_USER_HOME, "teaser-editor");
    expect(statSync(file).mode & 0o777).toBe(0o600);
    // The value has a default: written at the consent, shown with "change" (alta-chart §4). The mind is asked (nothing
    // connected): not in the record.
    expect(rel("teaser-editor")).toMatchObject({ revision: 1, reason: "install", values: { rushes: "~/Movies/Alta/inbox" } });
    expect(rel("teaser-editor").bindings).toBeUndefined();
    let g = await game();
    expect(checkOf(g, { type: "chart", id: "teaser-editor", value: "rushes" })?.status).toBe("pass");
    expect(checkOf(g, { type: "chart", id: "teaser-editor", need: "mind" })?.status).toBe("fail");
    // A second consent changes nothing.
    expect((await post("/api/charts/consent", { id: "teaser-editor" })).body).toMatchObject({ written: false, revision: 1 });

    expect((await post("/api/charts/answer", { id: "teaser-editor", value: "nope", answer: "x" })).status).toBe(400);
    expect((await post("/api/charts/answer", { id: "teaser-editor", need: "mind", provider: "telegram" })).status).toBe(400);
    expect((await post("/api/charts/answer", { id: "teaser-editor", value: "rushes", answer: "~/Movies/Alta/rushes" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "teaser-editor", need: "mind", provider: "codex" })).status).toBe(200);
    // "change" before Ready: the same revision, rewritten (and its history record with it).
    expect((await post("/api/charts/answer", { id: "teaser-editor", need: "mind", provider: "claude" })).body).toMatchObject({ revision: 1 });
    expect(rel("teaser-editor")).toMatchObject({ revision: 1, values: { rushes: "~/Movies/Alta/rushes" }, bindings: { mind: "claude" } });
    const h = JSON.parse(readFileSync(join(chartState(env.ALTA_USER_HOME, "teaser-editor"), "releases/1.json"), "utf8"));
    expect(h.values).toEqual({ rushes: "~/Movies/Alta/rushes" });
    // Not a system chart: the owner's default is left alone.
    expect(JSON.parse(readFileSync(answers(), "utf8"))).toEqual({ language: "French" });
    g = await game();
    expect(checkOf(g, { type: "chart", id: "teaser-editor", value: "rushes" })?.status).toBe("pass");
    expect(checkOf(g, { type: "chart", id: "teaser-editor", need: "mind" })?.status).toBe("pass");
    const q = g.game.branches.flatMap((b: any) => b.quests).find((x: any) => x.uid === "core.teaser-editor.install");
    // The game draws a Change button on the done step: no "· change" in its words (alta template keeps them).
    expect(q.steps.find((s: any) => s.id === "need-mind").hint.en).toBe("Thinks with the Claude subscription");
    // Two waits for the game's cache to expire: more than the default 5 s on a busy machine.
  }, 20_000);

  it("alta-os (a system chart): its need answer is the owner's default, in the engine's answers file", async () => {
    const c = await post("/api/charts/consent", { id: "alta-os" });
    expect(c.status, JSON.stringify(c.body)).toBe(200);
    expect((await post("/api/charts/answer", { id: "alta-os", need: "mind", provider: "local" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "alta-os", need: "channel", provider: "inbox" })).status).toBe(200);
    expect(JSON.parse(readFileSync(answers(), "utf8"))).toEqual({ language: "French", model: "local", channel: "none" });
    expect(statSync(answers()).mode & 0o777).toBe(0o600);
    // embeddings: a choice of the owner (on the machine or online), not answered yet
    // database: no Postgres found on this machine, so Alta's own is bound with no question (rule 3)
    expect(rel("alta-os").bindings).toEqual({ mind: "local", channel: "inbox", rerank: "memory-order", database: "postgres-own" });
    // its answer is the owner's default too: the engine's word in the answers file, with the ranking that follows it
    expect((await post("/api/charts/answer", { id: "alta-os", need: "embeddings", provider: "voyage" })).status).toBe(200);
    expect(JSON.parse(readFileSync(answers(), "utf8"))).toEqual({ language: "French", model: "local", channel: "none", embeddings: "voyage", rerank: "voyage" });
    expect(rel("alta-os").bindings).toEqual({ mind: "local", channel: "inbox", embeddings: "voyage", rerank: "voyage-rerank", database: "postgres-own" });
    expect(existsSync(join(env.ALTA_USER_HOME, ".local/state/alta/charts/alta-os/releases/1.json"))).toBe(true);
  });

  it("alta-os: the mind it picked is not connected by the pick; its sign-in step stays, before the bind", async () => {
    // Codex: no other release binds it (teaser-editor's Claude counts as connected).
    expect((await post("/api/charts/answer", { id: "alta-os", need: "mind", provider: "codex" })).status).toBe(200);
    const g = await game();
    const wake = g.game.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === "core.wake");
    const ids = wake.steps.map((s: any) => s.id);
    expect(ids).toContain("signin-need-codex");
    expect(ids.indexOf("signin-need-codex")).toBe(ids.indexOf("need-mind") + 1);
    expect(ids.indexOf("part-bind-need-mind")).toBe(ids.indexOf("signin-need-codex") + 1);
  });
});
