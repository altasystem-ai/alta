// Fake `openclaw cron …`, in the shape of OpenClaw 2026.12.2 (`cron list --all --json` → `{ jobs: [{ id,
// declarationKey, name, enabled, state }] }`, read on the owner's Mac). Jobs: FAKE_OPENCLAW_CRON (a JSON array) or two
// default jobs, then kept in $ALTA_USER_HOME/.fake-openclaw-cron.json.
//   cron list [--all] [--json]      without --all, enabled jobs only
//   cron enable <id> | cron disable <id>
//   cron run <id> [--wait] [--wait-timeout D]   runs the job now (FAKE_OPENCLAW_CRON_RUN_FAIL=1: the run fails)
//   cron add --name N --declaration-key K --agent A (--cron E [--tz Z] | --every D) --message M [--disabled] [--json]
//                                    a second add with the same key reconciles the job (as the real cron.add does)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DEFAULT = [
  { id: "0b7e1c2a-brief", declarationKey: "briefing.morning", name: "Morning brief", enabled: false },
  { id: "5d1f9e40-sunrise", declarationKey: "sunrise.daily", name: "Sunrise", enabled: true },
];
const file = env => (env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-cron.json") : null);
function jobs(env) {
  const f = file(env);
  if (f && existsSync(f)) return JSON.parse(readFileSync(f, "utf8"));
  return env.FAKE_OPENCLAW_CRON ? JSON.parse(env.FAKE_OPENCLAW_CRON) : structuredClone(DEFAULT);
}
const save = (env, j) => { const f = file(env); if (f) writeFileSync(f, JSON.stringify(j)); };

export default async ({ argv, env }) => {
  const j = jobs(env);
  if (argv[0] === "list") return { stdout: JSON.stringify({ jobs: argv.includes("--all") ? j : j.filter(x => x.enabled) }) + "\n" };
  if (argv[0] === "add") {
    const opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
    const name = opt("--name"), key = opt("--declaration-key"), agent = opt("--agent");
    if (!name || !agent || !opt("--message") || !(opt("--cron") || opt("--every"))) return { code: 2, stderr: "fake openclaw: cron add needs --name, --agent, --message and --cron or --every\n" };
    const had = key ? j.find(x => x.declarationKey === key) : null;
    const job = had ?? { id: `${Math.random().toString(16).slice(2, 10)}-${(key ?? name).replace(/[^a-z0-9]/gi, "").slice(0, 12).toLowerCase()}` };
    Object.assign(job, { declarationKey: key, name, agentId: agent, enabled: had ? had.enabled : !argv.includes("--disabled") });
    if (!had) j.push(job);
    save(env, j);
    return { stdout: JSON.stringify({ ok: true, id: job.id, enabled: job.enabled }) + "\n" };
  }
  if (argv[0] === "rm" || argv[0] === "remove") {
    const i = j.findIndex(x => x.id === argv[1]);
    if (i < 0) return { code: 1, stdout: JSON.stringify({ ok: false, error: { message: "unknown job id" } }) + "\n" };
    j.splice(i, 1); save(env, j);
    return { stdout: JSON.stringify({ ok: true, removed: true }) + "\n" };
  }
  const job = j.find(x => x.id === argv[1]);
  if (!["enable", "disable", "run"].includes(argv[0])) return { code: 2, stderr: "fake openclaw: unknown cron command\n" };
  if (!job) return { code: 1, stdout: JSON.stringify({ ok: false, error: { message: "unknown job id" } }) + "\n" };
  if (argv[0] === "run") {
    const ok = env.FAKE_OPENCLAW_CRON_RUN_FAIL !== "1";
    job.state = { ...(job.state ?? {}), lastRunStatus: ok ? "ok" : "error", lastRunAtMs: Date.now() };
    save(env, j);
    return { code: ok ? 0 : 1, stdout: JSON.stringify({ ok, id: job.id, status: ok ? "ok" : "error" }) + "\n" };
  }
  job.enabled = argv[0] === "enable";
  save(env, j);
  return { stdout: JSON.stringify({ ok: true, id: job.id, enabled: job.enabled }) + "\n" };
};
