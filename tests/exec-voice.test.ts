// The voice executors (voice.hear, voice.make, voice.say) and the capture route, with the fakes of tests/fakes: a fake
// whisper-cli, the `infer` command of the fake openclaw, a fake local-voice. A temporary home, the sandbox on: nothing
// is recorded, transcribed or spoken on this machine.
//
// What the owner decided, tested here: the recording is refused beyond 2 MB or 30 s, refused on a hosted machine,
// deleted after the run (and when its plan expires); what was heard is kept nowhere (not the log, not the journal, not
// a second view of the run), and only a transcription on this machine is used.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { executorInfo as coreInfo } from "../core/runs/executors";
import { VOICE_PHASES } from "../core/runs/phases";
import { calls, FAKES, sandboxEnv, startServer, type Running } from "./helpers/server";

// The server's modules read their environment when they load: set it first. The programs are found in a folder of
// links to the fakes, so a test can add one (an absent program is never remembered by the server).
const home = mkdtempSync(join(tmpdir(), "world-voice-"));
const bins = join(home, "bin");
mkdirSync(bins);
for (const b of ["openclaw", "whisper-cli"]) symlinkSync(join(FAKES, "bin", b), join(bins, b));
const journal = join(home, "runs.jsonl");
Object.assign(process.env, sandboxEnv(home, { ALTA_BIN_PATH: bins }));

const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { executorInfo } = await import("../server/runs/registry.mjs" as any);
const audio = await import("../server/lib/audio.mjs" as any);
const hear = await import("../server/exec/voice-hear.mjs" as any);
const { helpers } = await import("../server/runtimes/index.mjs" as any);
const make = await import("../server/exec/voice-make.mjs" as any);
const say = await import("../server/exec/voice-say.mjs" as any);
const capture = await import("../server/routes/capture.mjs" as any);

const MAC = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"] };
let clock = Date.now();
const engine = (caps: Record<string, boolean> = { ask: true, install: true }, host: any = MAC) => createEngine({ caps, host, journal, now: () => clock });
const since = (n: number) => calls(home).slice(n);
const voiceDir = join(home, ".local/share/alta/voice");

/** A WAV of `s` seconds, 16 kHz mono 16 bits (a quiet tone). */
function wav(s: number, rate = 16000) {
  const n = Math.round(rate * s) * 2, b = Buffer.alloc(44 + n);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVE", 8); b.write("fmt ", 12); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(n, 40);
  for (let i = 0; i < n / 2; i++) b.writeInt16LE(Math.round(800 * Math.sin(i / 8)), 44 + i * 2);
  return b;
}
const recorded = async (s = 2) => { const b = wav(s); return audio.keepRecording(b, audio.wavInfo(b)); };
const files = () => readdirSync(audio.audioDir());

describe("the closed tables", () => {
  it("each table has exactly the values of the executor table, in the core and on the server", () => {
    expect(Object.keys(say.LINES)).toEqual([...executorInfo("voice.say").args.line]);
    expect([...make.MODES]).toEqual([...executorInfo("voice.make").args.mode]);
    const key = new RegExp(executorInfo("voice.make").args.preset.pattern);
    for (const p of make.PRESETS) expect(p).toMatch(key);
    for (const id of ["voice.hear", "voice.make", "voice.say"]) {
      expect(coreInfo(id)?.args).toEqual(executorInfo(id).args);
      expect(executorInfo(id)).toMatchObject({ hosted: false, os: ["macos"], needs: ["audio"] });
    }
    expect(executorInfo("voice.hear").capture).toBe("audio");
    expect(executorInfo("voice.make").capture).toBe("audio");
    expect(executorInfo("voice.say").card).toBe("none");
  });
  it("every argv is built here: whisper-cli, openclaw infer, local-voice", () => {
    expect(hear.argv.whisper("/m.bin", "/r.wav", "fr")).toEqual(["-m", "/m.bin", "-f", "/r.wav", "-l", "fr", "-nt", "-np"]);
    expect(helpers().transcriber.argv.infer("/r.wav")).toEqual(["infer", "audio", "transcribe", "--file", "/r.wav", "--json"]);
    expect(make.argv.preset({ mode: "preset", preset: "ryan" }, "en")).toEqual(["preset", "ryan", "--lang", "en"]);
    expect(make.argv.design({ mode: "design", description: "a warm voice; rm -rf ~" }, "fr")).toEqual(["design", "a warm voice; rm -rf ~", "--lang", "fr"]);
    expect(make.argv.clone({ mode: "clone" }, "en", "/r.wav")).toEqual(["clone", "/r.wav", "--lang", "en"]);
  });
});

