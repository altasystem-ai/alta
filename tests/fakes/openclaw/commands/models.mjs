// Fake `openclaw models …`: the default model and its routes, kept in $WORLD_HOME/.fake-openclaw-models.json (never
// the real OpenClaw). FAKE_OPENCLAW_MODELS (JSON) replaces the file.
//   models status --json                                           the state (no default model when nothing is set)
//   models auth login --provider anthropic --method cli [--set-default]   default anthropic/claude-opus-5-5 via claude-cli
//   models auth login --provider openai [--set-default]           default openai/gpt-5.5 with an openai OAuth profile
//   models set <provider/model>                                    default model, routes kept
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const file = env => (env.WORLD_HOME ? join(env.WORLD_HOME, ".fake-openclaw-models.json") : null);
const EMPTY = { defaultModel: null, resolvedDefault: null, auth: { runtimeAuthRoutes: [], providersWithOAuth: [] } };

function read(env) {
  if (env.FAKE_OPENCLAW_MODELS) return JSON.parse(env.FAKE_OPENCLAW_MODELS);
  const f = file(env);
  return f && existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : structuredClone(EMPTY);
}
const write = (env, s) => { const f = file(env); if (f) writeFileSync(f, JSON.stringify(s)); };
const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

export default async ({ argv, env }) => {
  const s = read(env);
  if (argv[0] === "status") return { code: 0, stdout: JSON.stringify(s) + "\n" };
  if (argv[0] === "auth" && argv[1] === "login") {
    const provider = opt(argv, "--provider");
    if (provider === "anthropic" && opt(argv, "--method") === "cli") {
      s.auth.runtimeAuthRoutes = [...s.auth.runtimeAuthRoutes.filter(r => r.provider !== "anthropic"), { provider: "anthropic", runtime: "claude-cli", authProvider: "claude-cli", status: "indeterminate" }];
      if (argv.includes("--set-default")) s.defaultModel = s.resolvedDefault = "anthropic/claude-opus-5-5";
    } else if (provider === "openai") {
      s.auth.providersWithOAuth = [...new Set([...(s.auth.providersWithOAuth ?? []), "openai"])];
      if (argv.includes("--set-default")) s.defaultModel = s.resolvedDefault = "openai/gpt-5.5";
    } else return { code: 1, stderr: "fake openclaw: unknown provider\n" };
    write(env, s);
    return { code: 0, stdout: "fake openclaw: signed in\n" };
  }
  if (argv[0] === "set" && argv[1]) { s.defaultModel = s.resolvedDefault = argv[1]; write(env, s); return { code: 0, stdout: `default model: ${argv[1]}\n` }; }
  return { code: 2, stderr: "fake openclaw: unknown models command\n" };
};
