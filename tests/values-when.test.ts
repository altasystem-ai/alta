// A value asked for one answer of another only (`values.<id>.when`, RFC 0058). On 2026-12-24, adding Briefs with "No
// audio brief" still asked which voice reads it.
import { describe, expect, it } from "vitest";
import { chartProblems, type Chart } from "../core/charts/chart";
import { installPlan } from "../core/charts/plan";
import { afterAnswer, chosenProblems, holds, prefilled, revisedValues, withDefaults, type Value } from "../core/charts/values";
import { broughtBy } from "../packages/ui-core/src/flows/screens";
import { modelWords, setupUses } from "../packages/ui-core/src/flows/charts";

const t = (en: string) => ({ en, fr: en });
const values: Record<string, Value> = {
  channel: { kind: "choice", label: t("Where"), default: "none", choices: ["none", "telegram"].map(id => ({ id, label: t(id) })) },
  voice: { kind: "choice", label: t("Voice"), choices: [{ id: "local", label: t("Local"), recommended: true }, { id: "cloud", label: t("Cloud") }], when: { value: "channel", is: ["telegram"] } },
  speed: { kind: "number", label: t("Speed"), default: 1, when: { value: "channel", is: ["telegram"] } },
};

describe("values.<id>.when", () => {
  it("with another answer, the value has none, not even its default, and a condition on it does not hold", () => {
    expect(withDefaults(values)).toEqual({ channel: "none" });
    expect(withDefaults(values, { voice: "cloud" })).toEqual({ channel: "none" });
    expect(holds({ value: "voice", is: ["local"] }, withDefaults(values))).toBe(false);
    expect(withDefaults(values, { channel: "telegram" })).toEqual({ channel: "telegram", voice: "local", speed: 1 });
    expect(prefilled(values)).toEqual({ channel: "none" });
    expect(prefilled(values, {}, { channel: "telegram" })).toEqual({ channel: "none", speed: 1 });
    expect(revisedValues(values)).toEqual({ channel: "none" });
  });
  it("it is required only with that answer, and leaves the release when the answer changes", () => {
    const noDefault = { ...values, voice: { ...values.voice, choices: values.voice.choices!.map(({ recommended: _, ...c }) => c) } };
    expect(chosenProblems(noDefault, { channel: "none" })).toEqual([]);
    expect(chosenProblems(noDefault, { channel: "telegram" })).toEqual(["voice: a value is needed"]);
    expect(afterAnswer(values, { channel: "telegram", voice: "cloud" }, "channel", "none")).toEqual({ channel: "none" });
  });
  it("the plan asks it once that answer is given, or in its place for a page that asks in a row", () => {
    const c = { schema: "alta.chart/engine", id: "x-chart", version: "0.1.0", kind: "module", title: t("X"), values, parts: [] } as unknown as Chart;
    const asks = (o: object) => installPlan(c, o).install.steps.map(s => s.id).filter(x => x.startsWith("value-"));
    expect(asks({})).toEqual(["value-channel"]);
    expect(asks({ values: { channel: "telegram" } })).toEqual(["value-channel", "value-voice", "value-speed"]);
    expect(asks({ asking: true })).toEqual(["value-channel", "value-voice", "value-speed"]);
  });
  it("lint: another value of the chart, always asked, with its answers", () => {
    const w = (when: unknown, more: object = {}) => chartProblems({ schema: "alta.chart/engine", id: "x-chart", version: "0.1.0", kind: "module", values: { ...values, ...more, voice: { ...values.voice, when } } }).filter(p => p.field === "values.voice.when").map(p => p.rule);
    expect(w({ value: "channel", is: ["telegram"] })).toEqual([]);
    for (const bad of [{ value: "channel", is: ["paper"] }, { value: "nothing", is: ["x"] }, { value: "voice", is: ["local"] }, { need: "mind" }, "channel"]) expect(w(bad), JSON.stringify(bad)).toEqual(["chart.when"]);
    expect(w({ value: "speed", is: [1] })).toEqual(["chart.when"]);
  });
  it("on the screens, what a question left out would bring is left out too", () => {
    const g = { questions: [{ id: "a", title: t("a"), asks: [{ step: "x/value-channel" }] }, { id: "b", title: t("b"), asks: [{ step: "x/value-voice" }], when: { step: "x/value-channel", is: ["telegram"] } }], install: [] };
    const key = { step: "x/value-voice", is: ["cloud"] };
    expect(broughtBy(g, key, { "x/value-channel": "telegram", "x/value-voice": "cloud" })).toBe(true);
    expect(broughtBy(g, key, { "x/value-channel": "none", "x/value-voice": "cloud" })).toBe(false);
  });
});

describe("what the main agent does, said by its name", () => {
  it("the model in words", () => {
    expect(["anthropic/claude-opus-5-5", "anthropic/claude-sonnet-5-20260101", "openai/gpt-6", "ollama/qwen3.5:9b"].map(modelWords)).toEqual(["Claude Opus 5.5", "Claude Sonnet 5", "GPT-6", "qwen3.5:9b"]);
  });
  it("first in what the chart uses, only for a chart whose work is the main agent's", () => {
    const c = { id: "x", main: { times: [] } } as never;
    expect(setupUses(c, [], null, { name: "Nova", model: "anthropic/claude-opus-5-5" })).toEqual([{ key: "main", title: { en: "Prepared by", fr: "Préparé par" }, named: "Nova · Claude Opus 5.5", connected: true }]);
    expect(setupUses(c)).toEqual([]);
    expect(setupUses({ id: "x" } as never, [], null, { name: "Nova" })).toEqual([]);
  });
});
