// Fake `openclaw update status --json`, in the shape of OpenClaw 2026.12.2 (read on the owner's Mac), and `openclaw update
// --tag <version> --yes --json` with --dry-run or --no-restart, in the shape of 2026.12.17 (read on Linux). Any other
// `update` command is refused. FAKE_OPENCLAW_UPDATE_LATEST: a newer version is available. FAKE_OPENCLAW_UPDATE_RUNNING=1:
// an update is under way. FAKE_OPENCLAW_UPDATE_FAIL=1: the version cannot be prepared. The data has a schema, the text
// "schema <n>" of agents/main/agent/openclaw-agent.sqlite: a version older than 2026.12.17 reads 47 at most.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setVersion, version } from "../lib/version.mjs";

const schema = env => { try { return Number(/^schema (\d+)/.exec(readFileSync(join(env.ALTA_USER_HOME, ".openclaw/agents/main/agent/openclaw-agent.sqlite"), "utf8"))?.[1] ?? 0); } catch { return 0; } };

export default async ({ argv, env }) => {
  const to = argv[argv.indexOf("--tag") + 1];
  if (argv.includes("--tag") && argv.includes("--yes") && argv.includes("--json") && (argv.includes("--dry-run") || argv.includes("--no-restart"))) {
    const refused = to < "2026.12.17" && schema(env) > 47;
    const failures = refused ? [{ reason: "database-schema-preflight", message: `Would refuse update: agent database (agent main) has schema ${schema(env)}; target supports 47.` }] : [];
    if (argv.includes("--dry-run")) return { stdout: JSON.stringify({ dryRun: true, currentVersion: version(), targetVersion: to, notes: [], failures }) + "\n" };
    if (refused || env.FAKE_OPENCLAW_UPDATE_FAIL === "1") return { code: 1, stderr: "Error: getaddrinfo ENOTFOUND registry.npmjs.org\n" };
    setVersion(to);
    return { stdout: JSON.stringify({ run: { status: "running", phase: "activating" } }) + "\n" };
  }
  if (argv[0] !== "status") return { code: 2, stderr: "only `update status` and `update --tag` are faked\n" };
  const latest = env.FAKE_OPENCLAW_UPDATE_LATEST ?? null;
  const j = {
    update: { root: "/fake/openclaw", installKind: "package", packageManager: "npm", registry: { latestVersion: latest ?? "2026.12.2", tag: "latest" } },
    channel: { value: "stable", source: "default", label: "stable (default)", config: null },
    availability: { available: !!latest, hasGitUpdate: false, hasRegistryUpdate: !!latest, latestVersion: latest, gitBehind: null },
    ...(env.FAKE_OPENCLAW_UPDATE_RUNNING === "1" ? { activeRun: { status: "running", phase: "staging", updatedAtMs: Date.now() } } : {}),
    serviceDefinition: { drift: [], warnings: [] }, recoverySets: [],
  };
  return { stdout: (argv.includes("--json") ? JSON.stringify(j) : `Channel: stable\nUp to date\n`) + "\n" };
};
