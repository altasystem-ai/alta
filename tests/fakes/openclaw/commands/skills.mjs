// Fake `openclaw skills …`:
//   skills list --agent <id> --json
//                          the skills that agent can use, as the real one resolves them: those of FAKE_OPENCLAW_SKILLS
//                          (comma list: bundled, every agent), those the tests installed (managed: every agent), and
//                          the agent's own, the folders <workspace>/skills/<name>/ with a SKILL.md of an agent the fake
//                          added (where OpenClaw reads an agent's own skills). As the real one with several agents (the
//                          fake has five), it refuses without --agent, and refuses an agent it does not have.
//   skills workshop changes --agent <id> --json
//                          the skills the agent learned: the names FAKE_OPENCLAW_WORKSHOP ({ <agent>: [name] }) gives
//   skills install <ref>   a ClawHub skill (@owner/slug): its slug is kept in $ALTA_USER_HOME/.fake-openclaw-skills.json
//   skills search <words> --json, skills verify <ref> --json
//                          ClawHub, as FAKE_OPENCLAW_HUB says it ({ <slug>: { files, decision, status } }, all by @ann,
//                          all about breath): the shapes of OpenClaw 2026.12.19
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** The agents of the fake (commands/agents.mjs): the five of the base install, and those it added. */
const BASE_AGENTS = ["main", "operator", "reviewer", "guardian", "architect"];
const agentsFile = env => {
  const f = env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-agents.json") : null;
  try { return f && existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}; } catch { return {}; }
};
const file = env => (env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-skills.json") : null);
const installed = env => { const f = file(env); return f && existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : []; };

export default async ({ argv, env }) => {
  if (argv[0] === "workshop") {
    if (argv[1] !== "changes") return { code: 2, stderr: "only `skills workshop changes` is faked\n" };
    const agentId = argv[argv.indexOf("--agent") + 1];
    return { stdout: JSON.stringify({ changes: (JSON.parse(env.FAKE_OPENCLAW_WORKSHOP ?? "{}")[agentId] ?? []).map(skillName => ({ agentId, skillName, action: "create", actor: "agent" })) }) + "\n" };
  }
  if (argv[0] === "list") {
    if (!argv.includes("--agent")) return { code: 1, stdout: JSON.stringify({ ok: false, error: { type: "cli_error", message: "Multiple agents are configured, but the skills command has no explicit owner. Pass --agent <id>." } }) + "\n" };
    const agent = argv[argv.indexOf("--agent") + 1];
    const known = agentsFile(env);
    const added = known.__added ?? {};
    if (!BASE_AGENTS.includes(agent) && !Object.hasOwn(added, agent)) return { code: 1, stdout: JSON.stringify({ ok: false, error: { type: "cli_error", message: `Unknown agent id "${agent}".` } }) + "\n" };
    const own = [];
    const dir = typeof added[agent]?.workspace === "string" ? join(added[agent].workspace, "skills") : null;
    if (dir && existsSync(dir)) for (const n of readdirSync(dir).sort()) if (existsSync(join(dir, n, "SKILL.md"))) own.push(n);
    const names = [...new Set([...String(env.FAKE_OPENCLAW_SKILLS ?? "").split(",").filter(Boolean), ...installed(env), ...own])];
    return { stdout: JSON.stringify({ skills: names.map(name => ({ name, enabled: true })) }) + "\n" };
  }
  const hub = JSON.parse(env.FAKE_OPENCLAW_HUB ?? "{}");
  if (argv[0] === "search") return { stdout: JSON.stringify({ results: Object.keys(hub).filter(slug => `${slug} breath`.includes(argv[1])).map(slug => ({ native: { ownerHandle: "ann", skill: { slug, displayName: slug, summary: "About breath." } } })) }) + "\n" };
  if (argv[0] === "verify") {
    const slug = String(argv[1]).split("/")[1], h = hub[slug];
    return h && argv.includes("--agent") ? { stdout: JSON.stringify({ schema: "clawhub.skill.verify.v1", decision: h.decision, slug, publisherDisplayName: "Ann", version: "1.0.0", artifact: { files: h.files }, security: { status: h.status, summary: "Read by the check." } }) + "\n" }
      : { code: 1, stdout: JSON.stringify({ ok: false, error: { type: "cli_error", message: "not found" } }) + "\n" };
  }
  if (argv[0] === "install") {
    const m = /^@[a-z0-9][a-z0-9-]*\/([a-z0-9][a-z0-9-]*)$/.exec(argv[1] ?? "");
    if (!m) return { code: 1, stderr: "fake openclaw: only ClawHub refs (@owner/slug) are faked\n" };
    const f = file(env);
    if (f) writeFileSync(f, JSON.stringify([...new Set([...installed(env), m[1]])]));
    return { stdout: `Installed ${m[1]}\n` };
  }
  return { code: 2, stderr: "only `skills list|install|search|verify` is faked\n" };
};