describe("recordings", () => {
  it("a WAV is read from its header; the limits are 2 MB and 30 s", () => {
    expect(audio.wavInfo(wav(2))).toMatchObject({ seconds: 2, rate: 16000, channels: 1, bits: 16 });
    expect(audio.recordingProblem(wav(2))).toBeNull();
    expect(audio.recordingProblem(wav(30))).toBeNull();
    expect(audio.recordingProblem(wav(31))).toMatch(/longer than 30 s/);
    expect(audio.recordingProblem(wav(0.1))).toMatch(/too short/);
    expect(audio.recordingProblem(wav(30, 44100))).toMatch(/larger than 2 MB/);
    expect(audio.recordingProblem(Buffer.from("OggS".padEnd(100, "x")))).toBe("not a WAV recording");
    const odd = wav(2); odd.writeUInt16LE(8, 34);
    expect(audio.recordingProblem(odd)).toMatch(/not taken/);
  });
  it("a kept recording is a 0600 file of the process's own 0700 folder", async () => {
    const c = await recorded();
    expect(c).toMatchObject({ seconds: 2, bytes: wav(2).length });
    expect(readFileSync(c.file).length).toBe(c.bytes);
    const { statSync } = await import("node:fs");
    expect(statSync(c.file).mode & 0o777).toBe(0o600);
    expect(statSync(audio.audioDir()).mode & 0o777).toBe(0o700);
    await audio.discard(c);
    expect(existsSync(c.file)).toBe(false);
  });
});

