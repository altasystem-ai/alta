// Missions (lot M): sending an agent, out, back with its answer; failure, time out, a page reloaded during a mission,
// a server restarted during one, one mission per agent and three at most, the capability, the text never in argv.
// Every server runs on the demo state in a temporary home, with the fake `openclaw` (delays and failures by env).
import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { checkMissionRequest, MAX_REPLY as CORE_MAX_REPLY, MAX_TEXT as CORE_MAX_TEXT, MISSION_AGENTS as CORE_AGENTS, MISSION_TIMEOUT_MS as CORE_TIMEOUT, estimate as coreEstimate, missionsByKey } from "../core/missions/missions";
import { calls, launchServer, sandboxEnv, startServer, type Running } from "./helpers/server";

Object.assign(process.env, sandboxEnv(mkdtempSync(join(tmpdir(), "world-missions-"))));
const M = await import("../server/missions/missions.mjs" as any);
const { trim, KEEP_REPLIES } = await import("../server/missions/store.mjs" as any);

const servers: Running[] = [];
afterAll(() => { for (const s of servers) s.stop(); });
async function server(args: string[] = ["--allow-ask"], env: Record<string, string> = {}, home?: string) {
  const s = await startServer(args, home ? { ALTA_USER_HOME: home, FAKE_LOG: join(home, "calls.jsonl"), ...env } : env);
  servers.push(s);
  return s;
}
const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
async function api(s: Running, method: "GET" | "POST", path: string, body?: unknown) {
  const r = await fetch(s.base + path, { method, headers: H(s), ...(method === "POST" ? { body: JSON.stringify(body ?? {}) } : {}) });
  return { status: r.status, body: await r.json().catch(() => null) as any };
}
async function until<T>(fn: () => Promise<T>, ok: (v: T) => boolean, ms = 8000): Promise<T> {
  const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (ok(v)) return v; if (Date.now() > end) throw new Error(`timed out: ${JSON.stringify(v)}`); await new Promise(r => setTimeout(r, 60)); }
}
const stateOf = (s: Running, id: string) => until(() => api(s, "GET", `/api/missions/${id}`), r => r.body?.state !== "out");

describe("the server mirrors the core", () => {
  it("same agents, limits and request rules", () => {
    expect(M.MISSION_AGENTS).toEqual([...CORE_AGENTS]);
    expect([M.MAX_TEXT, M.MAX_REPLY, M.MISSION_TIMEOUT_MS]).toEqual([CORE_MAX_TEXT, CORE_MAX_REPLY, CORE_TIMEOUT]);
    const cases = [
      { agent: "operator", text: "hello" }, { agent: "main", text: "x" }, { agent: "daemon", text: " " }, { agent: "guardian", text: "x".repeat(4001) },
      { agent: "reviewer", text: "ok", quest: "core.mail", step: "send", target: "agent:operator" }, { agent: "reviewer", text: "ok", quest: "Bad Quest" },
      { agent: "reviewer", text: "ok", step: "Up" }, { agent: "reviewer", text: "ok", target: "nowhere" }, null, "text",
    ];
    for (const c of cases) expect(M.checkRequest(c).length > 0, JSON.stringify(c)).toBe(checkMissionRequest(c).length > 0);
    expect(M.checkRequest({ agent: "operator", text: "x", key: "core.mail@2026-12-05/send" })).toEqual([]);
    expect(M.checkRequest({ agent: "operator", text: "x", key: "../x" })).toEqual(["key malformed"]);
  });
  it("same estimate, and the latest mission of a step key proves it", () => {
    const list = [3000, 1000, 2000].map((d, i) => ({ id: String(i), agent: "operator", state: "ok", durationMs: d, sentAt: `2026-12-0${i + 1}T00:00:00Z`, key: "q.a/s" }));
    expect(M.estimate(list, "operator")).toBe(coreEstimate(list as any, "operator"));
    expect(M.estimate(list, "guardian")).toBeNull();
    expect(missionsByKey([...list, { ...list[0], id: "9", state: "out", sentAt: "2026-12-09T00:00:00Z" }] as any)).toEqual({ "q.a/s": "out" });
  });
  it("keeps the 50 latest answers only, and the record of the older ones", () => {
    const list = Array.from({ length: 60 }, (_, i) => ({ id: String(i), agent: "operator", state: "ok", sentAt: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(), text: "t", reply: `r${i}` }));
    const kept = trim(list);
    expect(kept).toHaveLength(60);
    expect(kept.filter((m: any) => m.reply !== undefined)).toHaveLength(KEEP_REPLIES);
    expect(kept[0]).toEqual({ id: "0", agent: "operator", state: "ok", sentAt: list[0].sentAt, dropped: true });
    expect(kept.at(-1).reply).toBe("r59");
  });
});

