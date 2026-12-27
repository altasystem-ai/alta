// The example examples/chart-flow/voice-tasks: a chart and the flow it ships, run on the local engine with a fake
// whisper-cli, a fake ffmpeg and a fake agent, in a temporary home.
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, chmodSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkFlow, flowWarnings, type Flow } from "../core/flows/flow";
import { chartAt } from "./helpers/charts";

const CHART = join(__dirname, "../examples/chart-flow/voice-tasks");
const FLOW = join(CHART, "flows/voice-tasks");
const flow = (): Flow => JSON.parse(readFileSync(join(FLOW, "flow.json"), "utf8"));
const chart = () => chartAt(join(CHART, "chart.json"));

describe("the flow voice-tasks", () => {
  it("is valid with its files and the agents of its chart", () => {
    const files = ["flow.json", "scripts/transcribe.mjs", "briefs/context.md", "briefs/find.md", "briefs/tell.md"];
    const agents = chart().agents.map((a: any) => a.id);
    expect(flow().chart).toBe(chart().id);
    expect(checkFlow(flow(), { files, agents })).toEqual([]);
    expect(flowWarnings(flow(), { files, agents })).toEqual([]);
  });

  it("each agent step asks only for tools its chart allows the agent", () => {
    const allow = new Set<string>(chart().agents[0].permissions.tools.allow);
    for (const s of flow().steps.filter(s => s.by === "agent")) for (const t of s.tools ?? []) expect(allow.has(t), `${s.id}: ${t}`).toBe(true);
  });

  it("runs: transcribes each note on the machine, gathers the context, groups, sends the recap", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-voice-tasks-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const bin = join(home, "bin");
    mkdirSync(bin);
    // whisper-cli -m <model> -l <lang> -nt -otxt -of <prefix> -f <wav>: writes <prefix>.txt
    writeFileSync(join(bin, "whisper-cli"), `#!/bin/sh\nwhile [ $# -gt 0 ]; do case "$1" in -of) of="$2"; shift;; -f) f="$2"; shift;; esac; shift; done\necho "heard $(basename "$f")" > "$of.txt"\n`);
    // ffmpeg ... -i <in> ... <out>: the last argument is the wav
    writeFileSync(join(bin, "ffmpeg"), `#!/bin/sh\nfor a; do last="$a"; done\n: > "$last"\n`);
    for (const b of ["whisper-cli", "ffmpeg"]) chmodSync(join(bin, b), 0o755);
    const model = join(home, "model.bin");
    writeFileSync(model, "");
    process.env.FLOW_WHISPER_BIN = join(bin, "whisper-cli");
    process.env.FLOW_FFMPEG_BIN = join(bin, "ffmpeg");
    process.env.FLOW_WHISPER_MODEL = model;

    const notes = ["onboarding.m4a", "invoice.opus", "idea.wav"].map(n => { const p = join(home, n); writeFileSync(p, "audio"); return p; });
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const store = await import("../server/flows/store.mjs" as any);
    store.approve(FLOW);

    const said: string[] = [];
    const agent = async (id: string, text: string, ctx: any) => {
      said.push(`${id}:${ctx.input.step}`);
      const w = ctx.input.writes;
      if (ctx.input.step === "context") {
        expect(readdirSync(ctx.input.reads.transcripts).sort()).toEqual(["idea.wav.txt", "invoice.opus.txt", "onboarding.m4a.txt"]);
        writeFileSync(join(w.context, "context.md"), "## Onboarding\nA job is open on the board.\n");
      }
      if (ctx.input.step === "find") {
        writeFileSync(join(w.groups, "groups.md"), "## Onboarding\n");
        writeFileSync(join(w.groups, "items.json"), JSON.stringify([{ id: "g1", title: "Onboarding", launch: "add to the open job", notes: ["onboarding.m4a"] }]));
        return { ok: true, reply: '{"note":"2 topics, 1 to launch"}' };
      }
      if (ctx.input.step === "tell") writeFileSync(join(w.recap, "recap.md"), "1. Onboarding: add to the open job. Which ones do I launch?\n");
      return { ok: true, reply: "done" };
    };
    const engine = createLocalEngine({ agents: agent });
    const run = engine.start({ folder: FLOW, inputs: { notes }, id: "20261210-vvvvvv" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.state, JSON.stringify(now.steps)).toBe("done");
    expect(now.steps.transcribe.note).toEqual({ en: "3 transcribed", fr: "3 transcrits" });
    expect(now.steps.find.note).toBe("2 topics, 1 to launch");
    expect(said).toEqual(["scribe:context", "scribe:find", "scribe:tell"]);
    expect(readFileSync(join(engine.dirOf(run.id), "work/transcripts/invoice.opus.txt"), "utf8")).toBe("heard invoice.wav\n");
    expect(readFileSync(join(engine.dirOf(run.id), "work/transcripts/idea.wav.txt"), "utf8")).toBe("heard idea.wav\n");
  });
});
