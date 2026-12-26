#!/usr/bin/env node
// scripts/ci/live-agent-voice.mjs: an agent that hears a video and answers aloud, played on a real OpenClaw.
//
// usage: node scripts/ci/live-agent-voice.mjs     (run by scripts/ci/live-openclaw.sh, in its throwaway home and profile)
//
// OpenClaw is the real one, set by the adapter itself (transcription.connect, agent.create with a voice), with the engine's
// commands alta-hear and alta-say and the real ffmpeg. Telegram is the one of the tests, on the loopback; the model is a
// small server here that keeps what it is asked. whisper-cli and the voice of this machine are stand-ins, unless
// ALTA_LIVE_WHISPER, ALTA_LIVE_WHISPER_MODEL, ALTA_LIVE_TTS (a tts-synth.sh) and ALTA_LIVE_VIDEO name real ones. What is checked:
//   - the words of the video reach the model, with the agent's own texts;
//   - the answer comes back as a voice note Telegram plays (Ogg/Opus), with its text;
//   - a written message gets a voice note too, in the same conversation as the video;
//   - the agent written again without a voice answers in writing only.

import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { createTelegram, OWNER } from "../../tests/fakes/telegram/bot-api.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const out = s => process.stdout.write(`${s}\n`);
let failed = 0;
const check = (ok, what, detail = "") => { if (!ok) failed++; out(`${ok ? "ok  " : "FAIL"} ${what}${!ok && detail ? `: ${detail}` : ""}`); return ok; };
if (!process.env.ALTA_RUNTIME_PROFILE || !process.env.ALTA_USER_HOME || process.env.ALTA_SANDBOX === "1") {
  out("live-agent-voice: run it from scripts/ci/live-openclaw.sh: it needs a throwaway home and its own OpenClaw profile");
  process.exit(2);
}

const TOKEN = `${"1234567891"}:${"AAFakeTokenOfNoBotForTheLiveTests0000".slice(0, 35)}`;
const HEARD = "I have an idea: a box where neighbours lend their tools.", SAID = "I love that one. Who would lend a drill to a stranger?";
const telegram = await createTelegram({ token: TOKEN });
const asked = [];
const model = createServer((req, res) => {
  let raw = "";
  req.on("data", d => (raw += d));
  req.on("end", () => {
    const body = JSON.parse(raw || "{}"), base = { id: "x", created: 1, model: "talker" };
    asked.push(JSON.stringify(body.messages ?? []));
    if (!body.stream) { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ ...base, object: "chat.completion", choices: [{ index: 0, message: { role: "assistant", content: SAID }, finish_reason: "stop" }] })); }
    res.writeHead(200, { "content-type": "text/event-stream" });
    const send = (delta, finish_reason = null) => res.write(`data: ${JSON.stringify({ ...base, object: "chat.completion.chunk", choices: [{ index: 0, delta, finish_reason }] })}\n\n`);
    send({ role: "assistant", content: SAID }); send({}, "stop"); res.end("data: [DONE]\n\n");
  });
});
await new Promise(ok => model.listen(0, "127.0.0.1", () => ok(undefined)));

const box = mkdtempSync(join(tmpdir(), "alta-voice-")), home = process.env.HOME, bin = join(home, ".local/bin");
const program = (path, body) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, `#!/bin/sh\n${body}\n`); chmodSync(path, 0o755); return path; };
mkdirSync(bin, { recursive: true });
for (const n of ["alta-say", "alta-hear"]) { rmSync(join(bin, n), { force: true }); symlinkSync(join(ROOT, "engine/scripts/run", n), join(bin, n)); }
const whisper = process.env.ALTA_LIVE_WHISPER ?? program(join(box, "whisper-cli"), `while [ $# -gt 1 ]; do [ "$1" = -of ] && of=$2; shift; done\nprintf '%s' '${HEARD}' > "$of.txt"`);
if (process.env.ALTA_LIVE_TTS) { rmSync(join(bin, "tts-synth.sh"), { force: true }); symlinkSync(process.env.ALTA_LIVE_TTS, join(bin, "tts-synth.sh")); }
else program(join(bin, "tts-synth.sh"), `cp "$1" '${box}/spoken.txt'\nffmpeg -loglevel error -y -f lavfi -i sine=d=2 "$2" && echo "$2 duration=2s chunks=1"`);
const weights = join(home, ".local/share/alta/models/whisper/test.bin");
mkdirSync(dirname(weights), { recursive: true });
if (process.env.ALTA_LIVE_WHISPER_MODEL) copyFileSync(process.env.ALTA_LIVE_WHISPER_MODEL, weights); else writeFileSync(weights, "test");
const video = process.env.ALTA_LIVE_VIDEO ?? join(box, "idea.mp4");
if (!process.env.ALTA_LIVE_VIDEO) execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc=d=2:s=180x320:r=12", "-f", "lavfi", "-i", "sine=d=2", "-shortest", video]);

