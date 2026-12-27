// A need asked by a value of the chart (RFC 0064, core/charts/asked.ts).
import { describe, expect, it } from "vitest";
import { withAsked } from "../core/charts/asked";
import { chartProblems, widenings, type Chart } from "../core/charts/chart";
import { listingOf } from "../core/charts/listing";
import { bind } from "../core/charts/needs";
import { installPlan } from "../core/charts/plan";
import { requiredCharts } from "../core/charts/requires";
import { servicesFor } from "../core/charts/external";
import { chartAt } from "./helpers/charts";

const chart = chartAt("modules/briefing/chart.json") as Chart;
const HOST = { os: "macos", arch: "arm64", mode: "local", has: ["gui"], machine: { cpu: 8, memory: 64 * 2 ** 30, disk: 500 * 2 ** 30, gpu: true } } as const;
const steps = (values: Record<string, unknown>) => installPlan(chart, { host: HOST as never, values: { "delivery-target": "ipad", ...values } } as never).install.steps;
const rules = (c: unknown) => chartProblems(c).filter(p => p.rule === "chart.need-from" || p.rule === "chart.need-instead").map(p => `${p.rule} ${p.field}`);
const edit = (f: (c: any) => void) => { const c = JSON.parse(JSON.stringify(chart)); f(c); return c; };

