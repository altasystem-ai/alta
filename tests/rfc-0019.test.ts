// RFC 0019: what a catalog shows of a chart before it is added. `previews` (pictures and short sounds of the chart,
// following the choice being made), the need kinds `speech` and `transcription` with their providers, and a chart
// announced with `status: "soon"` (listed, never installable).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, previewKind } from "../core/charts/chart";
import { bind, bindingWords, canPick, NEED_DATA, NEED_KINDS, NEED_WHY, needService, provider, providersOf } from "../core/charts/needs";
import { installability, installPlan, needStep } from "../core/charts/plan";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { checkProblems } from "../core/steps/checks";
import { CHART_ROOT } from "../packages/sdk/src/chart-schema";
import { RULES } from "../packages/sdk/src/rules";
import { schemaFor, validateSchema } from "../packages/sdk/src/schemas";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const brief = (): any => chartAt(join(ROOT, "examples/chart-agent/morning-brief/chart.json"));
const rules = (c: unknown, env = {}) => [...new Set(chartProblems(c as never, env).filter(p => p.level !== "warning").map(p => p.rule))];
/** With the folder's files given, only the rules of previews (the example's other files are not listed). */
const fileRules = (c: unknown, env = {}) => rules(c, env).filter(r => r === "chart.previews");
const target = { kind: "choice", label: { en: "Where", fr: "Où" }, default: "paper", choices: [{ id: "paper", label: { en: "Paper", fr: "Papier" } }, { id: "phone", label: { en: "Phone", fr: "Téléphone" } }] };
const msgs = (c: unknown, env = {}) => chartProblems(c as never, env).filter(p => p.rule === "chart.previews" || p.rule === "chart.when").map(p => `${p.field}: ${p.msg}`);
const host = (gb: number): Host => ({ ...REF_HOSTS.local, machine: { memory: gb * 2 ** 30, disk: 200 * 2 ** 30 } }) as Host;
const files = (extra: Record<string, number>) => ({ "chart.json": { size: 10 }, ...Object.fromEntries(Object.entries(extra).map(([k, size]) => [k, { size }])) });
const caption = { en: "The morning brief.", fr: "Le point du matin." };

describe("previews", () => {
  it("a picture or a sound of the chart folder, with a caption in both languages", () => {
    const c = { ...brief(), previews: [{ file: "previews/morning.png", caption }, { file: "previews/voice.opus", caption }] };
    expect(rules(c)).toEqual([]);
    expect(fileRules(c, { files: files({ "previews/morning.png": 200_000, "previews/voice.opus": 400_000 }) })).toEqual([]);
    expect(previewKind("a.webp")).toBe("image");
    expect(previewKind("a.mp3")).toBe("audio");
    expect(previewKind("a.svg")).toBeUndefined();
  });
  it("never SVG, an address, a path that leaves the folder, a missing or too large file", () => {
    for (const file of ["a.svg", "https://example.com/a.png", "../a.png", "/a.png", "a.wav"]) expect(rules({ ...brief(), previews: [{ file, caption }] }), file).toContain("chart.previews");
    const one = (file: string, size: number) => fileRules({ ...brief(), previews: [{ file, caption }] }, { files: files({ [file]: size }) });
    expect(one("a.png", 513 * 1024)).toContain("chart.previews");
    expect(one("a.png", 512 * 1024)).toEqual([]);
    expect(one("a.mp3", 1025 * 1024)).toContain("chart.previews");
    expect(fileRules({ ...brief(), previews: [{ file: "b.png", caption }] }, { files: files({}) })).toContain("chart.previews");
  });
  it("1 to 6, each { file, caption, when? } and nothing else", () => {
    expect(rules({ ...brief(), previews: [] })).toContain("chart.previews");
    expect(rules({ ...brief(), previews: Array.from({ length: 7 }, (_, i) => ({ file: `p${i}.png`, caption })) })).toContain("chart.previews");
    expect(rules({ ...brief(), previews: [{ file: "a.png" }] })).toContain("chart.texts");
    expect(rules({ ...brief(), previews: [{ file: "a.png", caption: { en: "x" } }] })).toContain("chart.texts");
    expect(rules({ ...brief(), previews: [{ file: "a.png", caption, url: "x" }] })).toContain("chart.unknown-key");
  });
  it("when follows a value or a need; an unknown value or need is refused", () => {
    const withTarget = { ...brief(), values: { ...brief().values, target } };
    expect(rules({ ...withTarget, previews: [{ file: "a.png", caption, when: { value: "target", is: ["paper"] } }] })).toEqual([]);
    expect(rules({ ...withTarget, previews: [{ file: "a.png", caption, when: { value: "target", is: ["tablet"] } }] })).toContain("chart.when");
    expect(rules({ ...brief(), previews: [{ file: "a.png", caption, when: { need: "channel", is: ["telegram"] } }] })).toEqual([]);
    expect(msgs({ ...brief(), previews: [{ file: "a.png", caption, when: { value: "nope", is: ["x"] } }] }).join()).toMatch(/nope/);
    expect(rules({ ...brief(), previews: [{ file: "a.png", caption, when: { need: "speech" } }] })).toContain("chart.when");
    expect(rules({ ...brief(), previews: [{ file: "a.png", caption, when: { need: "channel", is: ["ollama"] } }] })).toContain("chart.when");
  });
  it("a caption addresses nobody", () => {
    expect(rules({ ...brief(), previews: [{ file: "a.png", caption: { en: "The brief.", fr: "Ton point du matin." } }] })).toContain("chart.texts-address");
  });
});