describe("voice.hear", () => {
  afterEach(() => { delete process.env.FAKE_INFER_PROVIDERS; delete process.env.FAKE_INFER_HEARD; delete process.env.FAKE_WHISPER_HEARD; delete process.env.FAKE_OPENCLAW_INFER_DELAY_MS; });

  it("needs --allow-ask; a hosted machine or a machine without sound: 409 before any probe", async () => {
    const n = calls(home).length;
    await expect(engine({}).plan("voice.hear", {})).rejects.toMatchObject({ status: 403, body: { cap: "ask" } });
    await expect(engine({ ask: true }, { ...MAC, mode: "hosted", has: [] }).plan("voice.hear", {})).rejects.toMatchObject({ status: 409, body: { reason: "hosted" } });
    await expect(engine({ ask: true }, { ...MAC, has: ["gui"] }).plan("voice.hear", {})).rejects.toMatchObject({ status: 409, body: { reason: "needs" } });
    await expect(engine().plan("voice.hear", { lang: "fr" })).rejects.toMatchObject({ status: 400 });
    expect(since(n)).toEqual([]);
    expect(capture.noSound({ ...MAC, mode: "hosted", has: [] })).toMatchObject({ reason: "hosted" });
    expect(capture.noSound({ ...MAC, has: ["gui"] })).toMatchObject({ reason: "needs" });
    expect(capture.noSound(MAC)).toBeNull();
  });

  it("the card records; nothing runs without a recording; the run transcribes, says it once, deletes the file", async () => {
    process.env.FAKE_INFER_HEARD = "Hello, it's me!";
    const e = engine();
    const n = calls(home).length;
    const p = await e.plan("voice.hear", {});
    // Read only: OpenClaw's own audio entries, then its providers (runtimes/openclaw/lib/transcribe.mjs).
    expect(since(n).map(c => c.argv)).toEqual([["infer", "audio", "providers", "--json"], ["config", "get", "tools.media.models", "--json"]]);
    expect(p.card).toMatchObject({ capture: { kind: "audio", required: true, maxSeconds: 30, maxBytes: 2 * 1024 * 1024 }, writes: [], command: "openclaw infer audio transcribe --file <recording> --json" });
    expect(p.card.blocked).toBeUndefined();
    expect(p.card.body.fr).toMatch(/jamais gardé/);
    // No recording: refused, and the plan stays usable.
    await expect(e.run(p.planId, { agree: true })).rejects.toMatchObject({ status: 409, body: { error: "nothing recorded" } });
    // A second recording replaces the first, whose file is deleted.
    const first = await recorded(1);
    await e.attach(p.planId, first);
    const c = await recorded(2);
    expect(await e.attach(p.planId, c)).toMatchObject({ executor: "voice.hear", recorded: { seconds: 2 } });
    expect(existsSync(first.file)).toBe(false);
    const m = calls(home).length;
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, pass: true, heard: "Hello, it's me!", greeting: true } });
    expect(since(m).filter(x => x.argv[1] === "audio" && x.argv[2] === "transcribe").map(x => x.argv)).toEqual([["infer", "audio", "transcribe", "--file", c.file, "--json"]]);
    expect(existsSync(c.file)).toBe(false);
    // Shown once: the next view no longer has it; nor has the log, nor the journal.
    const again = e.get(r.id);
    expect(again.result).toEqual({ ok: true, pass: true, seconds: 2 });
    expect(JSON.stringify(again)).not.toMatch(/Hello/);
    expect(readFileSync(journal, "utf8")).not.toMatch(/Hello|heard/);
    // A plan is used once.
    await expect(e.attach(p.planId, await recorded())).rejects.toMatchObject({ status: 409 });
    expect(files().filter(f => f.startsWith("rec-"))).toEqual([]);
  });

  it("the run's first poll gets what was heard, the next ones do not", async () => {
    process.env.FAKE_OPENCLAW_INFER_DELAY_MS = "150";
    const e = engine();
    const p = await e.plan("voice.hear", {});
    await e.attach(p.planId, await recorded());
    const started = await e.run(p.planId, { agree: true });
    expect(started.state).toBe("running");
    expect(started.result).toBeUndefined();
    let v = e.get(started.id);
    for (let i = 0; i < 50 && v.state === "running"; i++) { await new Promise(r => setTimeout(r, 50)); v = e.get(started.id); }
    expect(v.result.heard).toBe("Hello there.");
    expect(e.get(started.id).result.heard).toBeUndefined();
  });

  it("silence is not a pass; a cancel deletes the recording too", async () => {
    process.env.FAKE_INFER_HEARD = "  [BLANK_AUDIO]  ";
    const e = engine();
    let p = await e.plan("voice.hear", {});
    await e.attach(p.planId, await recorded());
    expect((await e.run(p.planId, { agree: true, wait: true })).result).toMatchObject({ ok: true, pass: false, heard: "" });
    process.env.FAKE_OPENCLAW_INFER_DELAY_MS = "2000";
    p = await e.plan("voice.hear", {});
    const c = await recorded();
    await e.attach(p.planId, c);
    const r = await e.run(p.planId, { agree: true });
    e.cancel(r.id);
    for (let i = 0; i < 60 && e.get(r.id).state === "running"; i++) await new Promise(res => setTimeout(res, 50));
    expect(e.get(r.id).state).toBe("cancelled");
    expect(existsSync(c.file)).toBe(false);
  }, 20_000);

  it("a silent recording is not transcribed; a subtitle credit counts as nothing heard", async () => {
    const e = engine();
    let p = await e.plan("voice.hear", {});
    const quiet = wav(2); quiet.fill(0, 44);
    await e.attach(p.planId, await audio.keepRecording(quiet, audio.wavInfo(quiet)));
    const n = calls(home).length;
    expect((await e.run(p.planId, { agree: true, wait: true })).result).toMatchObject({ ok: true, pass: false, heard: "" });
    expect(since(n).some(c => c.argv.includes("transcribe"))).toBe(false);
    process.env.FAKE_INFER_HEARD = "Sous-titrage Société Radio-Canada";
    p = await e.plan("voice.hear", {});
    await e.attach(p.planId, await recorded());
    expect((await e.run(p.planId, { agree: true, wait: true })).result).toMatchObject({ ok: true, pass: false, heard: "" });
  });

  it("an expired plan's recording is deleted", async () => {
    const e = engine();
    const p = await e.plan("voice.hear", {});
    const c = await recorded();
    await e.attach(p.planId, c);
    clock += 6 * 60 * 1000;
    await expect(e.attach(p.planId, await recorded())).rejects.toMatchObject({ status: 404 });
    expect(existsSync(c.file)).toBe(false);
    expect(files().filter(f => f.startsWith("rec-"))).toEqual([]);
  });
  it("a plan agreed to after it expired: refused, its recording deleted", async () => {
    const e = engine();
    const p = await e.plan("voice.hear", {});
    const c = await recorded();
    await e.attach(p.planId, c);
    clock += 6 * 60 * 1000;
    await expect(e.run(p.planId, { agree: true, wait: true })).rejects.toMatchObject({ status: 410 });
    expect(existsSync(c.file)).toBe(false);
  });

  it("a plan that records nothing takes no recording, and the file is deleted", async () => {
    const e = engine();
    const p = await e.plan("voice.say", { line: "hello" });
    const c = await recorded();
    await expect(e.attach(p.planId, c)).rejects.toMatchObject({ status: 409, body: { error: "this action records nothing" } });
    expect(existsSync(c.file)).toBe(false);
  });

  it("when OpenClaw would send the recording to an online service, the card is blocked and nothing is sent", async () => {
    process.env.FAKE_INFER_PROVIDERS = JSON.stringify([{ id: "openai", configured: true, selected: false }, { id: "local/whisper-cli", configured: false }]);
    const e = engine();
    const p = await e.plan("voice.hear", {});
    expect(p.card.blocked.en).toMatch(/online service \(openai\)/);
    expect(p.card.blocked.fr).toMatch(/service en ligne/);
    await e.attach(p.planId, await recorded());
    const n = calls(home).length;
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "failed", result: { ok: false } });
    expect(since(n).some(c => c.argv.includes("transcribe"))).toBe(false);
  });

  it("whisper.cpp with the installer's model comes first, offline, in the player's language", async () => {
    const models = join(home, ".local/share/alta/models/whisper");
    mkdirSync(models, { recursive: true });
    writeFileSync(join(models, "ggml-large-v3-turbo-q5_0.bin"), "model");
    try {
      const e = engine();
      const n = calls(home).length;
      const p = await e.plan("voice.hear", {});
      expect(since(n)).toEqual([]);
      expect(p.card.command).toBe("whisper-cli -m <model> -f <recording> -nt -np");
      const c = await recorded();
      await e.attach(p.planId, c);
      const r = await e.run(p.planId, { agree: true, wait: true });
      expect(r.result).toMatchObject({ ok: true, pass: true, heard: "Bonjour !", greeting: true });
      expect(since(n).map(x => [x.bin, x.argv])).toEqual([["whisper-cli", ["-m", join(models, "ggml-large-v3-turbo-q5_0.bin"), "-f", c.file, "-l", "en", "-nt", "-np"]]]);
      expect(existsSync(c.file)).toBe(false);
    } finally { (await import("node:fs")).rmSync(join(home, ".local/share/alta/models"), { recursive: true }); }
  });
});

