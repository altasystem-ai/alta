// An agent to talk with gets its own place on its channel (RFC 0087): the step of the plan, its check on OpenClaw, and the
// words that say where to write to it.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { fromShort, shortFolderOf } from "../core/charts/short";
import { installPlan } from "../core/charts/plan";
import { bind } from "../core/charts/needs";
import { checkKey, checkProblems } from "../core/steps/checks";
import { checkRuntime } from "../core/runtimes/runtime";
import { runtimeById } from "../core/runtimes/registry";
import { chartGuideOf, placesOf } from "../packages/ui-core/src";
import { readChartFolder } from "../packages/sdk/src/node";
import { sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "alta-place-"));
Object.assign(process.env, sandboxEnv(home), { FAKE_OPENCLAW_CHANNELS: "telegram" });
afterAll(() => rmSync(home, { recursive: true, force: true }));
const { oc } = await import("../runtimes/openclaw/lib/oc.mjs" as any);
const { default: channel, forget } = await import("../runtimes/openclaw/checks/channel.mjs" as any);

const chart = (id: string): any => fromShort(JSON.parse(readFileSync(new URL(`../modules/${id}/chart.json`, import.meta.url), "utf8")), shortFolderOf(readChartFolder(join("modules", id))));
const host = { os: "macos", arch: "arm64", hosted: false } as any;
const steps = (id: string, on: string, o: any = {}) => {
  const c = chart(id), picked = { channel: on };
  const bindings = { ...bind(c, {}, host), channel: { ...bind(c, {}, host).channel, status: "bound", provider: on } } as any;
  return installPlan(c, { host, bindings, values: { audio: "local", ...picked }, runtime: "openclaw", ...o }).install.steps;
};
const place = (...a: [string, string, any?]) => steps(...a).find(s => /^place-/.test(s.id)) as any;

