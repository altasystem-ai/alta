// Removing a space (RFC 0020 §10, RFC 0022): its standing agreements end, journaled `ended`, and its open decisions
// close as `gone`, even when no instance's own removal ended or closed them (a removed instance's agreement left in the
// file, a todo or a block of the space left behind). The other spaces keep theirs. A temporary home.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);
const json = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const NOW = "2026-12-14T12:00:00.000Z";

const agreement = (id: string, space: string | undefined) => ({
  id, ...(space ? { space } : {}), chart: "social-posts", flow: "weekly-posts", step: "review-drafts", answer: "yes",
  limits: { uses: 3, per: "7d" }, until: "2027-01-31T23:59:59Z", digest: "9".repeat(64), givenAt: "2026-12-14T10:02:00Z",
});
const todo = (space: string) => ({ space, chart: "social-posts", step: "need-channel", title: { en: "Connect the channel", fr: "Brancher le canal" }, needs: "person" });

describe("removing a space ends what it holds in the owner's queue", () => {
  let route: any, build: any;
  beforeAll(async () => {
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: [
      { id: "default", title: "This machine", createdAt: "2026-12-14T01:00:00Z" }, { id: "atelier", title: "Atelier", createdAt: "2026-12-14T01:00:00Z" }] }));
    // No instance is left in the space; its agreement and its todo were left behind all the same.
    writeFileSync(join(HOME, ".config/alta/agreements.json"), JSON.stringify({ schema: "alta.agreements/0.1", paused: false,
      agreements: [agreement("a_atelier1", "atelier"), agreement("a_default1", "default")] }));
    mkdirSync(join(HOME, ".local/state/alta"), { recursive: true });
    writeFileSync(join(HOME, ".local/state/alta/system.json"), JSON.stringify({ todo: [todo("atelier"), todo("default")] }));
    build = await import("../server/decisions/build.mjs" as any);
    route = await import("../server/routes/spaces.mjs" as any);
  });

  const blocks = async () => [
    { space: "atelier", key: "offer", title: { en: "Offer", fr: "Offre" }, since: "2026-12-14T09:00:00Z" },
    { space: "default", key: "offer", title: { en: "Offer", fr: "Offre" }, since: "2026-12-14T09:00:00Z" },
  ];

  it("while the space is there, its items are open", async () => {
    const q = await build.buildOnce({ blocks, say: () => {} }, NOW, HOME);
    expect(q.open.map((d: any) => d.id).sort()).toEqual(["block:atelier:offer", "block:default:offer", "todo:atelier/social-posts:need-channel", "todo:default/social-posts:need-channel"]);
  });

  it("once removed: its agreements end (journaled), its items close as gone by the engine; default keeps its own", async () => {
    const { plan } = (await import("../server/spaces/store.mjs" as any)).removePlan("atelier", HOME);
    const r = await route.remove("atelier", plan.digest);
    expect(r.removed).toMatchObject({ id: "atelier", agreementsEnded: 1 });
    expect(json(join(HOME, ".config/alta/agreements.json")).agreements.map((a: any) => a.id)).toEqual(["a_default1"]);
    const lines = readFileSync(join(HOME, ".local/state/alta/decisions/journal.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
    expect(lines).toContainEqual(expect.objectContaining({ verb: "agreement", agreement: "a_atelier1", result: "ended" }));
    expect(lines.some((l: any) => l.agreement === "a_default1")).toBe(false);

    const said: any[] = [];
    const q = await build.buildOnce({ blocks, say: (e: any) => said.push(e) }, "2026-12-14T12:01:00.000Z", HOME);
    expect(q.open.map((d: any) => d.id).sort()).toEqual(["block:default:offer", "todo:default/social-posts:need-channel"]);
    const closed = Object.fromEntries(q.closed.map((c: any) => [c.id, c]));
    expect(closed["block:atelier:offer"]).toMatchObject({ outcome: "gone", by: "engine", space: "atelier" });
    expect(closed["todo:atelier/social-posts:need-channel"]).toMatchObject({ outcome: "done", by: "engine", space: "atelier" });
    expect(said.filter(e => e.name === "decision.closed").map(e => e.data.decision).sort()).toEqual(["block:atelier:offer", "todo:atelier/social-posts:need-channel"]);
  });

  it("ending the agreements of a space that has none, or of the machine scope, changes nothing", async () => {
    const A = await import("../server/decisions/agreements.mjs" as any);
    expect(A.endSpace("atelier", NOW, HOME)).toBe(0);
    expect(A.endSpace("machine", NOW, HOME)).toBe(0);
    expect(json(join(HOME, ".config/alta/agreements.json")).agreements).toHaveLength(1);
  });

  it("an answer given before a build that fails still closes its item at the next one", async () => {
    const { noteBlockAnswer, answeredPath } = await import("../server/decisions/store.mjs" as any);
    noteBlockAnswer({ space: "default", key: "offer", event: "knowledge.block.confirmed", at: "2026-12-14T12:02:00.000Z" }, HOME);
    const failing = { blocks: async () => [], say: () => {}, tz: () => { throw new Error("no zone"); } };
    await expect(build.buildOnce(failing, "2026-12-14T12:03:00.000Z", HOME)).rejects.toThrow("no zone");
    expect(readFileSync(answeredPath(HOME), "utf8").trim().split("\n")).toHaveLength(1);
    const q = await build.buildOnce({ blocks: async () => [], say: () => {} }, "2026-12-14T12:04:00.000Z", HOME);
    expect(q.closed.find((c: any) => c.id === "block:default:offer")).toMatchObject({ outcome: "confirmed", by: "owner" });
    expect(existsSync(answeredPath(HOME))).toBe(false);
  });
});
