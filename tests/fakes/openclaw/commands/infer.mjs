// Fake `openclaw infer …` (the shapes read on OpenClaw 2026.12.2 and 2026.12.4, December 2026). Nothing is transcribed: the fake
// checks that the file is there and answers fixed words.
//   infer audio transcribe --file <path> --json   { ok, capability, transport, provider, model, attempts, outputs:
//                                                  [{ path, text, kind: "audio.transcription" }] }; the text is
//                                                  FAKE_INFER_HEARD (default "Hello there."); exit 1 when the file is
//                                                  missing, as the real one does
//   infer audio providers --json                  a list of { id, available, configured, selected, capabilities };
//                                                  FAKE_INFER_PROVIDERS (JSON) replaces it; by default no online
//                                                  service is configured, and `local/whisper-cli` is configured once
//                                                  OpenClaw's `tools.media.models` names a program with the audio
//                                                  capability (the fake `config` keeps it)
//   infer model run --prompt-stdin --json         FAKE_INFER_SAYS as the model's answer; without it, no key for Claude, as
//                                                  OpenClaw 2026.12.18 answers when its agents use Claude Code's sign-in
import { existsSync, statSync } from "node:fs";
import { values } from "./config.mjs";

const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const localSet = env => { const m = values(env)["tools.media.models"]; return Array.isArray(m) && m.some(e => e?.type === "cli" && (e.capabilities ?? []).includes("audio")); };
const LOCAL_ONLY = env => [
  { id: "openai", available: true, configured: false, selected: false, capabilities: ["image", "audio"] },
  { id: "deepgram", available: true, configured: false, selected: false, capabilities: ["audio"] },
  { id: "local/whisper-cli", available: true, configured: localSet(env), selected: false, capabilities: ["audio"] },
];

export default async ({ argv, env }) => {
  if (argv[0] === "model" && argv[1] === "run") {
    if (env.FAKE_INFER_SAYS) return { code: 0, stdout: JSON.stringify({ ok: true, capability: "model.run", transport: "gateway", outputs: [{ text: env.FAKE_INFER_SAYS }] }, null, 2) + "\n" };
    const message = env.FAKE_INFER_FAILS ?? `Auth lookup failed for provider "anthropic": No API key found for provider "anthropic". Auth store: ${env.HOME}/.openclaw/agents/main/agent/openclaw-agent.sqlite. Configure an API key (openclaw models auth paste-api-key --provider anthropic).`;
    return { code: 1, stdout: JSON.stringify({ ok: false, error: { type: "cli_error", message } }, null, 2) + "\n", stderr: `${message}\n` };
  }
  if (argv[0] === "audio" && argv[1] === "providers") return { code: 0, stdout: (env.FAKE_INFER_PROVIDERS ?? JSON.stringify(LOCAL_ONLY(env), null, 2)) + "\n" };
  if (argv[0] === "audio" && argv[1] === "transcribe") {
    const file = opt(argv, "--file");
    if (!file || !existsSync(file) || statSync(file).size < 44) return { code: 1, stderr: `Error: Cannot transcribe ${file}: missing file\n` };
    const text = env.FAKE_INFER_HEARD ?? "Hello there.";
    const out = { ok: true, capability: "audio.transcribe", transport: "local", provider: "local", model: "whisper-cli", attempts: [], outputs: [{ path: file, text, kind: "audio.transcription" }] };
    return { code: 0, stdout: (argv.includes("--json") ? JSON.stringify(out, null, 2) : text) + "\n" };
  }
  return { code: 2, stderr: "fake openclaw: unknown infer command\n" };
};