describe("the step that gives an agent its place", () => {
  it("Telegram: its topic, optional, after the agent is made, with where to write to it", () => {
    const all = steps("ideation", "telegram"), at = all.findIndex(s => s.id === "place-ideation");
    expect(all[at]).toMatchObject({ kind: "action", optional: true, run: { do: "channel.topics", args: { channel: "telegram" } }, check: { type: "channel", id: "telegram", agent: "ideation" } });
    expect((all[at] as any).hint.fr).toBe("Pour parler à Idéation : dans Telegram, dans le groupe avec le bot, sujet « Idéation ».");
    expect(at).toBeGreaterThan(all.findIndex(s => (s as any).run?.do === "agent.create"));
    expect(at).toBeLessThan(all.findIndex(s => s.id === "ready-1"));
  });
  it("the hint gives the one name the place has on the channel: the agent's, in the owner's language", () => {
    const hint = (language: string) => place("ideation", "telegram", { sources: { owner: { language } } }).hint;
    expect(hint("English")).toEqual({ en: "To talk with Ideation: in Telegram, in the group with the bot, topic “Ideation”.", fr: "Pour parler à Idéation : dans Telegram, dans le groupe avec le bot, sujet « Ideation »." });
    expect(hint("French").en).toContain("topic “Idéation”");
  });
  it("the recap says the Telegram group is asked, until the agent has its topic", () => {
    const c = chart("ideation");
    const rows = (on: string, status = "fail") => {
      const all = steps("ideation", on), st = all.find(s => s.id === "place-ideation") as any;
      const g = { checks: { [checkKey(st.check)]: { status } }, game: { branches: [{ quests: [{ uid: "core.ideation.install", steps: all }] }] } };
      return (chartGuideOf(g, ["ideation"], [{ ...c, needs: { channel: { status: "bound", provider: on } } }] as any) as any).screens.install.filter((r: any) => r.id === "ideation-place-ideation");
    };
    expect(rows("telegram")).toMatchObject([{ steps: ["ideation/place-ideation"], asks: { fr: "Le groupe Telegram avec le bot, s’il n’existe pas encore" } }]);
    expect(rows("telegram", "pass")).toEqual([]);
    expect(rows("whatsapp")).toEqual([]);
    // The channel still asked: the line comes with the answer Telegram only.
    const all = steps("ideation", "telegram"), g = { checks: {}, game: { branches: [{ quests: [{ uid: "core.ideation.install", steps: all }] }] } };
    const open = (chartGuideOf(g, ["ideation"], [{ ...c, needs: { channel: { status: "choose", provider: "telegram", candidates: ["telegram", "whatsapp"] } } }] as any) as any).screens.install.find((r: any) => r.id === "ideation-place-ideation");
    expect(open?.when).toEqual({ step: "ideation/need-channel", is: ["telegram"] });
  });
  it("WhatsApp: a group for this agent alone; Discord and Slack: its channel", () => {
    expect(place("ideation", "whatsapp").run).toEqual({ do: "channel.topics", args: { channel: "whatsapp", agents: "ideation" } });
    for (const on of ["discord", "slack"]) expect(place("doctor", on).run).toEqual({ do: "channel.rooms", args: { channel: on } });
  });
  it("in a space, by its runtime name", () => {
    expect(place("ideation", "whatsapp", { space: "studio" })).toMatchObject({ run: { args: { agents: "studio--ideation" } }, check: { agent: "studio--ideation" } });
  });
  it("none on a runtime with no places, for the main agent, for a group of the space, or for an agent nobody talks with", () => {
    expect(place("doctor", "telegram")).toBeTruthy();
    expect(place("doctor", "telegram", { runtime: "hermes" })).toBeUndefined();
    expect(place("doctor", "telegram", { onMain: ["doctor"] })).toBeUndefined();
    expect(place("doctor", "telegram", { space: "studio", talk: { channel: "team" } })).toBeUndefined();
    expect(place("social-media", "telegram")).toBeUndefined();
    expect(place("doctor", "inbox")).toBeUndefined();
  });
  it("a manifest's places are channels it provides", () => {
    const m = runtimeById("openclaw")!;
    expect(checkRuntime(m)).toEqual([]);
    expect(checkRuntime({ ...m, places: ["telegram", "pigeon"] }).map(p => p.at)).toEqual(["places"]);
  });
  it("the page says where to write once the check passes", () => {
    const st = place("ideation", "telegram");
    const game = (status: string) => ({ checks: { [checkKey(st.check)]: { status } }, game: { branches: [{ quests: [{ uid: "core.ideation.install", steps: [st] }] }] } });
    expect(placesOf(game("pass"), "ideation")).toEqual([{ step: "place-ideation", title: st.title, hint: st.hint, done: true }]);
    expect(placesOf(game("fail"), "ideation")[0].done).toBe(false);
  });
});

describe("channel { id, agent } on OpenClaw", () => {
  const read = (id: string, agent: string) => { forget(); return channel({ type: "channel", id, agent }, { openclaw: process.env.ALTA_OPENCLAW ?? "openclaw" }); };
  it("passes once a topic, or a group, goes to the agent", async () => {
    expect(checkProblems("x", { type: "channel", id: "telegram", agent: "ideation" } as any)).toEqual([]);
    expect(await read("telegram", "ideation")).toMatchObject({ status: "fail" });
    await oc(["config", "set", "channels.telegram.groups.-1001234567890.topics.7.agentId", "ideation"]);
    expect(await read("telegram", "ideation")).toMatchObject({ status: "pass" });
    expect(await read("telegram", "doctor")).toMatchObject({ status: "fail" });
    await oc(["config", "set", "bindings", JSON.stringify([{ agentId: "doctor", match: { channel: "telegram", peer: { kind: "group", id: "-1001234567891" } } }]), "--strict-json"]);
    expect(await read("telegram", "doctor")).toMatchObject({ status: "pass" });
  });
});
