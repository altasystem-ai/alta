// Fake `openclaw models …`: the default model and its routes, kept in $ALTA_USER_HOME/.fake-openclaw-models.json (never
// the real OpenClaw). FAKE_OPENCLAW_MODELS (JSON) replaces the file.
//   models status --json                                           the state (no default model when nothing is set)
//   models auth login --provider anthropic --method cli [--set-default]   default anthropic/claude-opus-5-5 via claude-cli
//   models auth login --provider openai [--set-default]           default openai/gpt-5.5 with an openai OAuth profile
//   models set <provider/model>                                    default model, routes kept
//   models auth list --json                                        the saved profiles (`profiles`), in their order
//   models auth login|paste-token|paste-api-key --provider <p> --profile-id <p>:<name> --agent <id>
//                                                                  one more profile (oauth, token, api_key); refused
//                                                                  while the Gateway runs, as the real one does;
//                                                                  `setup-token` takes no --profile-id (refused, as the
//                                                                  real one: "does not recognize option")
//   Like the real one with the five agents of the base install, every auth change (a login with --profile-id,
//   paste-token, paste-api-key, order set, logout) asks `--agent <id>`.
//   models auth order set --provider <p> <ids…>                    the provider's order (`order`), kept apart from the
//                                                                  profiles as the real one does; refused while the
//                                                                  Gateway runs
//   models auth order get --provider <p> --json                    that order
//   models auth logout <id> --yes                                  the profile removed
// `models auth login` needs a terminal, as the real one ("requires an interactive TTY"): a Terminal window (the fake
// `open`) or a pseudo-terminal (the fake `script`), both FAKE_TTY=1. With --set-default it refuses while the Gateway
// runs in the fake launchd ($ALTA_USER_HOME/.fake-launchd.json lists ai.openclaw.gateway), as the real one does.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const file = env => (env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-models.json") : null);
const EMPTY = { defaultModel: null, resolvedDefault: null, auth: { runtimeAuthRoutes: [], providersWithOAuth: [] } };

function read(env) {
  if (env.FAKE_OPENCLAW_MODELS) return JSON.parse(env.FAKE_OPENCLAW_MODELS);
  const f = file(env);
  return f && existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : structuredClone(EMPTY);
}
const write = (env, s) => { const f = file(env); if (f) writeFileSync(f, JSON.stringify(s)); };
const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

const gatewayLoaded = env => {
  try { return (JSON.parse(readFileSync(join(env.ALTA_USER_HOME ?? "/nonexistent", ".fake-launchd.json"), "utf8")).loaded ?? []).includes("ai.openclaw.gateway"); } catch { return false; }
};

const TYPE = { login: "oauth", "paste-token": "token", "paste-api-key": "api_key" };
const NO_AGENT = "Error: Multiple agents are configured. Pass --agent <id> to choose whose auth store to change.\n";

export default async ({ argv, env, stdin = "" }) => {
  const s = read(env);
  if (argv[0] === "status") return { code: 0, stdout: JSON.stringify(s) + "\n" };
  const profiles = s.profiles ?? [];
  if (argv[0] === "auth" && argv[1] === "list") return { code: 0, stdout: JSON.stringify({ profiles }) + "\n" };
  if (argv[0] === "auth" && argv[1] === "setup-token" && argv.includes("--profile-id")) return { code: 1, stderr: "error: unknown option '--profile-id'\nOpenClaw does not recognize option \"--profile-id\".\n" };
  const mutation = argv[0] === "auth" && ((TYPE[argv[1]] && opt(argv, "--profile-id")) || (argv[1] === "order" && argv[2] === "set") || argv[1] === "logout");
  if (mutation && !opt(argv, "--agent")) return { code: 1, stderr: NO_AGENT };
  if (argv[0] === "auth" && TYPE[argv[1]] && opt(argv, "--profile-id")) {
    // login is a browser sign-in in a terminal; paste-* read the secret on their standard input (a pipe too), never empty.
    if (argv[1] === "login" && env.FAKE_TTY !== "1" && !process.stdin.isTTY) return { code: 1, stderr: "Error: models auth login requires an interactive TTY.\n" };
    if (argv[1] !== "login" && !String(stdin).trim()) return { code: 1, stderr: "Error: nothing was pasted.\n" };
    if (gatewayLoaded(env)) return { code: 1, stderr: "Error: --profile-id cannot be used while the Gateway runs: stop the Gateway and rerun this command offline.\n" };
    const provider = opt(argv, "--provider"), id = opt(argv, "--profile-id");
    if (!id.startsWith(`${provider}:`)) return { code: 1, stderr: "Error: the profile id must start with the provider.\n" };
    const name = id.slice(provider.length + 1);
    s.profiles = [...profiles.filter(p => p.id !== id), { id, provider, type: TYPE[argv[1]], ...(TYPE[argv[1]] === "api_key" ? {} : { email: `${name}@example.test` }) }];
    write(env, s);
    return { code: 0, stdout: `fake openclaw: ${id} saved\n` };
  }
  if (argv[0] === "auth" && argv[1] === "order" && argv[2] === "get") {
    const provider = opt(argv, "--provider");
    return { code: 0, stdout: JSON.stringify({ agentId: "main", provider, order: s.order?.[provider] ?? [] }) + "\n" };
  }
  if (argv[0] === "auth" && argv[1] === "order" && argv[2] === "set") {
    if (gatewayLoaded(env)) return { code: 1, stderr: "Error: stop the Gateway first.\n" };
    const provider = opt(argv, "--provider");
    const ids = argv.slice(3).filter((x, i, all) => !x.startsWith("--") && !["--provider", "--agent"].includes(all[i - 1]));
    const mine = profiles.filter(p => p.provider === provider).map(p => p.id);
    if (!ids.length || ids.some(x => !mine.includes(x))) return { code: 1, stderr: "Error: unknown profile in the order.\n" };
    s.order = { ...(s.order ?? {}), [provider]: ids };
    write(env, s);
    return { code: 0, stdout: "fake openclaw: order saved\n" };
  }
  if (argv[0] === "auth" && argv[1] === "logout" && argv[2]) {
    if (!profiles.some(p => p.id === argv[2])) return { code: 1, stderr: `Error: no profile ${argv[2]}.\n` };
    if (gatewayLoaded(env)) return { code: 1, stderr: "Error: stop the Gateway first.\n" };
    s.profiles = profiles.filter(p => p.id !== argv[2]);
    if (s.order) for (const k of Object.keys(s.order)) s.order[k] = s.order[k].filter(x => x !== argv[2]);
    write(env, s);
    return { code: 0, stdout: "fake openclaw: signed out\n" };
  }
  if (argv[0] === "auth" && argv[1] === "login") {
    if (env.FAKE_TTY !== "1" && !process.stdin.isTTY) return { code: 1, stderr: "Error: models auth login requires an interactive TTY.\n" };
    if (argv.includes("--set-default") && gatewayLoaded(env)) return { code: 1, stderr: "Error: --set-default cannot be represented by models.authLogin while the Gateway runs: stop the Gateway and rerun this command offline.\n" };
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
