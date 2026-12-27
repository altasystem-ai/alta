// `judge` of the adapter openclaw (alta-runtime-0.1 §3.11): the model OpenClaw reaches by a key, or Claude by the sign-in of
// Claude Code when OpenClaw says it has no key. The refusal is the one a real OpenClaw 2026.12 gives. On the fakes.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const env = sandboxEnv();
Object.assign(process.env, env);
const HOME = env.ALTA_USER_HOME as string, LOG = join(HOME, "judge.log");
const { judge } = await import("../runtimes/openclaw/lib/judge.mjs" as any);
const calls = () => (existsSync(LOG) ? readFileSync(LOG, "utf8").trim().split("\n").map(l => JSON.parse(l)) : []).filter((c: any) => c.bin === "claude-judge");
const put = (f: string, text = "") => writeFileSync(join(HOME, f), text);

beforeEach(() => { process.env.FAKE_LOG = LOG; process.env.ALTA_FLOW_AGENT_ENV = "ALTA_USER_HOME,FAKE_LOG"; process.env.ANTHROPIC_API_KEY = "k"; process.env.CLAUDE_CODE_OAUTH_TOKEN = "t"; });
afterEach(() => { for (const k of ["FAKE_INFER_SAYS", "FAKE_INFER_FAILS", "ANTHROPIC_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN", "FAKE_LOG", "ALTA_FLOW_AGENT_ENV"]) delete process.env[k]; for (const f of [".fake-claude-says", ".fake-claude-refused", "judge.log"]) rmSync(join(HOME, f), { force: true }); });

it("asks OpenClaw when it has a key", async () => {
  process.env.FAKE_INFER_SAYS = "no";
  expect(await judge({ text: "A question" })).toEqual({ reply: "no" });
  expect(calls()).toEqual([]);
});
it("without a key, asks Claude by the sign-in of Claude Code: no tool, nothing kept, the text never in argv", async () => {
  put(".fake-claude-says", "no");
  expect(await judge({ text: "A question on a bank" })).toEqual({ reply: "no" });
  const [c] = calls();
  expect(c.argv).toEqual(expect.arrayContaining(["-p", "--safe-mode", "--restricted", "--strict-mcp-config", "--no-session-persistence"]));
  expect(c.argv[c.argv.indexOf("--tools") + 1]).toBe("");
  expect(JSON.stringify(c)).not.toContain("bank");
  for (const k of ["ANTHROPIC_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN"]) expect(c.given).not.toContain(k);   // the sign-in it keeps, as the agents
});
it("a limit reached is an error, never an answer", async () => {
  put(".fake-claude-refused");
  expect(await judge({ text: "A question" })).toEqual({ error: "Claude Code: You've hit your session limit · resets 3am", code: "RuntimeRefused" });
});
it("any other failure stays OpenClaw's: the text goes to no other service", async () => {
  process.env.FAKE_INFER_FAILS = "No API key found for provider \"openai\".";
  expect(await judge({ text: "A question" })).toMatchObject({ code: "RuntimeRefused" });
  expect(calls()).toEqual([]);
});
