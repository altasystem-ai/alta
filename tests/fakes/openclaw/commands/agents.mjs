// Fake `openclaw agents …` (OpenClaw 2026.12.2). `agents list --json` answers an array, as on the owner's Mac:
// `[{ id, name, identityName, identitySource, isDefault, … }]`. `agents set-identity --agent <id> --name <name>` writes
// the name into the config (`agents.entries.<id>.identity`, docs/cli/agents.md): like the real one it does NOT write
// IDENTITY.md. Names: FAKE_OPENCLAW_AGENT_NAME (main's, default none), then $ALTA_USER_HOME/.fake-openclaw-agents.json.
// `agents add <id> --workspace <dir> [--model <m>] --non-interactive --json` adds an agent (its workspace must exist),
// `agents add` also makes the agent's own folder of state, <home>/agents/<id>/agent/ and sessions/ (<home>: ~/.openclaw,
// or ~/.openclaw-<OPENCLAW_PROFILE>), as the real one does. `agents delete <id> --force --json` removes one it added
// (the five of the base install stay) and, as the real one (docs/cli/agents.md: workspace, agent state and session
// transcripts go to the Trash), deletes its workspace folder and <home>/agents/<id>/agent/ and sessions/, leaving
// <home>/agents/<id>/ empty; it answers the paths it removed. Like the real one it also takes the agent out of its
// config: every value under `agents.entries.<id>` (its tools, its subagents) leaves the fake config
// ($ALTA_USER_HOME/.fake-openclaw-config.json, tests/fakes/openclaw/commands/config.mjs), nothing else of it changes.
// Both kept in the same file under "__added": { <id>: { workspace, model } }.
// Ids as the real program takes them (packages/normalization-core/src/agent-id.ts, src/commands/agents.commands.add.ts):
// `agents add` never refuses a malformed id, it rewrites it in silence (lower case, a run of other characters becomes -,
// leading and trailing - dropped, cut at 64) and answers the id it kept in `agentId`; only `openclaw` and `crestodian`
// are refused (its own).
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";

const IDS = ["main", "operator", "reviewer", "guardian", "architect"];
const file = env => (env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-agents.json") : null);
function names(env) {
  const f = file(env);
  if (f && existsSync(f)) return JSON.parse(readFileSync(f, "utf8"));
  return env.FAKE_OPENCLAW_AGENT_NAME ? { main: env.FAKE_OPENCLAW_AGENT_NAME } : {};
}
const save = (env, s) => { const f = file(env); if (f) writeFileSync(f, JSON.stringify(s)); };
/** The id the real program keeps for one asked (normalizeAgentIdStrict); null when none is left. */
export function normalizeAgentId(raw) {
  const s = String(raw ?? "").trim();
  if (/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(s)) return s.toLowerCase();
  const dashed = s.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^[-_]+/, "").replace(/-+$/, "").slice(0, 64).replace(/-+$/, "");
  return dashed || null;
}
/** OpenClaw's home in the fake: $ALTA_USER_HOME/.openclaw, or .openclaw-<profile>. */
const ocHome = env => join(env.ALTA_USER_HOME ?? "/nonexistent", env.OPENCLAW_PROFILE ? `.openclaw-${env.OPENCLAW_PROFILE}` : ".openclaw");
const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