describe("the kinds speech and transcription", () => {
  it("are kinds of the closed list, with their own why and what leaves the machine", () => {
    expect(NEED_KINDS).toContain("speech");
    expect(NEED_KINDS).toContain("transcription");
    expect(NEED_WHY.speech.en).toMatch(/voice/);
    expect(NEED_DATA.speech).toBe("prompts");
    expect(NEED_DATA.transcription).toBe("audio");
  });
  it("speech: a voice on this machine first, OpenAI online; transcription: whisper first, OpenAI online", () => {
    expect(providersOf("speech").map(p => p.id)).toEqual(["qwen3-tts", "openai-speech", "elevenlabs-speech"]);
    expect(providersOf("transcription").map(p => p.id)).toEqual(["whisper", "openai-transcription"]);
    expect(provider("qwen3-tts")).toMatchObject({ local: true, resources: { memory: "16Gi", disk: "4Gi" }, signins: [] });
    expect(provider("whisper")).toMatchObject({ local: true, proof: { type: "transcription", local: true } });
    for (const id of ["openai-speech", "openai-transcription"]) {
      const p = provider(id)!;
      expect(p).toMatchObject({ local: false, service: { hosts: ["api.openai.com"], account: "paid" }, proof: { type: "signin", tool: "openai" } });
      expect(p.signins).toEqual([expect.objectContaining({ id: `need-${id}`, use: "signin.cli", args: { tool: "openai", flow: "secret" } })]);
      expect(p.repairs).toEqual([{ id: `need-${id}-again`, kind: "signin.again", args: { signin: `need-${id}` } }]);
    }
    for (const p of [...providersOf("speech"), ...providersOf("transcription")]) if (p.proof) expect(checkProblems(p.id, p.proof), p.id).toEqual([]);
    expect(needService("speech", provider("openai-speech")!)).toMatchObject({ data: ["prompts"], account: "paid" });
    expect(needService("transcription", provider("openai-transcription")!)).toMatchObject({ data: ["audio"] });
  });
  it("bind recommends the voice on this machine from 16 GB, and keeps it greyed below", () => {
    const c = { needs: { speech: { prefer: ["qwen3-tts", "openai-speech"] } } };
    expect(bind(c, {}, host(24)).speech).toMatchObject({ status: "choose", provider: "qwen3-tts", candidates: ["qwen3-tts", "openai-speech", "elevenlabs-speech"] });
    expect(bind(c, {}, host(8)).speech).toMatchObject({ provider: "openai-speech", candidates: ["openai-speech", "elevenlabs-speech"], tooBig: ["qwen3-tts"] });
    expect(bindingWords(bind(c, {}, host(24)).speech).en).toBe("Read aloud with a voice on this machine");
    expect(bindingWords({ ...bind(c, {}, host(24)).speech, provider: "whisper", kind: "transcription" }).fr).toBe("Messages vocaux transcrits sur cette machine");
  });
  it("an optional voice with no provider connected is asked unticked; ticked, its connection comes with it", () => {
    const c = { needs: { speech: { optional: true, prefer: ["qwen3-tts", "openai-speech"] } } };
    const off = bind(c, {}, host(8)).speech;
    expect(off).toMatchObject({ status: "skip", rule: 2, candidates: ["openai-speech", "elevenlabs-speech"] });
    const st = needStep("brief", off)!;
    expect(st.choices!.map(x => x.id)).toEqual(["none", "openai-speech", "elevenlabs-speech", "qwen3-tts"]);
    expect(st.choices![0]).toMatchObject({ recommended: true });
    expect(canPick(off, "none") && canPick(off, "openai-speech") && !canPick(off, "qwen3-tts")).toBe(true);
    // Ticked: the owner's pick binds it, to connect (rule 0).
    expect(bind(c, { picked: { speech: "openai-speech" } }, host(8)).speech).toMatchObject({ status: "connect", provider: "openai-speech", rule: 0 });
    // Left unticked on purpose: out, even once a provider is connected, and its step reads "Not used · change".
    const none = bind(c, { picked: { speech: "none" }, connected: ["openai-speech"] }, host(8)).speech;
    expect(none).toMatchObject({ status: "skip", rule: 0 });
    expect(needStep("brief", none)!.hint).toEqual({ en: "Not used · change", fr: "Non utilisé · changer" });
    // Bound, it can be unticked: "Not used" last. A need that is not optional never offers it.
    expect(needStep("brief", bind(c, {}, host(24)).speech)!.choices!.at(-1)!.id).toBe("none");
    expect(needStep("brief", bind({ needs: { speech: {} } }, {}, host(24)).speech)!.choices!.map(x => x.id)).not.toContain("none");
    expect(canPick(bind({ needs: { speech: {} } }, {}, host(24)).speech, "none")).toBe(false);
  });
  it("a chart declares them like any need", () => {
    expect(rules({ ...brief(), needs: { ...brief().needs, speech: { optional: true, prefer: ["qwen3-tts", "openai-speech"] }, transcription: { prefer: ["whisper", "openai-transcription"] } } })).toEqual([]);
    expect(rules({ ...brief(), needs: { speech: { prefer: ["whisper"] } } })).not.toEqual([]);
  });
});

