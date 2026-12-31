// An account whose tool says "signed in" while its provider refuses it (a token revoked): a turn that fails signed out has
// the provider asked, the check `signin` then fails, the machine's readings say it and the guard asks for the sign-in,
// until the account answers again. The fakes, in a temporary home.
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, beforeEach, expect, it } from "vitest";
import { accountSigninKey } from "../core/system/signins";
import { chartAt } from "./helpers/charts";
import { sandboxEnv } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv(), HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);
const CLAUDE = { type: "signin", tool: "claude" };
const mark = (f: string, on = true) => (on ? writeFileSync(join(HOME, f), "x\n") : rmSync(join(HOME, f), { force: true }));
const FILE = join(HOME, ".local/state/alta/signins.json");
const file = () => JSON.parse(readFileSync(FILE, "utf8"));
let S: any, R: any, D: any, check: any, account: any, guard: any, live: any;
beforeAll(async () => {
  const d = join(HOME, ".local/state/alta/charts/alta-os");
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: chartAt(join(ROOT, "engine/chart.json")).version, revision: 1, digest: "x", values: {}, bindings: { mind: "claude" }, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {} }));
  S = await import("../server/system/signins.mjs" as any);
  R = await import("../server/system/signin-refused.mjs" as any);
  D = await import("../server/system/document.mjs" as any);
  live = await import("../server/lib/signin-live.mjs" as any);
  account = (await import("../server/checks/account.mjs" as any)).default;
  guard = await import("../server/charts/guard.mjs" as any);
  check = (await import("../server/checks/signin.mjs" as any)).default;
});
beforeEach(() => { rmSync(FILE, { force: true }); mark(".fake-claude-login"); mark(".fake-claude-refused", false); });
const refused = async () => { mark(".fake-claude-refused"); return R.askSignedOut({ releases: D.installedReleases(), now: Date.now() + 86400_000 * 1000 * ++day }); };
let day = 0;

it("a refused account fails its check, though its tool says signed in, until it answers again", async () => {
  expect(await check(CLAUDE)).toMatchObject({ status: "pass" });
  expect(await refused()).toEqual(["claude"]);
  expect(await check(CLAUDE)).toEqual({ status: "fail", detail: "signed in to Claude Code, but the account is refused" });
  // The machine's readings say it at once, and the file keeps neither the reason nor the account.
  expect(file().readings[accountSigninKey("claude", "signin-need-claude")]).toMatchObject({ status: "fail" });
  expect(Object.keys(file().refused["signin:claude"]).sort()).toEqual(["askedAt", "at"]);
  expect(statSync(FILE).mode & 0o777).toBe(0o600);
  // Asked again after 10 minutes only.
  mark(".fake-claude-refused", false);
  expect(await check(CLAUDE)).toMatchObject({ status: "fail" });
  writeFileSync(FILE, JSON.stringify({ ...file(), refused: { "signin:claude": { at: "2026-12-06T03:00:00.000Z", askedAt: "2026-12-06T03:00:00.000Z" } } }));
  expect(await check(CLAUDE)).toMatchObject({ status: "pass" });
  expect(file().refused).toBeUndefined();
});

it("a new sign-in clears it", async () => {
  await refused();
  S.noteSignedIn("signin.cli", { tool: "claude" });
  expect(await check(CLAUDE)).toMatchObject({ status: "pass" });
});

it("an account that answers is not asked at each turn that fails", async () => {
  const now = Date.now() + 86400_000 * 500, releases = D.installedReleases(), asked: any[] = [];
  const pass = async (k: any) => { asked.push(k); return { status: "pass" }; };
  expect(await R.askSignedOut({ releases, now, check: pass })).toEqual([]);
  expect(await R.askSignedOut({ releases, now: now + 60_000, check: pass })).toEqual([]);
  expect(asked).toEqual([{ type: "signin", tool: "claude", live: true }]);
  await R.askSignedOut({ releases, now: now + R.QUIET_MS, check: pass });
  expect(asked).toHaveLength(2);
});

it("a limit is no refusal, a provider's no is", () => {
  const { isRefusal } = live;
  for (const t of ["API Error: 401 {\"type\":\"error\",\"error\":{\"type\":\"authentication_error\",\"message\":\"Invalid bearer token\"}}", "401 OAuth access token is invalid.", "OAuth token revoked · Please run /login", "Invalid API key · Please run /login", "Your organization's subscription payment is past due", "gh: Bad credentials (HTTP 401)"]) expect(isRefusal(t), t).toBe(true);
  for (const t of ["You've hit your session limit · resets 3am", "API Error: 429 rate_limit_error", "API Error: 529 Overloaded", "API Error: 500 Internal server error", "Reached max turns (1)"]) expect(isRefusal(t), t).toBe(false);
});

it("the button that checks the sign-ins asks each account signed in, even one that answered a moment ago", async () => {
  const pass = async () => ({ status: "pass" });
  await R.askSignedOut({ releases: D.installedReleases(), now: Date.now(), check: pass });
  mark(".fake-claude-refused");
  writeFileSync(join(HOME, ".fake-google.json"), JSON.stringify({ email: "a@example.com", services: { gmail: true } }));
  mark(".fake-google-revoked");
  const google = { type: "account", service: "google" };
  const sign = { chart: "mail", version: "1.0.0", signins: { google: { use: "connector.connect", args: { id: "google" }, proof: google } } };
  const releases = [...D.installedReleases(), { record: { chart: "mail", bindings: {} }, raw: sign, chart: sign }];
  // Before it: the tools still say "signed in".
  let r = await S.readSignins(D.installedReleases(), { force: true });
  expect(r[accountSigninKey("claude", "signin-need-claude")]).toMatchObject({ status: "pass" });
  await R.askAccounts({ releases });
  r = await S.readSignins(D.installedReleases(), { force: true });
  expect(r[accountSigninKey("claude", "signin-need-claude")]).toMatchObject({ status: "fail" });
  expect(await account(google)).toMatchObject({ status: "fail", detail: "no Google account connected (revoked)" });
  expect(Object.keys(file().refused).sort()).toEqual(["account:google", "signin:claude"]);
  // They answer again: said at the next press, not ten minutes later.
  mark(".fake-claude-refused", false); mark(".fake-google-revoked", false);
  await R.askAccounts({ releases });
  expect(await check(CLAUDE)).toMatchObject({ status: "pass" });
  expect(await account(google)).toMatchObject({ status: "pass" });
});

it("the guard reads it at its next round, not a period later, and asks for the sign-in", async () => {
  const run = async () => { throw new Error("nothing runs"); };
  const only = async (k: any) => (k.type === "signin" ? check(k) : { status: "pass" });
  const T = Date.now() + 10_000;
  const row = async (now: number) => (await guard.guardOnce({ caps: { repair: true }, now, check: only, run })).find((r: any) => /claude/.test(r.proof));
  expect(await row(T - 60_000)).toMatchObject({ status: "pass" });
  expect(await row(T - 50_000)).toMatchObject({ status: "not-due" });
  await refused();
  expect(await row(T)).toMatchObject({ status: "fail" });
  expect(await row(T + 300_000)).toMatchObject({ status: "fail", decision: "ask" });
  expect(existsSync(FILE)).toBe(true);
});
