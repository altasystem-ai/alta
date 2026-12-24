// channel.connect asks each token to its service before OpenClaw stores it (runtimes/openclaw/lib/token-check.mjs): a
// token the service refuses, or a service not reached, stores nothing, so "Connect again" on a channel already
// connected keeps the tokens that work. A fake Slack, Discord and Telegram API on 127.0.0.1; the fake openclaw.
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "alta-tokens-first-"));
Object.assign(process.env, sandboxEnv(home));
const oc = await import("../runtimes/openclaw/exec/channel-connect.mjs" as any);
const { tokenAccepted } = await import("../runtimes/openclaw/lib/token-check.mjs" as any);
const connect = oc.default;

const SLACK_BOT = ["xoxb", "fake", "x".repeat(24)].join("-");
const SLACK_APP = ["xapp", "fake", "y".repeat(40)].join("-");
const BAD_BOT = ["xoxb", "fake", "z".repeat(24)].join("-");
const NO_SCOPE = ["xapp", "fake", "n".repeat(40)].join("-");
const DISCORD = ["FAKE" + "a".repeat(20), "fakefk", "b".repeat(30)].join(".");
const TELEGRAM = `123456789:${"T".repeat(35)}`;

let server: Server;
const seen: { path: string; auth?: string }[] = [];
let down = false;
beforeAll(async () => {
  server = createServer((req, res) => {
    const auth = String(req.headers.authorization ?? "");
    seen.push({ path: req.url ?? "", auth });
    if (down) { req.socket.destroy(); return; }
    const json = (code: number, body: unknown) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
    if (req.url === "/api/auth.test") return json(200, auth === `Bearer ${SLACK_BOT}` ? { ok: true } : { ok: false, error: "invalid_auth" });
    if (req.url === "/api/apps.connections.open") return json(200, auth === `Bearer ${SLACK_APP}` ? { ok: true, url: "wss://x" } : auth === `Bearer ${NO_SCOPE}` ? { ok: false, error: "missing_scope" } : { ok: false, error: "invalid_auth" });
    if (req.url === "/api/users.info") return json(200, { ok: true, user: { id: "U0PERSON001", name: "maya" } });
    if (req.url === "/api/v10/users/@me") return json(auth === `Bot ${DISCORD}` ? 200 : 401, {});
    if (req.url?.startsWith("/bot")) return json(req.url.startsWith(`/bot${TELEGRAM}/`) ? 200 : 401, req.url.startsWith(`/bot${TELEGRAM}/`) ? { ok: true, result: {} } : { ok: false, error_code: 401, description: "Unauthorized" });
    json(404, {});
  });
  await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
  const base = `http://127.0.0.1:${(server.address() as any).port}`;
  Object.assign(process.env, { ALTA_SLACK_API: base, ALTA_DISCORD_API: base, ALTA_TELEGRAM_API: base, FAKE_OPENCLAW_PLUGINS: "slack,discord" });
});
afterAll(async () => {
  for (const k of ["ALTA_SLACK_API", "ALTA_DISCORD_API", "ALTA_TELEGRAM_API", "FAKE_OPENCLAW_PLUGINS"]) delete process.env[k];
  await new Promise(r => server.close(r));
  rmSync(home, { recursive: true, force: true });
});
beforeEach(() => { down = false; seen.length = 0; });

const ctx = (secrets: Record<string, string>) => {
  const given = new Set<string>();
  return { env: { host: { os: "macos", has: [] } }, log: () => {}, secret: (id: string) => { if (given.has(id) || secrets[id] === undefined) return null; given.add(id); return Buffer.from(secrets[id]); } };
};
const stored = (n: number) => calls(home).slice(n).filter(c => c.bin === "openclaw" && c.argv[0] === "secrets");

describe("a token is asked to its service before it is stored", () => {
  it("Slack: both tokens accepted, then stored; the token goes in a header, never in the address", async () => {
    const n = calls(home).length;
    expect((await connect.run({ channel: "slack", owner: "U0PERSON001" }, ctx({ token: SLACK_BOT, app_token: SLACK_APP }))).ok).toBe(true);
    expect(stored(n).map(c => c.argv[3])).toEqual(["SLACK_BOT_TOKEN", "SLACK_APP_TOKEN"]);
    expect(seen.map(s => s.path)).toEqual(["/api/auth.test", "/api/apps.connections.open", "/api/users.info"]);
    expect(seen.every(s => !s.path.includes("xox") && !s.path.includes("xapp"))).toBe(true);
  });
  it("Slack: a bot token refused stores nothing, and the error names no token", async () => {
    const n = calls(home).length;
    const r = await connect.run({ channel: "slack", owner: "U0PERSON001" }, ctx({ token: BAD_BOT, app_token: SLACK_APP }));
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/does not accept this bot token: nothing was changed.*Bot User OAuth Token/);
    expect(r.error).not.toContain(BAD_BOT);
    expect(stored(n)).toEqual([]);
  });
  it("Slack: an app-level token without connections:write says so, and stores nothing", async () => {
    const n = calls(home).length;
    const r = await connect.run({ channel: "slack", owner: "U0PERSON001" }, ctx({ token: SLACK_BOT, app_token: NO_SCOPE }));
    expect(r.error).toMatch(/lacks the scope connections:write: nothing was changed/);
    expect(stored(n)).toEqual([]);
  });
  it("the service not reached stores nothing", async () => {
    down = true;
    const n = calls(home).length;
    const r = await connect.run({ channel: "slack", owner: "U0PERSON001" }, ctx({ token: SLACK_BOT, app_token: SLACK_APP }));
    expect(r.error).toMatch(/could not be reached.*nothing was changed/);
    expect(stored(n)).toEqual([]);
  });
  it("Discord and Telegram: refused, nothing stored; accepted, the service answers yes", async () => {
    const n = calls(home).length;
    expect((await connect.run({ channel: "discord" }, ctx({ token: DISCORD.replace("b", "c") }))).error).toMatch(/Discord does not accept this token/);
    expect((await connect.run({ channel: "telegram" }, ctx({ token: `123456789:${"U".repeat(35)}` }))).error).toMatch(/Telegram does not accept this token.*BotFather/);
    expect(calls(home).slice(n).filter(c => c.bin === "openclaw" && (c.argv[0] === "secrets" || c.argv[0] === "config"))).toEqual([]);
    expect((await tokenAccepted("discord", "token", DISCORD)).answer).toBe("accepted");
    expect((await tokenAccepted("telegram", "token", TELEGRAM)).answer).toBe("accepted");
  });
  it("a sandbox with no fake of the service does not ask it", async () => {
    const was = process.env.ALTA_SLACK_API;
    delete process.env.ALTA_SLACK_API;
    try { expect((await tokenAccepted("slack", "token", SLACK_BOT)).answer).toBe("unchecked"); } finally { process.env.ALTA_SLACK_API = was; }
  });
});