describe("a voice a chart puts on the machine", () => {
  it("bound to the voice on this machine, the install puts local-voice there first; online, nothing more", () => {
    // A module that asks for a voice as a need, and lets the owner say none.
    const { signins: _s, parts, ...module } = chartAt(join(ROOT, "modules/briefing/chart.json"));
    const c = { ...module, requires: { charts: [] }, values: {}, automations: [], parts: parts.slice(0, 1), needs: { speech: { optional: true, prefer: ["qwen3-tts", "openai-speech"] } } };
    const ids = (picked: string, installed: Record<string, string> = {}) => installPlan(c, { host: host(24), setup: { picked: { speech: picked } }, installed: { "alta-os": "0.9.0", ...installed } }).install.steps.map(s => s.id);
    expect(ids("qwen3-tts").slice(0, 2)).toEqual(["consent", "requires-local-voice"]);
    expect(ids("qwen3-tts", { "local-voice": "0.1.2" })).not.toContain("requires-local-voice");
    expect(ids("openai-speech")).not.toContain("requires-local-voice");
    expect(ids("none")).not.toContain("requires-local-voice");
    expect(provider("qwen3-tts")!.chart).toBe("local-voice");
    expect(provider("whisper")!.chart).toBe("local-transcription");
  });
});

describe("an optional voice with a key already there", () => {
  it("the OpenAI API key of the memory makes the online voice connected: bound with no question on a small Mac", () => {
    const chart = { needs: { speech: { optional: true, prefer: ["qwen3-tts", "openai-speech"] } } };
    expect(bind(chart, {}, host(8)).speech).toMatchObject({ status: "skip", candidates: ["openai-speech", "elevenlabs-speech"], tooBig: ["qwen3-tts"] });
    expect(bind(chart, { connected: ["openai"] }, host(8)).speech).toMatchObject({ status: "bound", provider: "openai-speech", rule: 3 });
    expect(bind(chart, { connected: ["voyage"] }, host(8)).speech.status).toBe("skip");
  });
});

describe("status soon", () => {
  it("is listed, needs an icon, and is never installable", () => {
    const c = { ...brief(), status: "soon" };
    expect(rules(c)).toContain("chart.soon");
    expect(rules({ ...c, icon: "icon.png" })).toEqual([]);
    expect(rules({ ...brief(), status: "later" })).toContain("chart.status");
    expect(installability({ ...c, icon: "icon.png" } as never, host(24))).toMatchObject({ ok: false, reason: "Soon" });
    expect(installability({ ...brief(), status: "draft" } as never, host(24))).toMatchObject({ ok: false, reason: "Draft" });
  });
  it("is only its card: no parts, proofs or capabilities until its first ready version", () => {
    const { parts, proofs, capabilities, agents, automations, repairs, ...card } = brief();
    void parts; void proofs; void capabilities; void agents; void automations; void repairs;
    expect(rules({ ...card, kind: "module", status: "soon", icon: "icon.png" })).toEqual([]);
    expect(rules({ ...card, kind: "module", icon: "icon.png" })).toEqual(expect.arrayContaining(["chart.capabilities", "chart.part-id", "chart.proof-ready"]));
    // As its author writes it: the schema asks for no part of an announced chart.
    const written = { schema: "alta.chart/0.2", name: "soon-chart", version: "0.1.0", displayName: "Soon", description: "Announced.", author: { name: "someone" }, license: "MIT", extensions: { "ai.altasystem.store": { status: "soon" } } };
    expect(validateSchema(schemaFor("alta.chart/0.2")!, written)).toEqual([]);
  });
});

describe("the SDK", () => {
  it("the schema knows previews and soon, and every new rule has a fix", () => {
    const props = (CHART_ROOT as { properties: Record<string, any> }).properties;
    expect(props.previews).toBeDefined();
    expect(props.status.enum).toEqual(["ready", "draft", "soon"]);
    const ids = new Map(RULES.map(r => [r.id, r]));
    for (const id of ["chart.previews", "chart.soon"]) expect(ids.get(id)?.fix, id).toBeTruthy();
  });
});