describe("a need asked by a value", () => {
  it("each answer brings the connections of its provider, and nothing of another", () => {
    const signins = (v: Record<string, unknown>) => steps(v).filter(s => s.id.startsWith("signin-")).map(s => s.id);
    expect(signins({ "audio-channel": "none" })).toEqual([]);
    expect(signins({ "audio-channel": "telegram", audio: "local" })).toEqual(["signin-need-telegram", "signin-need-telegram-pair"]);
    // Slack names its person when it is connected: no code is asked.
    expect(signins({ "audio-channel": "slack", audio: "elevenlabs" })).toEqual(["signin-need-slack", "signin-need-elevenlabs-speech"]);
  });
  it("its question stays the value's: no need step, no default of the owner read", () => {
    expect(bind(chart, { owner: { channel: "telegram" } })).toEqual({});
    const ids = steps({ "audio-channel": "telegram", audio: "openai" }).map(s => s.id);
    expect(ids).toContain("value-audio-channel");
    expect(ids.some(x => x.startsWith("need-"))).toBe(false);
  });
  it("the first connection says what it is for", () => {
    const s = steps({ "audio-channel": "telegram", audio: "openai" }).find(x => x.id === "signin-need-telegram")!;
    expect(s.title).toMatchObject({ en: "Connect Telegram" });
    expect(s.hint).toMatchObject({ en: "Connect the Telegram bot. The audio brief arrives there.", fr: "Connecter le bot Telegram. Le brief audio y arrive." });
  });
  it("the service and the chart of an answer hold for that answer only", () => {
    const at = (v: Record<string, unknown>) => servicesFor(chart as never, v).map(s => s.id).filter(x => x.startsWith("need-"));
    expect(at({ "audio-channel": "discord", audio: "openai" })).toEqual(["need-discord", "need-openai-speech"]);
    expect(at({ "audio-channel": "none" })).toEqual([]);
    // The version the chart asks for stays; one it does not write is added.
    expect(requiredCharts(chart, { "audio-channel": "telegram", audio: "local" }).find(r => r.id === "local-voice")?.version).toBe(">=0.1.8");
    const bare = edit(c => { c.requires.charts = c.requires.charts.filter((r: any) => r.id !== "local-voice"); });
    expect(requiredCharts(bare, { "audio-channel": "telegram", audio: "local" }).some(r => r.id === "local-voice")).toBe(true);
    expect(requiredCharts(bare, { "audio-channel": "none" }).some(r => r.id === "local-voice")).toBe(false);
    expect(listingOf(chart).signins.find(s => s.id === "need-whatsapp")?.when).toEqual({ value: "audio-channel", is: ["whatsapp"] });
  });
  it("two needs of one kind, each asked by its own value: the provider of the second is connected too, and once", () => {
    const two = edit(c => {
      c.values["alert-channel"] = { ...c.values["audio-channel"], default: "none", required: false };
      c.needs["channel-alerts"] = { ...c.needs.channel, from: "$alert-channel" };
      c.values["second-voice"] = { ...c.values.audio };
      c.needs["speech-second"] = { ...c.needs.speech, from: "$second-voice" };
      c.requires.charts = c.requires.charts.filter((r: any) => r.id !== "local-voice");
    });
    const at = (v: Record<string, unknown>) => {
      const values = { "delivery-target": "ipad", audio: "elevenlabs", "second-voice": "elevenlabs", "audio-channel": "none", "alert-channel": "none", ...v };
      const s = installPlan(two, { host: HOST as never, values } as never).install.steps.map(x => x.id);
      return { signins: s.filter(x => x.startsWith("signin-")), services: servicesFor(two as never, values).map(x => x.id).filter(x => x.startsWith("need-telegram")), charts: requiredCharts(two, values).filter(r => r.id === "local-voice").length };
    };
    const voice = "signin-need-elevenlabs-speech";
    expect(at({ "audio-channel": "telegram" }).signins).toEqual(["signin-need-telegram", "signin-need-telegram-pair", voice].sort((a, b) => Number(a === voice) - Number(b === voice)));
    expect(at({ "alert-channel": "telegram" })).toMatchObject({ signins: expect.arrayContaining(["signin-need-telegram-channel-alerts", "signin-need-telegram-pair-channel-alerts"]), services: ["need-telegram-channel-alerts"] });
    expect(at({ "audio-channel": "telegram", "alert-channel": "telegram" }).signins.filter(x => /telegram/.test(x))).toEqual(["signin-need-telegram", "signin-need-telegram-pair"]);
    expect(at({ "audio-channel": "telegram", "second-voice": "local" }).charts).toBe(1);
    expect(at({ "audio-channel": "telegram", audio: "local", "second-voice": "local" }).charts).toBe(1);
    const once = JSON.parse(JSON.stringify(withAsked(two)));
    expect(JSON.parse(JSON.stringify(withAsked(once)))).toEqual(once);
  });
  it("written twice it changes nothing, and a chart with none is given back as it is", () => {
    const once = withAsked(chart);
    expect(withAsked(once)).toBe(once);
    const plain = JSON.parse(JSON.stringify(once));
    expect(JSON.parse(JSON.stringify(withAsked(plain)))).toEqual(plain);
    const none = edit(c => { delete c.needs; });
    expect(withAsked(none)).toBe(none);
  });
  it("a chart that wrote its sign-ins and services by hand asks for nothing more once a need brings them", () => {
    const hand = edit(c => {
      delete c.needs;
      c.signins.telegram = { use: "channel.connect", args: { channel: "telegram" }, proof: { type: "channel", id: "telegram" } };
      c.signins["telegram-pair"] = { use: "channel.pair-approve", args: { channel: "telegram" }, proof: { type: "channel", id: "telegram", state: "paired" } };
      c.external.services.push({ id: "telegram", name: "Telegram", hosts: ["api.telegram.org"], phase: ["run"], required: false, data: ["messages", "audio"] });
    });
    const wider = widenings(hand, chart);
    expect(wider.filter(x => /telegram/.test(x))).toEqual([]);
    expect(wider).toContain("sign-in channel.connect:slack");
  });
  it("lint: the choices are providers, and nothing else picks one", () => {
    expect(rules(chart)).toEqual([]);
    expect(rules(edit(c => { delete c.needs; }))).toEqual(["chart.need-instead values.audio-channel", "chart.need-instead values.audio", "chart.need-instead values.audio"]);
    expect(rules(edit(c => { c.needs.channel.from = "$nowhere"; }))).toContain("chart.need-from needs.channel.from");
    expect(rules(edit(c => { c.needs.channel.from = "$morning-time"; }))).toContain("chart.need-from needs.channel.from");
    expect(rules(edit(c => { c.values["audio-channel"].choices[1].id = "pigeon"; }))).toContain("chart.need-from values.audio-channel");
    expect(rules(edit(c => { c.needs.channel.features = ["voice"]; }))).toContain("chart.need-from values.audio-channel");
    expect(rules(edit(c => { c.needs.channel.accept = ["telegram"]; }))).toContain("chart.need-from needs.channel.accept");
    expect(rules(edit(c => { c.needs.mind = { from: "$audio" }; }))).toContain("chart.need-from needs.mind.from");
  });
});
