// The owner's voice (RFC 0082): the executors owner-voice.learn and owner-voice.forget with the fake program of
// tests/fakes, the block `ownerVoice` of the machine's document, and the module itself (its scripts, what it never does).
// A temporary home, the sandbox on: nothing is recorded or heard on this machine.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ownerVoiceProblems, ownerVoiceRow } from "../core/system/owner-voice";
import { emptyDocument, systemProblems } from "../core/system/document";
import { calls, FAKES, sandboxEnv } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "owner-voice-")), bins = join(home, "bin");
mkdirSync(bins);
const journal = join(home, "runs.jsonl");
Object.assign(process.env, sandboxEnv(home, { ALTA_BIN_PATH: bins }));
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const audio = await import("../server/lib/audio.mjs" as any);
const voice = await import("../server/exec/owner-voice.mjs" as any);

const MAC = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"] };
const engine = (host: any = MAC) => createEngine({ caps: { ask: true }, host, journal });
function wav(s: number) {
  const n = 16000 * s * 2, b = Buffer.alloc(44 + n);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVE", 8); b.write("fmt ", 12); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(n, 40);
  return b;
}
const take = async (e: any) => {
  const p = await e.plan("owner-voice.learn", {});
  const c = await audio.keepRecording(wav(12), audio.wavInfo(wav(12)));
  await e.attach(p.planId, c);
  const r = await e.run(p.planId, { agree: true, wait: true });
  return { card: p.card, result: r.result, file: c.file, again: e.get(r.id).result };
};

describe("the executors", () => {
  afterEach(() => { delete process.env.FAKE_OWNER_VOICE_WHY; });

  it("without the module, the card offers to install it and the document says absent", async () => {
    const p = await engine().plan("owner-voice.learn", {});
    expect(p.card.missing).toMatchObject({ workflow: "owner-voice", executor: "workflow.install", args: { id: "owner-voice" } });
    expect(ownerVoiceRow(voice.ownerVoiceState())).toEqual({ state: "absent", takes: 0, seconds: 0, recordings: 0 });
    symlinkSync(join(FAKES, "bin/owner-voice"), join(bins, "owner-voice"));
    expect(ownerVoiceRow(voice.ownerVoiceState()).state).toBe("none");
  });
  it("a take: a text to read, another one each time; it is kept, the recording is gone, what is known goes up", async () => {
    const e = engine();
    const one = await take(e);
    expect(one.card.capture).toMatchObject({ kind: "audio", required: true, maxSeconds: 30 });
    expect(one.card.read).toBe(voice.TEXTS[0].en);
    expect(one.result).toMatchObject({ ok: true, pass: true, seconds: 20 });
    expect(one.again.seconds).toBeUndefined();
    expect(existsSync(one.file)).toBe(false);
    expect(ownerVoiceRow(voice.ownerVoiceState())).toMatchObject({ state: "learning", takes: 1, seconds: 20 });
    const two = await take(e);
    expect(two.card.read).toBe(voice.TEXTS[1].en);
    expect(ownerVoiceRow(voice.ownerVoiceState())).toMatchObject({ state: "learning", takes: 2, seconds: 40 });
    await take(e);
    expect(ownerVoiceRow(voice.ownerVoiceState())).toMatchObject({ state: "ready", takes: 3, seconds: 60 });
  });
  it("a take that is not kept says why in one word, and changes nothing", async () => {
    const before = voice.ownerVoiceState().kept;
    for (const why of voice.WHY) {
      process.env.FAKE_OWNER_VOICE_WHY = why;
      expect((await take(engine())).result).toMatchObject({ ok: true, pass: false, why, seconds: 2 });
    }
    expect(voice.ownerVoiceState().kept).toEqual(before);
  });
  it("needs the microphone: refused on a hosted machine and on one without sound", async () => {
    await expect(engine({ ...MAC, mode: "hosted", has: [] }).plan("owner-voice.learn", {})).rejects.toMatchObject({ status: 409 });
    await expect(engine({ ...MAC, has: ["gui"] }).plan("owner-voice.learn", {})).rejects.toMatchObject({ status: 409 });
  });
  it("forget erases what is known, and keeps no copy", async () => {
    const e = engine(), p = await e.plan("owner-voice.forget", {});
    expect(p.card.reversible).toBe(false);
    expect(await e.run(p.planId, { agree: true, wait: true })).toMatchObject({ state: "ok", result: { ok: true } });
    expect(calls(home).at(-1)?.argv).toEqual(["forget"]);
    expect(ownerVoiceRow(voice.ownerVoiceState())).toEqual({ state: "none", takes: 0, seconds: 0, recordings: 0 });
  });
});

describe("the block of the machine's document", () => {
  const at = "2026-12-26T10:00:00Z";
  it("a row is always valid, whatever the file beside the voiceprint holds", () => {
    for (const kept of [undefined, null, 3, [], { state: "ready" }, { state: "ready", at, takes: -1, seconds: "x", recordings: 2.5 }, { state: "learning", at, takes: 1, seconds: 9.5, recordings: 0 }])
      for (const installed of [true, false]) {
        const ownerVoice = ownerVoiceRow({ installed, kept });
        expect(ownerVoiceProblems(ownerVoice)).toEqual([]);
        expect(systemProblems({ ...emptyDocument("mac", at), ownerVoice })).toEqual([]);
      }
  });
  it("a malformed block is said, and the voiceprint can never be in it", () => {
    const rules = (x: unknown) => ownerVoiceProblems(x).map(p => `${p.rule} ${p.field}`);
    expect(rules([])).toEqual(["system.owner-voice ownerVoice"]);
    expect(rules({ state: "ready", takes: 1, seconds: 40, recordings: 0 })).toEqual(["system.owner-voice ownerVoice.at"]);
    expect(rules({ state: "none", takes: 0, seconds: 0, recordings: 0, at })).toEqual(["system.owner-voice ownerVoice.at"]);
    expect(rules({ state: "none", takes: 0, seconds: 0, recordings: 0, vector: [1] })).toEqual(["system.key ownerVoice.vector"]);
  });
});

describe("the module", () => {
  const file = (f: string) => readFileSync(join(ROOT, "modules/owner-voice", f), "utf8");
  it("what it downloads is pinned: the model to a commit and a sha256, the engine to a version", () => {
    const lib = file("lib.sh");
    expect(lib).toMatch(/^OV_REV=[0-9a-f]{40}\b/m);
    expect(lib).toMatch(/OV_SHA=\$\{ALTA_OWNER_VOICE_SHA:-[0-9a-f]{64}\}/);
    expect(lib).not.toContain("/resolve/main/");
    expect(file("scripts/install.sh")).toContain('"sherpa-onnx==$OV_SHERPA" "numpy==$OV_NUMPY"');
  });
  it("the program opens no connection, and writes the voiceprint and its counts only", () => {
    const py = file("owner_voice.py");
    expect(py).not.toMatch(/\b(urllib|requests|socket|http)\b/);
    expect(py.match(/write\((PRINT|STATE), /g)).toEqual(["write(PRINT, ", "write(STATE, "]);
  });
  it("the reasons it gives are those the page knows", () => {
    expect([...new Set([...file("owner_voice.py").matchAll(/why="([a-z]+)"/g)].map(m => m[1]))].sort()).toEqual([...voice.WHY].sort());
  });
});
