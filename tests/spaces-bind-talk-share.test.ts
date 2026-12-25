// What a space shares with its instances (RFC 0020 §8, §9): its defaults per need kind (rule 4 of `bind`, written by
// the lead's need step), its channel groups (the release's `talk`, the connection steps run for the group), and a
// shared MCP server (registered once per space, never a conflict between the instances that declare it the same way).
// Pure functions first, then the owner's server in a temporary home with ALTA_SANDBOX=1 (nothing runs).
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { chartWithoutPlugins } from "./helpers/chart";
import { sandboxEnv } from "./helpers/server";
import { ownerConflicts, sharedHeld, sharedWith, usedLast } from "../core/charts/owners";
import { installPlan, planProblems } from "../core/charts/plan";
import { talkAfterChange, talkFor, talkOfInstance, type Talk } from "../core/spaces/spaces";
import { readJson, writtenAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const read = (f: string) => readJson(f);
const LEAD = chartWithoutPlugins("examples/chart-agent/space-lead");
/** Another chart of the space that declares the same shared server, with no role. */
const deskOf = (lead: any) => {
  const c = structuredClone(lead);
  c.id = "posts-desk"; delete c.space; c.agents[0].id = "desk"; c.parts[0].id = "desk"; c.parts[0].args.agent = "desk";
  c.parts[0].proof = [{ type: "agent", id: "desk" }]; c.proofs = { installed: [{ type: "agent", id: "desk" }], ready: [{ type: "agent", id: "desk" }] };
  c.title = { en: "Posts desk", fr: "Bureau des publications" };
  c.agents[0].files = ["SOUL.md"];
  return c;
};
const OTHER = deskOf(LEAD);
const CHARTS = mkdtempSync(join(tmpdir(), "alta-charts-"));
cpSync(join(ROOT, "examples/chart-agent/space-lead"), join(CHARTS, "space-lead"), { recursive: true });
cpSync(join(ROOT, "examples/chart-agent/space-lead"), join(CHARTS, "posts-desk"), { recursive: true });
{
  const c = writtenAt(join(CHARTS, "posts-desk")), { director } = c.agents, { space: _, ...engine } = c.extensions["ai.altasystem.engine"];
  writeFileSync(join(CHARTS, "posts-desk/chart.json"), JSON.stringify({ ...c, name: "posts-desk", displayName: { en: "Posts desk", fr: "Bureau des publications" }, agents: { desk: director }, extensions: { "ai.altasystem.engine": engine } }, null, 2));
}
const env = sandboxEnv(undefined, { ALTA_CHARTS: CHARTS });
const HOME = env.ALTA_USER_HOME;
const GROUPS: Talk[] = [{ id: "heads", title: "Heads", provider: "telegram", for: "lead" }, { id: "crew", title: "Crew", provider: "telegram", for: "members" }];

describe("a shared server of the space (pure)", () => {
  it("is no conflict between two instances that declare it, and is registered by the first", () => {
    expect(ownerConflicts(OTHER, [LEAD])).toEqual([]);
    expect(sharedHeld(OTHER, [LEAD])).toEqual(["posts"]);
    expect(sharedWith(OTHER, [LEAD])).toEqual({ "mcp:posts": "space-lead" });
    // A server of the same id that is not shared stays one owner's
    const own = structuredClone(OTHER); delete own.mcp.posts.share;
    expect(ownerConflicts(own, [LEAD]).map(x => x.id)).toEqual(["posts"]);
    expect(sharedHeld(own, [LEAD])).toEqual([]);
  });

  it("makes the later instance's step a check, with no secret asked", () => {
    const plan = installPlan(OTHER, { space: "atelier-nord", sharedHeld: ["posts"] });
    const step = plan.install.steps.find(s => s.id === "part-mcp-posts")!;
    expect(step.kind).toBe("check");
    expect(step.check).toEqual({ type: "mcp", server: "atelier-nord--posts" });
    expect(step.title.en).toBe("Use the space's MCP server posts");
    expect((step as { inputs?: unknown }).inputs).toBeUndefined();
    expect(planProblems(plan)).toEqual([]);
    // Its removal leaves the server in place while the other instance declares it
    const kept = installPlan(OTHER, { space: "atelier-nord", sharedHeld: ["posts"], keep: { "mcp:posts": "space-lead" } });
    expect(kept.remove.steps.map(s => s.id)).not.toContain("undo-mcp-posts");
    // The first instance registers it, its key asked
    const first = installPlan(LEAD, { space: "atelier-nord" }).install.steps.find(s => s.id === "part-mcp-posts")!;
    expect(first.kind).toBe("action");
    expect(first.run).toMatchObject({ do: "mcp.add", args: { server: "posts", chart: "space-lead", space: "atelier-nord" } });
  });
});

describe("a shared server an instance only uses (pure)", () => {
  /** A chart of the space that uses the lead's server, declaring none. */
  const USER = (() => { const c = structuredClone(OTHER); c.id = "posts-reader"; delete c.mcp; c.space = { uses: ["mcp:posts"] }; return c; })();
  it("is kept by its declarer's removal while the user is installed", () => {
    expect(sharedWith(LEAD, [USER])).toEqual({ "mcp:posts": "posts-reader" });
    const plan = installPlan(LEAD, { space: "atelier-nord", keep: sharedWith(LEAD, [USER]) });
    expect(plan.remove.steps.map(s => s.id)).not.toContain("undo-mcp-posts");
    // A declarer with nobody else: its removal takes the server away
    expect(sharedWith(LEAD, [])).toEqual({});
    expect(installPlan(LEAD, { space: "atelier-nord" }).remove.steps.map(s => s.id)).toContain("undo-mcp-posts");
  });
  it("is taken away by the last user's removal once its declarer is gone", () => {
    expect(usedLast(USER, [LEAD])).toEqual([]);
    expect(usedLast(USER, [OTHER])).toEqual([]);
    expect(usedLast(USER, [structuredClone(USER), OTHER].map((c, i) => (i === 0 ? { ...c, id: "posts-two" } : c)))).toEqual([]);
    expect(usedLast(USER, [])).toEqual(["posts"]);
    const plan = installPlan(USER, { space: "atelier-nord", usedLast: ["posts"] });
    const step = plan.remove.steps.find(s => s.id === "undo-uses-posts")!;
    expect(step.run).toEqual({ do: "mcp.remove", args: { chart: "posts-reader", server: "posts", space: "atelier-nord" } });
    expect(step.title.fr).toBe("Retirer le serveur MCP posts de l'espace");
    expect(planProblems(plan)).toEqual([]);
  });
});

describe("the channel groups of a space (pure)", () => {
  it("send the lead's instance to a group for the lead, a member's to one for the members", () => {
    expect(talkFor(GROUPS, true)?.id).toBe("heads");
    expect(talkFor(GROUPS, false)?.id).toBe("crew");
    expect(talkFor([{ ...GROUPS[0], for: "all" }], false)?.id).toBe("heads");
    expect(talkFor(undefined, true)).toBeUndefined();
    const b = { channel: { kind: "channel", provider: "telegram", status: "bound" }, other: { kind: "channel", provider: "inbox", status: "bound" }, mind: { kind: "mind", provider: "claude", status: "bound" } };
    expect(talkOfInstance(GROUPS, true, b)).toEqual({ channel: "heads" });
    expect(talkOfInstance([], true, b)).toEqual({});
  });

  it("move a channel need's group with its provider: the first group of the new provider for the role, else none", () => {
    const more: Talk[] = [...GROUPS, { id: "desk", title: "Desk", provider: "inbox", for: "members" }];
    expect(talkAfterChange(more, false, { channel: "crew", other: "crew" }, "channel", "inbox")).toEqual({ channel: "desk", other: "crew" });
    expect(talkAfterChange(more, true, { channel: "heads" }, "channel", "inbox")).toEqual({});
    expect(talkAfterChange(more, false, {}, "channel", "telegram")).toEqual({ channel: "crew" });
    expect(talkAfterChange(undefined, false, undefined, "channel", "telegram")).toEqual({});
  });
  it("run the bot's connection for the group, then the group step: no DM pairing, the agent's route proven", () => {
    const setup = { owner: { mind: "claude", channel: "telegram" } };
    const grouped = installPlan(LEAD, { space: "atelier-nord", setup, talk: { channel: "heads" } });
    expect(planProblems(grouped)).toEqual([]);
    const steps = grouped.install.steps;
    const connect = steps.find(s => s.run?.do === "channel.connect")!;
    expect(connect.run!.args).toMatchObject({ channel: "telegram", space: "atelier-nord", talk: "heads" });
    expect(connect.check).toEqual({ type: "channel", id: "telegram" });
    expect(steps.some(s => s.run?.do === "channel.pair-approve")).toBe(false);
    const group = steps.find(s => s.run?.do === "channel.group")!;
    expect(group.run!.args).toMatchObject({ channel: "telegram", group: "atelier-nord--heads", agent: `atelier-nord--${LEAD.agents[0].id}`, topic: "new" });
    expect(group.check).toEqual({ type: "channel", id: "telegram", group: "atelier-nord--heads", agent: `atelier-nord--${LEAD.agents[0].id}` });
    expect(steps.indexOf(group)).toBeGreaterThan(steps.indexOf(connect));
    // Without a group, a provider already connected asks for no connection step (where another chart carries its proof)
    expect(installPlan(LEAD, { space: "atelier-nord", setup, carries: () => false }).install.steps.some(s => s.run?.do === "channel.connect")).toBe(false);
  });

  it("are handed to the adapter as the bind's group", async () => {
    Object.assign(process.env, env);
    const { groupArgs } = await import("../server/exec/channel-connect.mjs" as any);
    expect(groupArgs({ channel: "telegram", space: "atelier-nord", talk: "heads" })).toEqual({ group: "atelier-nord--heads" });
    expect(groupArgs({ channel: "telegram", space: "default", talk: "heads" })).toEqual({ group: "heads" });
    expect(groupArgs({ channel: "telegram" })).toBeUndefined();
  });
});

describe("on the owner's server", () => {
  const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
  const spacesFile = () => join(HOME, ".config/alta/spaces.json");
  let R: any, C: any;

  beforeAll(async () => {
    Object.assign(process.env, env);
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    // The owner's own default channel is the inbox; the space chose Telegram, with its groups.
    writeFileSync(join(HOME, ".config/alta/onboarding.json"), JSON.stringify({ channel: "none", default_model: "claude" }));
    writeFileSync(spacesFile(), JSON.stringify({ format: "alta.spaces/0.1", spaces: [
      { id: "default", title: "This machine", createdAt: "2026-12-14T01:00:00Z" },
      { id: "atelier-nord", title: "Atelier Nord", createdAt: "2026-12-14T01:00:00Z", bindings: { channel: "telegram" }, talk: GROUPS }] }));
    R = await import("../server/lib/releases.mjs" as any);
    C = await import("../server/lib/charts.mjs" as any);
  });

  it("binds a need of an instance to the space's choice before the owner's (rule 4)", () => {
    expect(C.ownerSetup().owner.channel).toBe("inbox");
    expect(C.ownerSetup({ space: "atelier-nord" }).owner.channel).toBe("telegram");
    expect(C.ownerSetup({ space: "machine" }).owner.channel).toBe("inbox");
    const there = R.template({ id: "space-lead", space: "atelier-nord" }, mac);
    expect(there.bindings.channel).toMatchObject({ provider: "telegram", rule: 4 });
    const here = R.template({ id: "space-lead" }, mac);
    expect(here.bindings.channel).toMatchObject({ provider: "inbox", rule: 4 });
  });

  it("keeps the instance's channel group in its release, and plans its connection for the group", async () => {
    const t = R.template({ id: "space-lead", space: "atelier-nord" }, mac);
    const connect = t.plan.install.steps.find((s: any) => s.run?.do === "channel.connect");
    expect(connect.run.args).toMatchObject({ space: "atelier-nord", talk: "heads" });
    const c = await R.consent({ id: "space-lead", space: "atelier-nord" }, mac);
    expect(c).toMatchObject({ written: true, space: "atelier-nord" });
    expect(read(join(HOME, ".local/state/alta/spaces/atelier-nord/charts/space-lead/release.json")).talk).toEqual({ channel: "heads" });
  });

  it("makes the lead's need answer the space's choice of the kind", async () => {
    const b = R.template({ id: "space-lead", space: "atelier-nord" }, mac).bindings.mind;
    const p = b.candidates.find((x: string) => x !== "claude") ?? b.candidates[0];
    await R.answer({ id: "space-lead", space: "atelier-nord", need: "mind", provider: p }, mac);
    expect(read(spacesFile()).spaces[1].bindings).toEqual({ channel: "telegram", mind: p });
    // The owner's own default is left as it is
    expect(read(join(HOME, ".config/alta/onboarding.json")).default_model).toBe("claude");
  });

  it("registers a shared server once: the second instance that declares it checks it is there", async () => {
    const t = R.template({ id: "posts-desk", space: "atelier-nord" }, mac);
    expect(t.refused).toBeUndefined();
    const step = t.plan.install.steps.find((s: any) => s.id === "part-mcp-posts");
    expect(step).toMatchObject({ kind: "check", check: { type: "mcp", server: "atelier-nord--posts" } });
    const c = await R.consent({ id: "posts-desk", space: "atelier-nord" }, mac);
    expect(c).toMatchObject({ written: true });
    // A member's instance goes to the members' group
    expect(read(join(HOME, ".local/state/alta/spaces/atelier-nord/charts/posts-desk/release.json")).talk).toEqual({ channel: "crew" });
    // The lead's plan still registers it, and its removal leaves it while the desk declares it
    const lead = R.installedCharts(mac).find((x: any) => x.chart.id === "space-lead");
    const plan = installPlan(lead.chart, lead.options);
    expect(plan.install.steps.find(s => s.id === "part-mcp-posts")?.kind).toBe("action");
    expect(plan.remove.steps.map(s => s.id)).not.toContain("undo-mcp-posts");
  });

  it("adds a group to a space: refused twice, past four, and as a second group of a provider the runtime keeps one of", async () => {
    const S = await import("../server/spaces/store.mjs" as any);
    const add = (g: any, several = () => true) => S.addTalk("atelier-nord", g, { several }, HOME);
    const refused = (g: any, reason: string, several?: () => boolean) => expect(() => add(g, several)).toThrow(expect.objectContaining({ status: 409, body: expect.objectContaining({ reason }) }));
    refused({ id: "crew", title: "Crew again", provider: "telegram", for: "members" }, "TalkExists");
    refused({ id: "crew-two", title: "Crew two", provider: "telegram", for: "members" }, "TalkUnsupported", () => false);
    expect(() => add({ id: "Bad", title: "Bad", provider: "telegram", for: "all" })).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => add({ id: "mail", title: "Mail", provider: "ollama", for: "all" })).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => S.addTalk("nowhere", { id: "x", title: "X", provider: "inbox", for: "all" }, {}, HOME)).toThrow(expect.objectContaining({ status: 404 }));
    // inbox needs nothing to connect: a second one is never refused for the runtime
    expect(add({ id: "desk", title: "Desk", provider: "inbox", for: "members" }, () => false).space.talk.map((t: any) => t.id)).toEqual(["heads", "crew", "desk"]);
    expect(add({ id: "crew-two", title: "Crew two", provider: "telegram", for: "members" }).space.talk).toHaveLength(4);
    refused({ id: "fifth", title: "Fifth", provider: "inbox", for: "all" }, "TalkFull");
  });

  it("sends a channel need of an instance to another group of its space, of the provider it is bound to", async () => {
    const r = await R.answer({ id: "posts-desk", space: "atelier-nord", need: "channel", talk: "crew-two" }, mac);
    expect(r).toMatchObject({ ok: true, need: "channel", talk: "crew-two" });
    expect(read(join(HOME, ".local/state/alta/spaces/atelier-nord/charts/posts-desk/release.json")).talk).toEqual({ channel: "crew-two" });
    const bad = (talk: string, msg: RegExp) => expect(R.answer({ id: "posts-desk", space: "atelier-nord", need: "channel", talk }, mac)).rejects.toMatchObject({ status: 400, message: expect.stringMatching(msg) });
    await bad("nowhere", /not a channel group of atelier-nord/);
    await bad("desk", /the group desk is of inbox; channel is bound to telegram/);
    await expect(R.answer({ id: "posts-desk", space: "atelier-nord", need: "channel", talk: "crew", provider: "telegram" }, mac)).rejects.toMatchObject({ status: 400 });
    // The plan's connection steps follow the group
    const desk = R.installedCharts(mac).find((x: any) => x.chart.id === "posts-desk");
    const steps = installPlan(desk.chart, desk.options).install.steps.filter((s: any) => s.run?.args?.talk);
    expect(steps.length).toBeGreaterThan(0);
    expect(steps.every((s: any) => s.run.args.talk === "crew-two")).toBe(true);
  });

  it("moves a channel need's group with the provider answered: to the space's group of it, else to none", async () => {
    const file = join(HOME, ".local/state/alta/spaces/atelier-nord/charts/posts-desk/release.json");
    await R.answer({ id: "posts-desk", space: "atelier-nord", need: "channel", provider: "inbox" }, mac);
    expect(read(file)).toMatchObject({ bindings: { channel: "inbox" }, talk: { channel: "desk" } });
    await R.answer({ id: "posts-desk", space: "atelier-nord", need: "channel", provider: "telegram" }, mac);
    expect(read(file)).toMatchObject({ bindings: { channel: "telegram" }, talk: { channel: "crew" } });
  });

  it("gives the adapter the space's label for a shared server, the chart's for any other", async () => {
    const { mcpInput } = await import("../server/runtimes/mcp-input.mjs" as any);
    for (const chart of ["space-lead", "posts-desk"]) {
      const i = mcpInput({ chart, server: "posts", space: "atelier-nord" });
      expect(i.error).toBeUndefined();
      expect(i).toMatchObject({ name: "atelier-nord--posts", owner: { chart, space: "atelier-nord", share: "space" } });
      expect(i.agents).toBeUndefined();
    }
    const alta = mcpInput({ chart: "posts-desk", server: "nope", space: "atelier-nord", state: "off" });
    expect(alta.error).toBeDefined();
  });
});
