// Telling never carries a value of a release, a program's output or an account (RFC 0004 §5g, §5h): a release with
// distinctive values, repairs whose run returns distinctive output and errors, checks with distinctive details and an
// owner profile with an account and an e-mail address; then a todo, a stop, a success and the daily summary. None of
// these strings is in a sent message, the inbox, a told line, the journal or tell.json. In a temporary home with fakes:
// no message leaves this machine (`send` is a fake) and no repair runs (`run` is a fake).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const TARGET = "m-priv01";
const M = 60_000, H = 60 * M;
const T = Date.parse("2026-12-08T03:00:00Z");
const MARKS = ["RELVALUE-q7731", "RELSECRET-z4410", "STDOUT-k5512", "STDERR-w9083", "DETAIL-h2207", "owner.mark@example.org", "acctmark_8812", "Zorblax Quintavel"];

describe("telling carries no value, no output, no account", () => {
  const sent: string[] = [];
  const send = async (text: string) => { sent.push(text); return { ok: true, where: "telegram-bot" }; };
  let first = true;
  const run = async () => {
    if (first) { first = false; return { ok: false, error: "STDERR-w9083 RELSECRET-z4410", stdout: "STDOUT-k5512" }; }
    return { ok: true, stdout: "STDOUT-k5512 owner.mark@example.org", reply: "acctmark_8812" };
  };
  const check = (ok: boolean) => async () => ({ status: ok ? "pass" : "fail", detail: "DETAIL-h2207 owner.mark@example.org RELVALUE-q7731" });
  let guard: any, R: any;
  const round = (at: number, ok = false) => guard.guardOnce({ caps: { repair: true }, now: at, check: check(ok), run, send });

  beforeAll(async () => {
    const d = join(HOME, ".local/state/alta/charts/alta-os");
    mkdirSync(d, { recursive: true });
    const c = chartAt(join(ROOT, "engine/chart.json"));
    writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: c.version, revision: 1, digest: "x",
      values: { owner_email: "owner.mark@example.org", telegram: "RELVALUE-q7731", token: "RELSECRET-z4410" },
      installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {} }));
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "${TARGET}"\n`);
    writeFileSync(join(HOME, ".config/alta/onboarding.json"), JSON.stringify({ language: "English", timezone: "UTC",
      display_name: "Zorblax Quintavel", slug: "acctmark_8812", email: "owner.mark@example.org", telegram: "acctmark_8812" }));
    guard = await import("../server/charts/guard.mjs" as any);
    R = await import("../server/routes/repairs.mjs" as any);
  });

  it("a todo, a stop, a success and the summary are told; none carries a mark", async () => {
    for (let i = 0; i <= 5; i++) await round(T + i * 5 * M);          // runs, a failed one, then the guard gives up
    await round(T + 35 * M, true);                                     // the proof passes: fixed
    await round(T + 5 * H, true);                                      // 08:00 UTC: the daily summary
    const journal = readFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), "utf8");
    const lines = journal.trim().split("\n").map(l => JSON.parse(l));
    const told = lines.filter(l => l.result === "told");
    expect(new Set(told.map(l => l.about))).toEqual(new Set(["todo", "stop", "summary"]));
    expect(lines.some(l => l.result === "failed")).toBe(true);
    expect(sent.length).toBe(told.length);
    const inbox = R.view().inbox;
    expect(inbox.map((x: any) => x.kind)).toEqual(expect.arrayContaining(["repair", "todo", "stop"]));
    const places: Record<string, string> = {
      sent: sent.join("\n"),
      inbox: JSON.stringify(inbox),
      told: JSON.stringify(told),
      journal,
      "tell.json": readFileSync(join(HOME, ".local/state/alta/guard/tell.json"), "utf8"),
    };
    for (const [where, text] of Object.entries(places)) for (const m of MARKS) expect(text.includes(m), `${m} in ${where}`).toBe(false);
  });
});
