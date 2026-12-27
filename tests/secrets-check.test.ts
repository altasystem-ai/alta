// POST /api/runs/secrets/check (docs/standards/runs-routes-checks.md "Secrets"): a token typed in the page asked to its
// service before the agreement. Read only: no plan, no run, nothing stored, and the value in no answer, no argv, no
// output of the server and no file. The simulated Slack of tests/fakes/slack.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calls, launchServer, sandboxEnv, type Running } from "./helpers/server";
const { startSlack, TOKENS, IDS } = await import("./fakes/slack/slack.mjs" as any);
const { default: connect } = await import("../runtimes/openclaw/exec/channel-connect.mjs" as any);

const NO_SCOPE = ["xapp", "1", IDS.app, "n".repeat(40)].join("-"), OTHER_BOT = ["xoxb", "1".repeat(12), "o".repeat(24)].join("-");
let slack: any, srv: Running, off: Running;
beforeAll(async () => {
  slack = await startSlack({ noScope: NO_SCOPE, otherBot: OTHER_BOT });
  srv = await launchServer(["--allow-install", "--allow-setup"], { env: sandboxEnv(undefined, { ALTA_SLACK_API: slack.base }) });
  off = await launchServer([], { env: sandboxEnv(undefined, { ALTA_SLACK_API: slack.base }) });
});
afterAll(async () => { await srv?.stop(); await off?.stop(); await slack?.stop(); });

const check = async (secrets: unknown, { to = srv, executor = "channel.connect", args = { channel: "slack" } as object, headers = {} } = {}) => {
  const r = await fetch(`${to.base}/api/runs/secrets/check`, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: to.base, "Content-Type": "application/json", ...headers }, body: JSON.stringify({ executor, args, secrets }) });
  return { status: r.status, body: await r.json() as any };
};
const filesWith = (dir: string, needle: string): string[] => readdirSync(dir).flatMap(f => {
  const p = join(dir, f), st = statSync(p);
  return st.isDirectory() ? filesWith(p, needle) : st.isFile() && readFileSync(p).includes(needle) ? [p] : [];
});

describe("a token checked before the agreement", () => {
  it("accepted: where it belongs, never the token", async () => {
    const r = await check({ token: TOKENS.bot, app_token: TOKENS.app });
    expect(r).toEqual({ status: 200, body: { answers: {
      token: { answer: "accepted", app: IDS.app, team: { id: IDS.team, name: "Atelier" }, bot: "alta", people: [{ id: IDS.user, name: "Maya" }] }, app_token: { answer: "accepted", app: IDS.app },
    } } });
  });
  it("the wrong token is named, and never sent to Slack", async () => {
    const n = slack.calls.length;
    expect((await check({ app_token: TOKENS.bot })).body.answers.app_token).toEqual({ answer: "refused", why: "shape", looks: "token" });
    expect((await check({ token: TOKENS.app })).body.answers.token).toEqual({ answer: "refused", why: "shape", looks: "app_token" });
    expect((await check({ token: Buffer.alloc(16, 0xa7).toString("hex") })).body.answers.token).toEqual({ answer: "refused", why: "shape", looks: "app-credential" });
    expect((await check({ token: "hello" })).body.answers.token).toEqual({ answer: "refused", why: "shape" });
    expect(slack.calls.length).toBe(n);
  });
  it("refused by Slack, or without connections:write", async () => {
    expect((await check({ token: TOKENS.bot + "x" })).body.answers.token).toEqual({ answer: "refused" });
    expect((await check({ app_token: NO_SCOPE })).body.answers.app_token).toEqual({ answer: "refused", why: "scope" });
  });
  it("under the same rules as an agreement's secrets", async () => {
    expect((await check({ token: TOKENS.bot }, { to: off })).status).toBe(403);
    expect((await check({ token: TOKENS.bot }, { headers: { Origin: "https://elsewhere.example" } })).status).toBe(403);
    expect((await check({ token: TOKENS.bot }, { headers: { "X-Alta-Token": "no" } })).status).toBeGreaterThanOrEqual(401);
    expect(await check({ nope: TOKENS.bot })).toMatchObject({ status: 400, body: { error: "bad secrets" } });
    expect(await check({})).toMatchObject({ status: 400, body: { error: "bad secrets" } });
    expect((await check({ key: "abc" }, { executor: "pkg.install", args: { pkg: "claude" } })).status).toBe(409);
  });
  it("keeps nothing: no program run with it, no file, no line of the server", () => {
    for (const v of [TOKENS.bot, TOKENS.app, NO_SCOPE]) {
      expect(srv.out()).not.toContain(v);
      expect(filesWith(srv.home, v)).toEqual([]);
    }
    expect(calls(srv.home).filter(c => c.argv[0] === "secrets" || c.argv[0] === "config" && c.argv[1] === "set")).toEqual([]);
  });
});

describe("the run", () => {
  it("refuses two tokens of two apps before anything is stored", async () => {
    Object.assign(process.env, sandboxEnv(srv.home), { ALTA_SLACK_API: slack.base });
    const n = calls(srv.home).length;
    const secrets: Record<string, string> = { token: OTHER_BOT, app_token: TOKENS.app };
    const r = await connect.run({ channel: "slack", owner: IDS.user }, { log: () => {}, secret: (k: string) => Buffer.from(secrets[k]) });
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/two different Slack apps: nothing was changed/) });
    expect(calls(srv.home).slice(n).filter(c => c.argv[0] === "secrets")).toEqual([]);
  });
});