describe("voice.make", () => {
  it("refuses another mode, a preset outside the list, a bad description, an argument of another mode", async () => {
    for (const args of [{ mode: "steal" }, { mode: "preset", preset: "nobody" }, { mode: "preset" }, { mode: "design", description: "a\u0007b" },
      { mode: "design" }, { mode: "clone", preset: "ryan" }, { mode: "preset", preset: "ryan", description: "x" }]) {
      await expect(engine().plan("voice.make", args)).rejects.toMatchObject({ status: 400 });
    }
    await expect(engine({ ask: true }).plan("voice.make", { mode: "preset", preset: "ryan" })).rejects.toMatchObject({ status: 403, body: { cap: "install" } });
  });

  it("without local-voice the card offers the voice workflow first, and does not run", async () => {
    const e = engine();
    const p = await e.plan("voice.make", { mode: "preset", preset: "ryan" });
    expect(p.card.missing).toMatchObject({ workflow: "local-voice", executor: "workflow.install", args: { id: "local-voice" } });
    await expect(e.run(p.planId, { agree: true })).rejects.toMatchObject({ status: 409, body: { error: "missing" } });
  });

  describe("with the voice workflow", () => {
    it("preset: the exact argv, progress, voice.json; undo archives it, nothing is deleted", async () => {
      symlinkSync(join(FAKES, "bin", "local-voice"), join(bins, "local-voice"));
      const e = engine();
      const n = calls(home).length;
      const p = await e.plan("voice.make", { mode: "preset", preset: "serena" });
      expect(since(n).map(c => [c.bin, c.argv])).toEqual([["local-voice", ["status"]]]);
      expect(p.card).toMatchObject({ command: "local-voice preset serena --lang en", phases: VOICE_PHASES, undo: { how: "auto" } });
      expect(p.card.missing).toBeUndefined();
      expect(p.card.capture).toBeUndefined();
      const m = calls(home).length;
      const r = await e.run(p.planId, { agree: true, wait: true });
      expect(r).toMatchObject({ state: "ok", result: { ok: true, mode: "preset" }, progress: { phase: "make", percent: 100 }, undo: { how: "auto", available: true } });
      expect(since(m).map(c => c.argv)).toEqual([["preset", "serena", "--lang", "en"]]);
      expect(JSON.parse(readFileSync(join(voiceDir, "voice.json"), "utf8"))).toMatchObject({ mode: "preset", detail: "serena" });
      const u = await e.undo(r.id, { wait: true });
      expect(u).toMatchObject({ state: "ok", result: { ok: true, restored: false } });
      expect(existsSync(join(voiceDir, "voice.json"))).toBe(false);
      const arch = join(home, ".local/share/archive", new Date().toISOString().slice(0, 10), "voice");
      expect(readdirSync(arch).some(f => f.startsWith("undone.") && f.endsWith("voice.json"))).toBe(true);
    });

    it("design, then clone from the card's recording; the undo puts the designed voice back", async () => {
      const e = engine();
      const d = await e.plan("voice.make", { mode: "design", description: "a warm, calm voice" });
      expect(d.card.command).toBe('local-voice design "…" --lang en');
      expect((await e.run(d.planId, { agree: true, wait: true })).state).toBe("ok");
      const c = await e.plan("voice.make", { mode: "clone" });
      expect(c.card.capture).toMatchObject({ kind: "audio", required: true, maxSeconds: 30 });
      expect(c.card.read).toMatch(/^Hello\. I am your Daemon/);
      expect(c.card.body.en).toMatch(/Only the owner's own voice/);
      await expect(e.run(c.planId, { agree: true })).rejects.toMatchObject({ status: 409, body: { error: "nothing recorded" } });
      const rec = await recorded(5);
      await e.attach(c.planId, rec);
      const n = calls(home).length;
      const r = await e.run(c.planId, { agree: true, wait: true });
      expect(r.state).toBe("ok");
      expect(since(n).map(x => x.argv)).toEqual([["clone", rec.file, "--lang", "en"]]);
      expect(existsSync(rec.file)).toBe(false);
      expect(JSON.parse(readFileSync(join(voiceDir, "voice.json"), "utf8")).mode).toBe("clone");
      expect((await e.undo(r.id, { wait: true })).result).toMatchObject({ ok: true, restored: true });
      expect(JSON.parse(readFileSync(join(voiceDir, "voice.json"), "utf8"))).toMatchObject({ mode: "design", detail: "a warm, calm voice" });
    });

    it("a model that is missing blocks the card in words", async () => {
      process.env.FAKE_LOCAL_VOICE_MODELS = "custom,base";
      try {
        const p = await engine().plan("voice.make", { mode: "design", description: "deep" });
        expect(p.card.blocked.en).toMatch(/design model is not installed/);
      } finally { delete process.env.FAKE_LOCAL_VOICE_MODELS; }
    });

    it("voice.say: one click, the line of the table, a file the page fetches once", async () => {
      const e = engine({});
      const n = calls(home).length;
      const r = await e.direct("voice.say", { line: "hello" }, { click: true });
      expect(r).toMatchObject({ state: "ok", result: { ok: true, line: "hello" } });
      const call = since(n).find(c => c.argv[0] === "say")!;
      expect(call.argv.slice(0, 2)).toEqual(["say", say.LINES.hello.en]);
      expect(call.argv.slice(3)).toEqual(["--lang", "en"]);
      const id = r.result.play.split("/").pop();
      const buf = await audio.takeSaid(id);
      expect(audio.wavInfo(buf).seconds).toBeGreaterThan(0);
      expect(existsSync(call.argv[2])).toBe(false);
      expect(await audio.takeSaid(id)).toBeNull();
      await expect(e.direct("voice.say", { line: "anything" }, { click: true })).rejects.toMatchObject({ status: 400 });
    });
  });
});

describe("the capture route, over HTTP", () => {
  let s: Running;
  afterAll(() => s?.stop());
  const post = (path: string, body: unknown) => fetch(`${s.base}${path}`, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const get = (path: string) => fetch(`${s.base}${path}`, { headers: { "X-Alta-Token": "test-token" } });

  it("plan, record, agree: the file is checked, used once, deleted; what was heard is in the first poll only", async () => {
    s = await startServer(["--allow-ask"], { FAKE_INFER_HEARD: "Bonjour, c'est moi." });
    const plan = await (await post("/api/runs/plan", { executor: "voice.hear", args: {} })).json();
    expect(plan.card.capture.required).toBe(true);
    const tooLong = await post(`/api/capture/${plan.planId}`, { type: "audio/wav", audio: wav(31).toString("base64") });
    expect(tooLong.status).toBe(400);
    expect((await tooLong.json()).problems[0]).toMatch(/longer than 30 s/);
    const tooBig = await post(`/api/capture/${plan.planId}`, { type: "audio/wav", audio: Buffer.alloc(2 * 1024 * 1024 + 10).toString("base64") });
    expect(tooBig.status).toBe(413);
    expect((await post(`/api/capture/${plan.planId}`, { type: "audio/webm", audio: "AAAA" })).status).toBe(400);
    expect((await post(`/api/capture/unknownplan`, { type: "audio/wav", audio: wav(2).toString("base64") })).status).toBe(404);
    const ok = await post(`/api/capture/${plan.planId}`, { type: "audio/wav", audio: wav(2).toString("base64") });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ executor: "voice.hear", recorded: { seconds: 2 } });
    const run = await (await post("/api/runs/run", { planId: plan.planId, agree: true })).json();
    let v = run, first: any = null;
    for (let i = 0; i < 60; i++) {
      v = await (await get(`/api/runs/${run.id}`)).json();
      if (v.state !== "running") { first = v; break; }
      await new Promise(r => setTimeout(r, 100));
    }
    expect(first.result).toMatchObject({ ok: true, pass: true, heard: "Bonjour, c'est moi.", greeting: true });
    expect((await (await get(`/api/runs/${run.id}`)).json()).result.heard).toBeUndefined();
    expect(s.out()).not.toMatch(/Bonjour/);
    // Only the token's page may send: no token, no recording.
    const noToken = await fetch(`${s.base}/api/capture/${plan.planId}`, { method: "POST", headers: { Origin: s.base, "Content-Type": "application/json" }, body: "{}" });
    expect(noToken.status).toBe(403);
    expect((await get("/api/capture/said/0123456789abcdef01234567")).status).toBe(404);
  });

  it("a machine without sound takes no recording (409 before the body is read)", async () => {
    const hosted = await startServer(["--allow-ask"], { ALTA_HOST_HAS: "" });
    try {
      const r = await fetch(`${hosted.base}/api/capture/abc`, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: hosted.base, "Content-Type": "application/json" }, body: "{}" });
      expect(r.status).toBe(409);
      expect(await r.json()).toMatchObject({ error: "unsupported", reason: "needs" });
    } finally { hosted.stop(); }
  });
});
