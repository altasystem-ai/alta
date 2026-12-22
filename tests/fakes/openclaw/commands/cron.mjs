// Fake `openclaw cron …`, in the shape of OpenClaw 2026.12.2 (`cron list --all --json` → `{ jobs: [{ id,
// declarationKey, name, enabled, state }] }`, read on the owner's Mac). Jobs: FAKE_OPENCLAW_CRON (a JSON array) or two
// default jobs, then kept in $ALTA_USER_HOME/.fake-openclaw-cron.json.
//   cron list [--all] [--json]      without --all, enabled jobs only
//   cron enable <id> | cron disable <id>
//   cron run <id> [--wait] [--wait-timeout D]   runs the job now (FAKE_OPENCLAW_CRON_RUN_FAIL=1: the run fails)
//   cron add --name N --declaration-key K --agent A (--cron E [--tz Z] | --every D | --at T) --message M [--disabled]
//            [--announce | --no-deliver] [--json]
//                                    a second add with the same key reconciles the job (as the real cron.add does)
//   cron edit <id> [--name N] [--agent A] [--cron E [--tz Z] | --every D | --at T] [--message M] [--announce | --no-deliver]
//   cron runs <id> [--limit N] [--json]   { entries }: the runs of the job (FAKE_OPENCLAW_CRON_RUNS: a JSON object of
//                                    entries by job id, else what `cron run` recorded), the newest first
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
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
// Renamed into place: a `cron runs` read while a `cron run` ends never meets half a file.
const save = (env, j) => {
  const f = file(env);
  if (!f) return;
  writeFileSync(`${f}.${process.pid}`, JSON.stringify(j));
  renameSync(`${f}.${process.pid}`, f);
};

export default async ({ argv, env }) => {
  const j = jobs(env);
  if (argv[0] === "list") return { stdout: JSON.stringify({ jobs: argv.includes("--all") ? j : j.filter(x => x.enabled) }) + "\n" };
  const opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  const EVERY = { m: 60000, h: 3600000, d: 86400000 };
  // What a schedule, a message and a delivery given on the command line make of a job (as OpenClaw stores them).
  const given = () => {
    const every = /^(\d+)([mhd])$/.exec(opt("--every") ?? "");
    const schedule = opt("--cron") ? { kind: "cron", expr: opt("--cron"), ...(opt("--tz") ? { tz: opt("--tz") } : {}) }
      : every ? { kind: "every", everyMs: Number(every[1]) * EVERY[every[2]] } : opt("--at") ? { kind: "at", at: opt("--at") } : undefined;
    return {
      ...(opt("--name") ? { name: opt("--name") } : {}), ...(opt("--agent") ? { agentId: opt("--agent") } : {}), ...(schedule ? { schedule } : {}),
      ...(opt("--message") ? { payload: { kind: "agentTurn", message: opt("--message") } } : {}),
      ...(argv.includes("--announce") ? { delivery: { mode: "announce", channel: "last" } } : argv.includes("--no-deliver") ? { delivery: { mode: "none" } } : {}),
    };
  };
  if (argv[0] === "add") {
    const name = opt("--name"), key = opt("--declaration-key"), agent = opt("--agent");
    if (!name || !agent || !opt("--message") || !(opt("--cron") || opt("--every") || opt("--at"))) return { code: 2, stderr: "fake openclaw: cron add needs --name, --agent, --message and --cron, --every or --at\n" };
    const had = key ? j.find(x => x.declarationKey === key) : null;
    const job = had ?? { id: `${Math.random().toString(16).slice(2, 10)}-${(key ?? name).replace(/[^a-z0-9]/gi, "").slice(0, 12).toLowerCase()}` };
    Object.assign(job, { declarationKey: key, ...given(), enabled: had ? had.enabled : !argv.includes("--disabled") });
    if (!had) j.push(job);
    save(env, j);
    return { stdout: JSON.stringify({ ok: true, id: job.id, enabled: job.enabled }) + "\n" };
  }
  if (argv[0] === "edit") {
    const job = j.find(x => x.id === argv[1]);
    if (!job) return { code: 1, stdout: JSON.stringify({ ok: false, error: { message: "unknown job id" } }) + "\n" };
    Object.assign(job, given());
    save(env, j);
    return { stdout: JSON.stringify({ ok: true, id: job.id }) + "\n" };
  }
  if (argv[0] === "runs") {
    const job = j.find(x => x.id === argv[1]);
    if (!job) return { code: 1, stdout: JSON.stringify({ ok: false, error: { message: "unknown job id" } }) + "\n" };
    const all = env.FAKE_OPENCLAW_CRON_RUNS ? JSON.parse(env.FAKE_OPENCLAW_CRON_RUNS)[job.id] ?? [] : job.runs ?? [];
    return { stdout: JSON.stringify({ entries: [...all].sort((a, b) => b.ts - a.ts).slice(0, Number(opt("--limit") ?? 50)) }) + "\n" };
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
    job.state = { ...(job.state ?? {}), lastRunStatus: ok ? "ok" : "error", lastRunAtMs: Date.now(), lastDurationMs: 1200 };
    job.runs = [...(job.runs ?? []), { ts: Date.now(), jobId: job.id, action: "finished", status: ok ? "ok" : "error", runAtMs: Date.now(), durationMs: 1200,
      ...(ok ? { summary: "Done." } : { error: "the run failed" }), sessionKey: `agent:${job.agentId ?? "main"}:cron:${job.id}:run:${(job.runs ?? []).length + 1}` }];
    save(env, j);
    return { code: ok ? 0 : 1, stdout: JSON.stringify({ ok, id: job.id, status: ok ? "ok" : "error" }) + "\n" };
  }
  job.enabled = argv[0] === "enable";
  save(env, j);
  return { stdout: JSON.stringify({ ok: true, id: job.id, enabled: job.enabled }) + "\n" };
};