const real = execFileSync("/bin/sh", ["-c", "command -v openclaw"], { encoding: "utf8" }).trim();
process.env.ALTA_OPENCLAW = real;
const { oc } = await import("../../runtimes/openclaw/lib/oc.mjs");
const hears = (await import("../../runtimes/openclaw/exec/transcription-connect.mjs")).default;
const create = (await import("../../runtimes/openclaw/exec/agent-chart.mjs")).default.byId["agent.create"];
const FOLDER = join(ROOT, "modules/ideation/agents/ideation");
const input = voice => ({ chart: "ideation", agent: "ideation", owner: { chart: "ideation", revision: 1 }, name: { en: "Ideation", fr: "Idéation" }, model: "voicetest/talker",
  files: [{ path: "AGENTS.md", text: ["SOUL", "IDENTITY", "AGENTS"].map(f => readFileSync(join(FOLDER, `${f}.md`), "utf8")).join("\n") }],
  tools: { allow: ["fs.read", "fs.write", "fs.edit", "channel.send"], deny: [] }, instanceAgents: ["ideation"], ...(voice ? { voice } : {}) });
const until = async (fn, ms = 90000) => { const end = Date.now() + ms; let v; do { v = await fn(); if (v) return v; await sleep(500); } while (Date.now() < end); return v; };
const voices = () => telegram.state.sent.filter(s => s.kind === "voice"), about = () => JSON.stringify(telegram.state.sent.map(({ file, ...s }) => ({ ...s, bytes: file?.length })));
const set = async (path, v) => { const r = await oc(["config", "set", path, JSON.stringify(v), "--strict-json"], { timeout: 60000 }); if (!r.ok) throw new Error(`${path}: ${r.err || r.out}`); };

out("== an agent that hears a video and answers aloud, on the real OpenClaw");
try {
  await set("models.providers.voicetest", { baseUrl: `http://127.0.0.1:${/** @type {any} */ (model.address()).port}/v1`, apiKey: "none", api: "openai-completions", request: { allowPrivateNetwork: true },
    models: [{ id: "talker", name: "talker", contextWindow: 200000, maxTokens: 4000, input: ["text"], reasoning: false, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }] });
  const t = await hears.run({ provider: "local", program: whisper, model: weights, hear: join(bin, "alta-hear") }, {});
  check(t.ok && (await hears.verify()).ok, "voice notes and videos are heard on this machine", JSON.stringify(t));
  const c = await create.run(input({ program: join(bin, "alta-say"), args: ["local"] }), {});
  check(c.ok, "the agent is created with its voice", JSON.stringify(c));
  await set("bindings", [{ agentId: "ideation", match: { channel: "telegram" } }]);
  await set("channels.telegram", { enabled: true, apiRoot: telegram.url, botToken: TOKEN, dmPolicy: "allowlist", allowFrom: [String(OWNER.id)], network: { dangerouslyAllowPrivateNetwork: true } });
  check(await until(() => telegram.state.calls.some(x => x.method === "getMe")), "OpenClaw reads the bot");
  await sleep(5000);

  telegram.person.video(video);
  await until(() => voices().length, 180000);
  const words = process.env.ALTA_LIVE_VIDEO ? process.env.ALTA_LIVE_WORDS ?? "" : HEARD;
  check(asked.some(a => a.includes(words) && /\[Video/.test(a)), "the words of the video reach the model", (asked.at(-1) ?? "nothing asked").slice(-600));
  check(asked.some(a => a.includes("like the co-host of a podcast")), "with the agent's own texts");
  const v = voices()[0];
  check(v && v.file?.subarray(0, 4).toString() === "OggS" && v.file.includes("OpusHead"), "the answer is a voice note, in Ogg/Opus", about());
  check(telegram.state.sent.some(s => s.text?.includes(SAID)), "with its text", about());
  if (process.env.ALTA_LIVE_KEEP && v) writeFileSync(process.env.ALTA_LIVE_KEEP, v.file);

  telegram.person.dm("Let's refine it.");
  await until(() => voices().length > 1);
  check(voices().length === 2, "a written message is answered aloud too", about());
  check((asked.findLast(a => a.includes("refine it")) ?? "").includes(words), "with the video still in the conversation");

  const again = await create.run(input(), {});
  check(again.ok, "the agent is written again without a voice", JSON.stringify(again));
  await sleep(5000);
  const n = telegram.state.sent.length;
  telegram.person.dm("And in writing?");
  await until(() => telegram.state.sent.length > n);
  await sleep(3000);
  check(telegram.state.sent.length > n && voices().length === 2, "it then answers in writing only", about());
} catch (e) { check(false, "the flow goes to its end", String(e?.stack ?? e)); } finally {
  for (const p of ["channels.telegram", "bindings", "models.providers.voicetest", "tools.media.models"]) await oc(["config", "unset", p], { timeout: 60000, quiet: true });
  await oc(["agents", "delete", "ideation", "--force", "--json"], { timeout: 60000, quiet: true });
  telegram.close(); model.closeAllConnections(); model.close();
  rmSync(box, { recursive: true, force: true });
}
check(spawnSync(real, ["gateway", "status", "--require-rpc"], { timeout: 60000 }).status === 0, "the Gateway answers afterwards");
out(failed ? `live-agent-voice: ${failed} check(s) failed` : "live-agent-voice: every check passed (Telegram and the model are stand-ins; a real bot and a real model NOT tried)");
process.exit(failed ? 1 : 0);