describe("missions over HTTP, with the fake openclaw", () => {
  it("send → out → ok, after the agent's delay; the answer as text; the text never in argv nor in a journal", async () => {
    const s = await server(["--allow-ask"], { FAKE_OPENCLAW_AGENT_DELAY_MS: "700", FAKE_OPENCLAW_REPLY: "<b>{agent}</b> did it ({chars})" });
    const secret = "a private instruction for the mission 7";
    const r = await api(s, "POST", "/api/missions", { agent: "operator", text: secret, quest: "core.mail", step: "send", key: "core.mail/send", target: "agent:operator" });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ agent: "operator", state: "out", key: "core.mail/send", chars: secret.length, hasReply: false });
    const listed = await api(s, "GET", "/api/missions");
    expect(listed.body.missions.find((m: any) => m.id === r.body.id).state).toBe("out");
    expect(JSON.stringify(listed.body)).not.toContain(secret);
    const back = await stateOf(s, r.body.id);
    expect(back.body).toMatchObject({ state: "ok", reply: `<b>operator</b> did it (${secret.length})`, text: secret });
    expect(back.body.durationMs).toBeGreaterThanOrEqual(600);
    expect((await api(s, "GET", "/api/missions")).body.estimates.operator).toBe(back.body.durationMs);
    // argv: the text is on stdin only; the fakes' journal and the runs journal never hold it.
    const c = calls(s.home).filter(x => x.bin === "openclaw" && x.argv[0] === "agent");
    expect(c.at(-1)).toMatchObject({ argv: ["agent", "--agent", "operator", "--timeout", "180", "--message-file", "-", "--json"], stdinBytes: secret.length });
    expect(readFileSync(join(s.home, "calls.jsonl"), "utf8")).not.toContain("private instruction");
    const runs = join(s.home, ".local/share/alta/world-demo/logs/runs.jsonl");
    expect(existsSync(runs) && readFileSync(runs, "utf8").includes("private instruction")).toBe(false);
    // Kept in the game's folder for the owner only.
    const file = join(s.home, ".local/share/alta/world-demo/missions/missions.json");
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(statSync(join(s.home, ".local/share/alta/world-demo/missions")).mode & 0o777).toBe(0o700);
    // A demo says no event: nothing of it reaches the machine's journal.
    expect(existsSync(join(s.home, ".local/state/alta/events"))).toBe(false);
  });

  it("outside a demo, a mission says its events: who and how long, never the words", async () => {
    const env = sandboxEnv(undefined, { FAKE_OPENCLAW_REPLY: "the answer in words" });
    const s = await launchServer(["--allow-ask"], { env, home: env.ALTA_USER_HOME });
    servers.push(s);
    const r = await api(s, "POST", "/api/missions", { agent: "daemon", text: "a private instruction" });
    expect(r.status).toBe(200);
    const back = await stateOf(s, r.body.id);
    expect(back.body.state).toBe("ok");
    const journal = readFileSync(join(s.home, ".local/state/alta/events/events.jsonl"), "utf8");
    const events = journal.trim().split("\n").map(l => JSON.parse(l));
    expect(events.map((e: any) => [e.name, e.source, e.data.agent, e.data.via, e.data.mission])).toEqual([
      ["agent.asked", "missions", "main", "mission", r.body.id], ["agent.answered", "missions", "main", "mission", r.body.id]]);
    expect(events[1].data.ms).toBe(back.body.durationMs);
    expect(journal).not.toMatch(/private instruction|answer in words/);
  });

  it("the daemon is sent as main; a bad request is refused", async () => {
    const s = await server();
    const r = await api(s, "POST", "/api/missions", { agent: "daemon", text: "hello" });
    expect((await stateOf(s, r.body.id)).body).toMatchObject({ state: "ok", reply: "main heard you (5 characters)." });
    expect((await api(s, "POST", "/api/missions", { agent: "main", text: "hello" })).status).toBe(400);
    expect((await api(s, "POST", "/api/missions", { agent: "operator", text: "x".repeat(4001) })).status).toBe(400);
    expect((await api(s, "POST", "/api/missions", { agent: "operator", text: "x", key: "../../etc" })).status).toBe(400);
    expect((await api(s, "GET", "/api/missions/nope")).status).toBe(404);
  });

  it("a failure: the agent did not answer", async () => {
    const s = await server(["--allow-ask"], { FAKE_OPENCLAW_FAIL: "agent" });
    const r = await api(s, "POST", "/api/missions", { agent: "guardian", text: "look at this" });
    expect((await stateOf(s, r.body.id)).body).toMatchObject({ state: "failed", error: "the agent did not answer: fake openclaw: agent fails (FAKE_OPENCLAW_FAIL)" });
  });

  it("a mission past its time fails, and the agent can leave again", async () => {
    const s = await server(["--allow-ask"], { FAKE_OPENCLAW_AGENT_DELAY_MS: "4000", ALTA_MISSION_TIMEOUT_MS: "400" });
    const r = await api(s, "POST", "/api/missions", { agent: "reviewer", text: "slow" });
    const back = await stateOf(s, r.body.id);
    expect(back.body).toMatchObject({ state: "failed", error: "the agent did not come back in time" });
    expect(back.body.durationMs).toBeLessThan(3000);
    expect((await api(s, "POST", "/api/missions", { agent: "reviewer", text: "again" })).status).toBe(200);
  });

  it("one mission per agent (409), three agents at most (409); archive only once back", async () => {
    const s = await server(["--allow-ask"], { FAKE_OPENCLAW_AGENT_DELAY_MS: "1500" });
    const a = await api(s, "POST", "/api/missions", { agent: "operator", text: "one" });
    expect(a.status).toBe(200);
    const again = await api(s, "POST", "/api/missions", { agent: "operator", text: "two" });
    expect(again).toMatchObject({ status: 409, body: { error: "this agent is already on a mission" } });
    expect((await api(s, "POST", "/api/missions", { agent: "guardian", text: "g" })).status).toBe(200);
    expect((await api(s, "POST", "/api/missions", { agent: "reviewer", text: "r" })).status).toBe(200);
    expect((await api(s, "POST", "/api/missions", { agent: "architect", text: "x" }))).toMatchObject({ status: 409, body: { error: "3 agents are already on a mission" } });
    expect((await api(s, "POST", `/api/missions/${a.body.id}/archive`)).status).toBe(409);
    await stateOf(s, a.body.id);
    const ar = await api(s, "POST", `/api/missions/${a.body.id}/archive`);
    expect(ar).toMatchObject({ status: 200, body: { archived: true, state: "ok" } });
    expect((await api(s, "GET", `/api/missions/${a.body.id}`)).body.reply).toBe("operator heard you (3 characters)."); // never erased
  });

  it("a page reloaded during a mission finds it again (out, then back), served from the server", async () => {
    const s = await server(["--allow-ask"], { FAKE_OPENCLAW_AGENT_DELAY_MS: "900" });
    const r = await api(s, "POST", "/api/missions", { agent: "architect", text: "plan it", key: "core.team/plan" });
    // A new page knows nothing: it asks the list, as the client does at boot.
    const fresh = await api(s, "GET", "/api/missions");
    expect(fresh.body.missions.find((m: any) => m.key === "core.team/plan")).toMatchObject({ id: r.body.id, state: "out" });
    const back = await until(() => api(s, "GET", "/api/missions"), x => x.body.missions.find((m: any) => m.id === r.body.id).state === "ok");
    expect(back.body.missions.find((m: any) => m.id === r.body.id)).toMatchObject({ hasReply: true, agent: "architect" });
  });

  it("a server stopped during a mission says so at the next start, never 'on its way' forever", async () => {
    const home = mkdtempSync(join(tmpdir(), "world-missions-restart-"));
    const s = await server(["--allow-ask"], { FAKE_OPENCLAW_AGENT_DELAY_MS: "5000" }, home);
    const r = await api(s, "POST", "/api/missions", { agent: "operator", text: "long one" });
    s.stop();
    await new Promise(x => setTimeout(x, 300));
    const s2 = await server(["--allow-ask"], {}, home);
    expect((await api(s2, "GET", `/api/missions/${r.body.id}`)).body).toMatchObject({ state: "failed", error: "Alta stopped during the mission" });
    expect((await api(s2, "POST", "/api/missions", { agent: "operator", text: "again" })).status).toBe(200);
  });

  it("403 without --allow-ask, and nothing reaches openclaw; reading still works", async () => {
    const s = await server([]);
    const r = await api(s, "POST", "/api/missions", { agent: "operator", text: "hello" });
    expect(r).toMatchObject({ status: 403, body: { error: "turned off", cap: "ask", flag: "--allow-ask" } });
    expect(calls(s.home).filter(x => x.argv[0] === "agent")).toEqual([]);
    expect((await api(s, "GET", "/api/missions")).status).toBe(200);
  });
});

describe("the missions module, in process", () => {
  it("refuses without the capability, before any plan", async () => {
    const m = M.createMissions({ caps: { ask: false }, host: { os: "macos", arch: "arm64", mode: "local", has: [] }, dir: mkdtempSync(join(tmpdir(), "world-m-")) });
    await expect(m.send({ agent: "operator", text: "x" })).rejects.toMatchObject({ status: 403 });
  });
});