export default async ({ argv, env }) => {
  const n = names(env);
  const added = n.__added ?? {};
  const ids = [...IDS, ...Object.keys(added)];
  if (argv[0] === "list") {
    const list = ids.map(id => ({ id, name: n[id] ?? id, identityName: n[id] ?? "", identitySource: n[id] ? "config" : "default", isDefault: id === "main", ...(added[id] ? { workspace: added[id].workspace } : {}) }));
    return { stdout: (argv.includes("--json") ? JSON.stringify(list) : list.map(a => `${a.id}: ${a.name}`).join("\n")) + "\n" };
  }
  if (argv[0] === "set-identity") {
    const agent = opt(argv, "--agent"), name = opt(argv, "--name");
    if (!ids.includes(agent)) return { code: 1, stderr: "Unknown agent.\n" };
    if (name === undefined || !name.trim()) return { code: 1, stderr: "Nothing to set.\n" };
    n[agent] = name;
    save(env, n);
    return { stdout: argv.includes("--json") ? JSON.stringify({ agentId: agent, identity: { name }, workspace: null }) + "\n" : `Updated ${agent}\n` };
  }
  if (argv[0] === "add") {
    const id = normalizeAgentId(argv[1]), workspace = opt(argv, "--workspace");
    if (!id) return { code: 1, stderr: "Invalid agent id.\n" };
    if (["openclaw", "crestodian"].includes(id)) return { code: 1, stderr: `"${id}" is reserved.\n` };
    if (ids.includes(id)) return { code: 1, stderr: `Agent "${id}" already exists.\n` };
    if (!workspace || !existsSync(workspace)) return { code: 1, stderr: "Workspace not found.\n" };
    if (!argv.includes("--non-interactive")) return { code: 2, stderr: "fake openclaw: agents add needs --non-interactive\n" };
    n.__added = { ...added, [id]: { workspace, model: opt(argv, "--model") ?? null } };
    save(env, n);
    // The model it was given is in its config (`agents.entries.<id>.model`), as the real one keeps it.
    if (env.ALTA_USER_HOME && opt(argv, "--model")) {
      const f = join(env.ALTA_USER_HOME, ".fake-openclaw-config.json");
      writeFileSync(f, JSON.stringify({ ...(existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}), [`agents.entries.${id}.model`]: opt(argv, "--model") }));
    }
    if (env.ALTA_USER_HOME) for (const sub of ["agent", "sessions"]) mkdirSync(join(ocHome(env), "agents", id, sub), { recursive: true });
    // As the real one (seen on the owner's Mac, 2026.12): the Name line of the workspace's IDENTITY.md becomes the id.
    const idMd = join(workspace, "IDENTITY.md");
    if (env.ALTA_USER_HOME && resolve(idMd).startsWith(resolve(env.ALTA_USER_HOME) + sep) && existsSync(idMd)) {
      const t = readFileSync(idMd, "utf8"), u = t.replace(/^(\s*-?\s*)\*{0,2}Name:?\*{0,2}:?.*$/m, `$1Name: ${id}`);
      if (u !== t) writeFileSync(idMd, u);
    }
    return { stdout: argv.includes("--json") ? JSON.stringify({ agentId: id, workspace }) + "\n" : `Added ${id}\n` };
  }
  if (argv[0] === "delete") {
    const id = argv[1];
    if (!added[id]) return { code: 1, stderr: IDS.includes(id) ? "fake openclaw: the base agents are not deleted\n" : "Unknown agent.\n" };
    if (!argv.includes("--force")) return { code: 2, stderr: "fake openclaw: agents delete needs --force\n" };
    const removed = [];
    if (env.ALTA_USER_HOME) for (const p of [added[id].workspace, join(ocHome(env), "agents", id, "agent"), join(ocHome(env), "agents", id, "sessions")]) {
      // Never outside the test's own home (a fake never touches a real folder).
      if (p && resolve(p).startsWith(resolve(env.ALTA_USER_HOME) + sep) && existsSync(p)) { rmSync(p, { recursive: true, force: true }); removed.push(p); }
    }
    const cf = env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-config.json") : null;
    if (cf && existsSync(cf)) {
      const cfg = JSON.parse(readFileSync(cf, "utf8")), entry = `agents.entries.${id}`;
      const kept = Object.fromEntries(Object.entries(cfg).filter(([k]) => k !== entry && !k.startsWith(`${entry}.`)));
      if (Object.keys(kept).length !== Object.keys(cfg).length) writeFileSync(cf, JSON.stringify(kept));
    }
    delete added[id]; delete n[id];
    n.__added = added;
    save(env, n);
    return { stdout: argv.includes("--json") ? JSON.stringify({ agentId: id, deleted: true, removed, failed: [] }) + "\n" : `Deleted ${id}\n` };
  }
  return { code: 2, stderr: "only `agents list|set-identity|add|delete` is faked\n" };
};
