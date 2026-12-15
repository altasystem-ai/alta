// `alta system bind <kind> <provider>` (RFC 0031 §6), through a sandboxed server with --allow-install: the plan printed
// and nothing changed without --yes; with --yes, the machine's default written and each agent that follows it changed.
// A usage error for a bad kind or word; the server's refusal for a provider of another kind. A temporary home, the fakes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { EXIT, main } from "../tools/cli/src/world/cli";

let srv: Running;
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
const token = process.env.ALTA_TOKEN;
async function alta(...argv: string[]) {
  const out: string[] = [], err: string[] = [];
  const code = await main([...argv, "--server", srv.base], { out: x => out.push(x), err: x => err.push(x), cwd: HOME });
  return { code, out: out.join("\n"), err: err.join("\n") };
}
const answers = () => JSON.parse(readFileSync(join(HOME, ".config/alta/onboarding.json"), "utf8"));
const post = async (path: string, body: unknown) => (await fetch(srv.base + path, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" }, body: JSON.stringify(body) })).status;

beforeAll(async () => {
  process.env.ALTA_TOKEN = "test-token";
  srv = await launchServer(["--allow-install"], { env, home: HOME });
  expect(await post("/api/charts/consent", { id: "alta-os" })).toBe(200);
  expect(await post("/api/charts/answer", { id: "alta-os", need: "mind", provider: "claude" })).toBe(200);
}, 60000);
afterAll(() => { srv?.stop(); if (token === undefined) delete process.env.ALTA_TOKEN; else process.env.ALTA_TOKEN = token; });

describe("alta system bind", () => {
  it("prints the plan and changes nothing without --yes", async () => {
    const r = await alta("system", "bind", "mind", "codex");
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    expect(r.out).toContain("mind: claude → codex");
    expect(r.out).toContain("machine/alta-os (mind, from claude): its install is not finished, its answer is rewritten");
    expect(r.out).toContain("what they are asked goes to ChatGPT instead of Claude");
    expect(r.out).toContain("to connect first: Connect the ChatGPT subscription.");
    expect(r.out).toMatch(/Run it again with --yes to change it\.$/);
    expect(answers().model).toBe("claude");
    const j = JSON.parse((await alta("system", "bind", "mind", "codex", "--json")).out);
    expect(j).toMatchObject({ kind: "mind", provider: "codex", from: "claude" });
  });
  it("with --yes: the default written, the agent that follows changed", async () => {
    const r = await alta("system", "bind", "mind", "codex", "--yes");
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    expect(r.out).toContain("mind: the default is codex now");
    expect(r.out).toContain("machine/alta-os: its answer rewritten");
    expect(answers().model).toBe("codex");
    expect((await alta("system", "bind", "mind", "codex")).out).toContain("nothing changes: it is the default already");
  });
  it("refuses a bad command, a kind that is not an account, a provider of another kind", async () => {
    expect((await alta("system", "bind", "mind")).code).toBe(EXIT.usage);
    expect((await alta("system", "list")).code).toBe(EXIT.usage);
    expect((await alta("system", "bind", "Mind", "x")).code).toBe(EXIT.usage);
    const k = await alta("system", "bind", "channel", "telegram");
    expect(k.code).toBe(1);
    expect(k.err).toMatch(/^channel: kind: one of mind/);
    expect((await alta("system", "bind", "mind", "ollama")).code).toBe(1);
  });
});
