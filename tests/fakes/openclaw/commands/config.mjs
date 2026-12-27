// Fake `openclaw config …`, as OpenClaw 2026.12.2 answers it. Values: gateway.port = 18789, then FAKE_OPENCLAW_CONFIG
// (a JSON object, dotted paths as keys), then what the tests wrote, kept in $ALTA_USER_HOME/.fake-openclaw-config.json
// (never the real OpenClaw; an unset path is kept there as null).
//   config get <path> [--json]                        the value as JSON, nested paths read as the real config (`resolved`);
//                                                      an unset path prints nothing and fails
//                                                      (with --json: {"ok":false,…} and exit 1, like the real one)
//   config set <path> <json> --strict-json [--dry-run] sets the value (--dry-run: validates only)
//   config set <path> --ref-source S --ref-provider P --ref-id I   sets a SecretRef { source, provider, id }
//   config unset <path> [--dry-run]                    removes the value and what is under it
//   config validate --json                             is the file of OPENCLAW_CONFIG_PATH JSON? {"valid":true|false}
//   config get <path>, with OPENCLAW_CONFIG_PATH        the value in that file, as the real one reads it
//   A SecretRef read with --json has its id hidden, as the real one prints it.
// A default destination (`cron.delivery`, per agent or creator) with a key other than its route fields is refused, as
// the real one does. A value that is not JSON is refused with --strict-json. A key of `agents.entries` outside the real program's grammar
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

/**
 * The value at a dotted path, as the real `config get` reads its nested config: a value set at that path, inside one
 * set at a shorter path (`agents.entries.<id>.tools.deny` inside `agents.entries.<id>.tools`), or made of those set
 * under it (`agents.entries.<id>` from its `tools` and `subagents`). `{ value }`, or undefined when unset.
 */
export function resolved(v, path) {
  if (path in v) return { value: v[path] };
  for (const k of Object.keys(v)) if (path.startsWith(`${k}.`)) {
    let x = v[k];
    for (const seg of path.slice(k.length + 1).split(".")) { if (!x || typeof x !== "object" || !(seg in x)) return undefined; x = x[seg]; }
    return { value: x };
  }
  const under = Object.keys(v).filter(k => k.startsWith(`${path}.`));
  if (!under.length) return undefined;
  const out = {};
  for (const k of under) {
    const segs = k.slice(path.length + 1).split(".");
    let o = out;
    for (const seg of segs.slice(0, -1)) o = o[seg] = o[seg] && typeof o[seg] === "object" ? o[seg] : {};
    o[segs.at(-1)] = v[k];
  }
  return { value: out };
}

export default async ({ argv, env }) => {
  const [sub, path] = argv;
  // Another settings file, named by the environment: read as the real one does, never written.
  if (env.OPENCLAW_CONFIG_PATH && (sub === "validate" || sub === "get")) {
    let c;
    try { c = JSON.parse(readFileSync(env.OPENCLAW_CONFIG_PATH, "utf8")); } catch { return { code: 1, stdout: JSON.stringify({ valid: false, issues: [{ path: "", message: "not JSON" }] }) + "\n" }; }
    if (sub === "validate") return { stdout: JSON.stringify({ valid: true }) + "\n" };
    const v = String(path).split(".").reduce((o, k) => o?.[k], c);
    return v === undefined ? { code: 1 } : { stdout: `${typeof v === "string" ? v : JSON.stringify(v)}\n` };
  }
  if (!["get", "set", "unset"].includes(sub)) return { code: 2, stderr: "only `config get|set|unset` is faked\n" };
  // config set --batch-json '[{ path, value } | { path, ref }]': one validated write. FAKE_OPENCLAW_CONFIG_LATE=1: the
  // values are written and the command still ends badly (a Gateway that reloads and answers late).
  if (sub === "set" && argv.includes("--batch-json")) {
    let ops;
    try { ops = JSON.parse(opt(argv, "--batch-json")); } catch { return { code: 1, stderr: "fake openclaw: --batch-json: not JSON\n" }; }
    if (!Array.isArray(ops) || !ops.length || ops.some(o => !o || !PATH_RE.test(o.path ?? "") || (("ref" in o) === ("value" in o)))) return { code: 1, stderr: "fake openclaw: bad batch\n" };
    if (argv.includes("--dry-run")) return { stdout: `Dry run successful: ${ops.length} update(s) validated\n` };
    // FAKE_OPENCLAW_CONFIG_LOST=1: the command says it wrote, and the config does not hold the values.
    if (env.FAKE_OPENCLAW_CONFIG_LOST === "1") return { stdout: `Updated ${ops.length} config paths\n` };
    const s = stored(env);
    for (const o of ops) s[o.path] = "ref" in o ? o.ref : o.value;
    save(env, s);
    if (env.FAKE_OPENCLAW_CONFIG_LATE === "1") return { code: 1, stderr: "Gateway could not complete config.patch: gateway request aborted. The outcome may be partial.\n" };
    return { stdout: `Updated ${ops.length} config paths\n` };
  }
  if (!path || !PATH_RE.test(path)) return { code: 2, stderr: "fake openclaw: config path needed\n" };
  const dry = argv.includes("--dry-run");
  if (sub === "get") {
    const v = resolved(values(env), path);
    if (v === undefined) return argv.includes("--json")
      ? { code: 1, stdout: JSON.stringify({ ok: false, error: { type: "cli_error", message: `Config path is valid but unset: ${path}.` } }, null, 2) + "\n" }
      : { code: 1 };
    // A SecretRef reads back with its id hidden (OpenClaw 2026.12.13, `config get <path> --json`, read on a real one).
    const ref = v.value && typeof v.value === "object" && typeof v.value.source === "string" && typeof v.value.id === "string";
    return { stdout: JSON.stringify(ref && argv.includes("--json") ? { ...v.value, id: "__OPENCLAW_REDACTED__" } : v.value) + "\n" };
  }
  if (sub === "unset") {
    if (dry) return { stdout: JSON.stringify({ ok: true, dryRun: true, path }) + "\n" };
    // Everything under the path goes with it; a whole channel unset has no account left (as the real one).
    const s = stored(env); s[path] = null;
    for (const k of Object.keys({ ...JSON.parse(env.FAKE_OPENCLAW_CONFIG ?? "{}"), ...s })) if (k.startsWith(`${path}.`)) s[k] = null;
    save(env, s);
    const channel = /^channels\.([a-z]+)$/.exec(path)?.[1], f = env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-channels.json") : null;
    if (channel && f && existsSync(f)) { const c = JSON.parse(readFileSync(f, "utf8")); if (c[channel]) { c[channel] = []; writeFileSync(f, JSON.stringify(c)); } }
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
  // A default destination takes the route fields only, as OpenClaw 2026.12.16 validates it ("Unrecognized key").
  if (/^cron(\.agents\.[^.]+|\.creators\.[^.]+)?\.delivery$/.test(path) && value && typeof value === "object") {
    const extra = Object.keys(value).find(k => !["channel", "to", "threadId", "accountId"].includes(k));
    if (extra) return { code: 1, stderr: `Config validation failed: ${path}: Unrecognized key: "${extra}"\n` };
  }
  if (dry) return { stdout: JSON.stringify({ ok: true, dryRun: true, path }) + "\n" };
  const s = stored(env); s[path] = value; save(env, s);
  return { stdout: `Updated ${path}\n` };
};
