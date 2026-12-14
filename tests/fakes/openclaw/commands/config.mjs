// Fake `openclaw config …`, as OpenClaw 2026.12.2 answers it. Values: gateway.port = 18789, then FAKE_OPENCLAW_CONFIG
// (a JSON object, dotted paths as keys), then what the tests wrote, kept in $ALTA_USER_HOME/.fake-openclaw-config.json
// (never the real OpenClaw; an unset path is kept there as null).
//   config get <path> [--json]                        the value as JSON; an unset path prints nothing and fails
//                                                      (with --json: {"ok":false,…} and exit 1, like the real one)
//   config set <path> <json> --strict-json [--dry-run] sets the value (--dry-run: validates only)
//   config set <path> --ref-source S --ref-provider P --ref-id I   sets a SecretRef { source, provider, id }
//   config unset <path> [--dry-run]                    removes the value
// A value that is not JSON is refused with --strict-json. A key of `agents.entries` outside the real program's grammar
// (`^[a-z0-9_][a-z0-9_-]{0,63}$`, case ignored: 64 characters at most) fails its validation, as on the real one. Nothing here ever holds a secret: a ref only names a store entry.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const file = env => (env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-config.json") : null);
const stored = env => { const f = file(env); return f && existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}; };
const save = (env, s) => { const f = file(env); if (f) writeFileSync(f, JSON.stringify(s)); };
const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const PATH_RE = /^[A-Za-z0-9_.\-\[\]]{1,160}$/;

/** Every value set, by dotted path (the fake `channels` command reads them too). */
export function values(env) {
  const v = { "gateway.port": 18789, ...JSON.parse(env.FAKE_OPENCLAW_CONFIG ?? "{}"), ...stored(env) };
  for (const k of Object.keys(v)) if (v[k] === null) delete v[k];
  return v;
}

export default async ({ argv, env }) => {
  const [sub, path] = argv;
  if (!["get", "set", "unset"].includes(sub)) return { code: 2, stderr: "only `config get|set|unset` is faked\n" };
  if (!path || !PATH_RE.test(path)) return { code: 2, stderr: "fake openclaw: config path needed\n" };
  const dry = argv.includes("--dry-run");
  if (sub === "get") {
    const v = values(env);
    if (!(path in v)) return argv.includes("--json")
      ? { code: 1, stdout: JSON.stringify({ ok: false, error: { type: "cli_error", message: `Config path is valid but unset: ${path}.` } }, null, 2) + "\n" }
      : { code: 1 };
    return { stdout: JSON.stringify(v[path]) + "\n" };
  }
  if (sub === "unset") {
    if (dry) return { stdout: JSON.stringify({ ok: true, dryRun: true, path }) + "\n" };
    const s = stored(env); s[path] = null; save(env, s);
    return { stdout: `Removed ${path}\n` };
  }
  let value;
  if (opt(argv, "--ref-source")) {
    const source = opt(argv, "--ref-source"), provider = opt(argv, "--ref-provider") ?? "default", id = opt(argv, "--ref-id");
    if (!["env", "file", "exec", "store"].includes(source) || !id) return { code: 1, stderr: "fake openclaw: bad SecretRef\n" };
    value = { source, provider, id };
  } else {
    const raw = argv[2];
    if (raw === undefined || raw.startsWith("--")) return { code: 1, stderr: "fake openclaw: value needed\n" };
    try { value = JSON.parse(raw); } catch {
      if (argv.includes("--strict-json") || argv.includes("--json")) return { code: 1, stderr: `fake openclaw: ${path}: not strict JSON\n` };
      value = raw;
    }
  }
  const entry = /^agents\.entries\.([^.]+)/.exec(path);
  if (entry && !/^[a-z0-9_][a-z0-9_-]{0,63}$/i.test(entry[1])) return { code: 1, stderr: `Config validation failed: agents.entries.${entry[1]}: Invalid agent id\n` };
  if (dry) return { stdout: JSON.stringify({ ok: true, dryRun: true, path }) + "\n" };
  const s = stored(env); s[path] = value; save(env, s);
  return { stdout: `Updated ${path}\n` };
};
