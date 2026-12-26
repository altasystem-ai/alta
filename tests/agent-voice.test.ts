// An agent that answers aloud (RFC 0086): the field `voice` names a speech need, the runtime capability `voice`, and what
// the server gives the adapter (RenderInput.voice). The whole flow on a real OpenClaw: scripts/ci/live-agent-voice.mjs.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems } from "../core/charts/chart";
import { degrade, requiredCapabilities } from "../core/runtimes/capabilities";
import { RUNTIMES } from "../core/runtimes/registry";
import { chartAt } from "./helpers/charts";
import { sandboxEnv } from "./helpers/server";

const env = sandboxEnv();
Object.assign(process.env, env);
const { voiceOf } = await import("../server/runtimes/render-input.mjs" as any);
const { agentConfig, voiceConfig } = await import("../runtimes/openclaw/exec/agent-chart.mjs" as any);

const chart = (): any => structuredClone(chartAt(join(import.meta.dirname, "../modules/ideation/chart.json")));
const at = (c: any) => chartProblems(c).filter((p: any) => p.at?.includes("voice") || p.field?.includes("voice"));

describe("agents[].voice", () => {
  it("a speech need, picked by an answer or bound like any need, on an agent with a channel", () => {
    expect(at(chart())).toEqual([]);
    const c = chart(); c.needs.speech = {};
    expect(at(c)).toEqual([]);
    c.agents[0].voice = "need:model";
    expect(JSON.stringify(chartProblems(c))).toMatch(/need:model/);
    c.agents[0].voice = "need:speech"; delete c.agents[0].channel;
    expect(JSON.stringify(chartProblems(c))).toMatch(/give it a channel too/);
  });
  it("asks the runtime for the capability voice, optional when the answer may be none", () => {
    const cap = (c: any) => requiredCapabilities(c).find(x => x.cap === "voice")?.sources;
    expect(cap(chart())).toEqual([{ at: "agents[0].voice", optional: false }]);
    const c = chart(); c.values.audio.choices.push({ id: "none", label: { en: "None", fr: "Aucune" } });
    expect(cap(c)).toEqual([{ at: "agents[0].voice", optional: true }]);
    const [oc, hermes] = ["openclaw", "hermes"].map(id => RUNTIMES.find(r => r.id === id)!);
    expect(degrade(requiredCapabilities(chart()), oc).state).toBe("ok");
    expect(degrade(requiredCapabilities(chart()), hermes).state).toBe("blocked");
  });
  it("the server gives the engine's command and the word of the voice: the answer, its default, or the need's provider", () => {
    const c = chart(), entry = c.agents[0], word = (r: any, x = c) => voiceOf(entry, x, r)?.args;
    expect(voiceOf(entry, c, { values: { audio: "openai" } })).toEqual({ program: join(process.env.ALTA_USER_HOME!, ".local/bin/alta-say"), args: ["openai"] });
    expect(word({})).toEqual(["local"]);
    const bound = chart(); bound.needs.speech = {};
    expect(word({ bindings: { speech: "elevenlabs-speech" } }, bound)).toEqual(["elevenlabs"]);
    expect(word({ bindings: { speech: "none" } }, bound)).toBeUndefined();
    expect(voiceOf({ id: "quiet" }, c, {})).toBeNull();
  });
  it("OpenClaw says every final answer aloud with it, the text on standard input", () => {
    const v = voiceConfig({ program: "/Users/a b/.local/bin/alta-say", args: ["local"] });
    expect(v).toMatchObject({ auto: "always", mode: "final", provider: "tts-local-cli" });
    expect(v.providers["tts-local-cli"]).toMatchObject({ command: '"/Users/a b/.local/bin/alta-say"', args: ["local", "-", "{{OutputPath}}"] });
    expect(agentConfig({ agent: "ideation", tools: { allow: ["fs.write"], deny: [] } }).tools.fs).toEqual({ workspaceOnly: true });
  });
});
