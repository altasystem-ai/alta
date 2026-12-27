// Several accounts of one AI (RFC 0039 §1, §4): the accounts of a provider from the runtime's logins and the owner's
// order (core/system/accounts.ts), their place in the document's connections, the adapter's reading of OpenClaw's two
// documents, and the three executors played on the fake openclaw (the argv it got, the order it keeps, the accounts
// file Alta writes). Everything in a temporary home.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

const HOME = mkdtempSync(join(tmpdir(), "alta-accounts-"));
Object.assign(process.env, sandboxEnv(HOME));

const A = await import("../core/system/accounts");
const { connectionRows } = await import("../core/system/connections") as any;
const OCA = await import("../runtimes/openclaw/lib/accounts.mjs" as any);
const SET = await import("../runtimes/openclaw/exec/account-set.mjs" as any);
const rt = await import("../server/runtimes/index.mjs" as any);
const order = (await import("../server/exec/account-order.mjs" as any)).default;
const remove = (await import("../server/exec/account-remove.mjs" as any)).default;
const { accountsPath, readAccountsFile } = await import("../server/lib/accounts-file.mjs" as any);

const NOW = "2026-12-21T10:00:00Z";
const fakeModels = join(HOME, ".fake-openclaw-models.json");
const seed = (profiles: any[], routes: any[] = []) => {
  writeFileSync(fakeModels, JSON.stringify({ defaultModel: null, resolvedDefault: null, auth: { runtimeAuthRoutes: routes, providersWithOAuth: [] }, profiles }));
  OCA.forget();
};

describe("a provider's accounts (core/system/accounts.ts)", () => {
  const logins = [
    { id: "anthropic:account-2", who: "team@corner-bakery.fr", plan: "Token" },
    { id: "anthropic:route-claude-cli", who: "Claude Code" },
    { id: "anthropic:account-3", who: "sk-ant-api03-abcdefghijklmnop1234567890" },
  ];
  it("in the runtime's order; the first usable one in use, the others next", () => {
    expect(A.accountsOf(logins, undefined, "claude", NOW).map(a => [a.id, a.state])).toEqual([
      ["anthropic:account-2", "in-use"], ["anthropic:route-claude-cli", "ready"], ["anthropic:account-3", "ready"]]);
  });
  it("the owner's order first, the logins it does not name after; an id the runtime no longer has is dropped", () => {
    const file = { schema: A.ACCOUNTS_SCHEMA, providers: { claude: { order: ["anthropic:route-claude-cli", "anthropic:gone"] } } } as const;
    expect(A.accountsOf(logins, file as any, "claude", NOW).map(a => a.id)).toEqual(["anthropic:route-claude-cli", "anthropic:account-2", "anthropic:account-3"]);
  });
  it("limited until a date that has not passed; signed out; a later one takes over", () => {
    const l = [{ id: "anthropic:a", limitedUntil: "2026-12-21T14:00:00Z" }, { id: "anthropic:b", signedOut: true }, { id: "anthropic:c" }, { id: "anthropic:d", limitedUntil: "2026-12-21T09:00:00Z" }];
    expect(A.accountsOf(l, undefined, "claude", NOW).map(a => [a.state, a.until])).toEqual([
      ["limited", "2026-12-21T14:00:00Z"], ["signed-out", undefined], ["in-use", undefined], ["ready", undefined]]);
  });
  it("never shows what looks like a secret: the login's name instead", () => {
    expect(A.accountsOf(logins, undefined, "claude", NOW)[2].who).toBe("account-3");
  });
  it("a long address is no secret, and a login whose name looks like a key is masked: the document stays valid", () => {
    const l = [{ id: "openai:jeanbaptistemartin1985@example.test", who: "jeanbaptistemartin1985@example.test" }, { id: "openai:user-4f7c84da956e934dcb89" }, { id: "openai:c", who: "sk-ant0123456789abcdefghij" }];
    const rows = A.accountsOf(l, undefined, "codex", NOW);
    expect(rows.map(a => a.who)).toEqual(["jeanbaptistemartin1985@example.test", "••••b89", "c"]);
    expect(A.accountsProblems(rows, "c")).toEqual([]);
  });
  it("the document refuses two accounts in use, an id that is no login, an unknown key", () => {
    const bad = A.accountsProblems([{ id: "anthropic:a", who: "a", state: "in-use" }, { id: "nope", who: "b", state: "in-use", token: "x" }], "c");
    expect(bad.map(p => p.field)).toEqual(expect.arrayContaining(["c.accounts", "c.accounts[1].id", "c.accounts[1].token"]));
    expect(A.accountsProblems([{ id: "anthropic:a", who: "a", state: "in-use" }], "c")).toEqual([]);
  });
  it("the accounts file: one order per provider, nothing else", () => {
    expect(A.accountsFileProblems({ schema: A.ACCOUNTS_SCHEMA, providers: { claude: { order: ["anthropic:a"] } } })).toEqual([]);
    expect(A.accountsFileProblems({ schema: A.ACCOUNTS_SCHEMA, providers: { claude: { order: ["anthropic:a"], back: "full" } } })).not.toEqual([]);
    expect(A.withOrder(undefined, "codex", ["openai:a"])).toEqual({ schema: A.ACCOUNTS_SCHEMA, providers: { codex: { order: ["openai:a"] } } });
  });
});

describe("the document's account rows list their accounts", () => {
  const rows = connectionRows({
    releases: [{ chart: "alta-os", space: "machine", system: true, bindings: { mind: "claude" }, health: "healthy", needs: { mind: { health: "healthy" } } }],
    catalog: [], spaces: [],
    accounts: (id: string) => (id === "claude" ? A.accountsOf([{ id: "anthropic:route-claude-cli", who: "Claude Code" }, { id: "anthropic:account-2", who: "b@example.test" }], undefined, id, NOW)
      : id === "gemini" ? A.accountsOf([{ id: "google:account-2", who: "account-2" }, { id: "google:account-3", who: "account-3" }], undefined, id, NOW) : undefined),
  });
  it("an AI the runtime holds logins of is connected and shows them, though no chart uses it and no proof of Alta saw it", () => {
    const g = rows.find((r: any) => r.id === "provider/gemini");
    expect(g.status).toBe("connected");
    expect(g.accounts.map((a: any) => a.id)).toEqual(["google:account-2", "google:account-3"]);
  });
  it("on a connected account, in their order; none on the others", () => {
    expect(rows.find((r: any) => r.id === "provider/claude").accounts.map((a: any) => a.state)).toEqual(["in-use", "ready"]);
    expect(rows.find((r: any) => r.id === "provider/codex").accounts).toBeUndefined();
    expect(rows.find((r: any) => r.id === "provider/claude").detail).toBeUndefined();
  });
  it("an AI the runtime keeps the logins of with none is not connected, whatever another program's sign-in says; it lists none, to add the first", () => {
    // ChatGPT through Codex signed in on the Mac, no login of OpenClaw: the agents cannot use it.
    const r = connectionRows({ releases: [], catalog: [], spaces: [], signedIn: (id: string) => id === "codex", accounts: (id: string) => (id === "codex" ? [] : undefined) });
    const c = r.find((x: any) => x.id === "provider/codex");
    expect(c.status).toBe("available");
    expect(c.accounts).toEqual([]);
    // Without the runtime's answer, Alta's own proof still says it.
    expect(connectionRows({ releases: [], catalog: [], spaces: [], signedIn: (id: string) => id === "codex" }).find((x: any) => x.id === "provider/codex").status).toBe("connected");
    expect(A.accountsProblems([], "c")).toEqual([]);
  });
});

describe("OpenClaw's logins as accounts (runtimes/openclaw/lib/accounts.mjs)", () => {
  it("in OpenClaw's order of each provider, the profiles it does not name after", () => {
    const list = { profiles: [{ id: "google:a", provider: "google", type: "api_key" }, { id: "google:b", provider: "google", type: "api_key" }, { id: "google:c", provider: "google", type: "api_key" }] };
    expect(OCA.accountsFrom(list, {}, NOW, { google: ["google:c", "google:a"] }).gemini.map((a: any) => a.id)).toEqual(["google:c", "google:a", "google:b"]);
  });
  it("keyed by Alta's providers; a ChatGPT key is no ChatGPT account; the Claude Code route is one account; a login with no email is named by its profile", () => {
    const list = { profiles: [
      { id: "anthropic:account-2", provider: "anthropic", type: "token", email: "b@example.test", cooldownUntil: "2026-12-21T12:00:00Z" },
      { id: "openai:account-2", provider: "openai", type: "oauth", email: "c@example.test" },
      { id: "openai:key", provider: "openai", type: "api_key" },
      { id: "google:account-2", provider: "google", type: "api_key" },
      { id: "anthropic:old", provider: "anthropic", type: "token", expiresAt: "2026-12-01T00:00:00Z" },
    ] };
    const status = { auth: { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli" }] } };
    expect(OCA.accountsFrom(list, status, NOW)).toEqual({
      claude: [{ id: "anthropic:route-claude-cli", who: "Claude Code" }, { id: "anthropic:account-2", who: "b@example.test", plan: "Token", limitedUntil: "2026-12-21T12:00:00Z" }, { id: "anthropic:old", who: "old", plan: "Token", signedOut: true }],
      codex: [{ id: "openai:account-2", who: "c@example.test" }],
      gemini: [{ id: "google:account-2", who: "account-2", plan: "API key" }],
    });
  });
  it("a route through another program's sign-in (Codex for ChatGPT too) is one account", () => {
    expect(OCA.accountsFrom({ profiles: [] }, { auth: { runtimeAuthRoutes: [{ provider: "openai", runtime: "codex" }] } }, NOW)).toEqual({ claude: [], codex: [{ id: "openai:route-codex", who: "Codex" }] });
  });
  it("Claude and ChatGPT with no login OpenClaw can use: empty lists, not left out; Gemini, whose key may be Alta's, left out", () => {
    // The Mac where Codex was signed in through the ChatGPT app and OpenClaw held no ChatGPT login.
    expect(OCA.accountsFrom({ profiles: [] }, { auth: { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli" }], providersWithOAuth: [] } }, NOW))
      .toEqual({ claude: [{ id: "anthropic:route-claude-cli", who: "Claude Code" }], codex: [] });
  });
  it("the next name of a new login, and OpenClaw's own command for each provider, on the main agent's store", () => {
    expect(SET.nextName(["anthropic:account-2"], "anthropic")).toBe("account-3");
    expect(SET.addArgs("claude", "anthropic:account-3")).toEqual(["models", "auth", "paste-token", "--provider", "anthropic", "--profile-id", "anthropic:account-3", "--agent", "main"]);
    expect(SET.FIRST.claude).toEqual({ name: "claude", args: ["setup-token"] });
    expect(SET.addArgs("codex", "openai:account-2")).toEqual(["models", "auth", "login", "--provider", "openai", "--profile-id", "openai:account-2", "--agent", "main"]);
    expect(SET.addArgs("gemini", "google:account-2")).toEqual(["models", "auth", "paste-api-key", "--provider", "google", "--profile-id", "google:account-2", "--agent", "main"]);
    expect(SET.orderArgs("claude", ["anthropic:route-claude-cli", "anthropic:a", "anthropic:b"])).toEqual(["models", "auth", "order", "set", "--provider", "anthropic", "--agent", "main", "anthropic:a", "anthropic:b"]);
  });
  it("the Terminal window: an id with a colon is a constant argument; the Gateway comes back when the window closes", async () => {
    const { script } = await import("../server/exec/terminal.mjs" as any);
    const sh = script("/usr/bin/openclaw", SET.addArgs("claude", "anthropic:account-2"), "Alta", undefined, { before: [SET.STOP], after: [["gateway", "start"]], first: { path: "/usr/bin/claude", args: ["setup-token"] } });
    // Claude Code signs in first, with the Gateway still running; it stops only for the paste, under the trap that
    // starts it again.
    const at = (x: string) => sh.indexOf(x);
    expect(sh).toMatch(/trap .*'gateway'.*'start'.* INT HUP TERM\n/);
    const gateway = sh.search(/trap .*'gateway'.*'start'/);
    expect(at("trap 'exit 130' INT HUP TERM")).toBeLessThan(at("'/usr/bin/claude' 'setup-token'"));
    expect(at("'/usr/bin/claude' 'setup-token'")).toBeLessThan(gateway);
    expect(gateway).toBeLessThan(at("'stop' '--force'"));
    expect(at("'stop' '--force'")).toBeLessThan(at("'paste-token'"));
    expect(() => script("/usr/bin/openclaw", ["a;b"], "Alta")).toThrow("argument is not constant");
  });
  it("the window asks the token before anything stops, then gives it to OpenClaw on its standard input; nothing typed, nothing stopped", async () => {
    const { execFileSync } = await import("node:child_process");
    const { script } = await import("../server/exec/terminal.mjs" as any);
    const file = join(HOME, "paste.command");
    const sh = script(process.env.ALTA_OPENCLAW!, SET.addArgs("claude", "anthropic:account-8"), "Alta", undefined, { before: [SET.STOP], after: [["gateway", "start"]], first: { path: "/usr/bin/true", args: ["setup-token"] }, secret: SET.SECRET.claude });
    expect(sh.indexOf("read -r ALTA_SECRET")).toBeLessThan(sh.indexOf("'stop' '--force'"));
    // Said whole (the window keeps 200 plain characters), and what to do when no token was printed.
    for (const t of Object.values(SET.SECRET) as string[]) expect(t.length).toBeLessThanOrEqual(200);
    expect(SET.SECRET.claude).toMatch(/No token above: press Enter, nothing changes/);
    expect(sh).not.toMatch(/'sk-|\$ALTA_SECRET'/);
    writeFileSync(file, sh, { mode: 0o700 });
    const run = (input: string) => { const before = calls(HOME).length; let code = 0; try { execFileSync("/bin/sh", [file], { env: { ...process.env, FAKE_TTY: "1" }, input, stdio: "pipe" }); } catch (e: any) { code = e.status; } return { code, argv: calls(HOME).slice(before).filter(c => c.bin === "openclaw") }; };
    const none = run("\n");
    expect(none.code).not.toBe(0);
    expect(none.argv).toEqual([]);
    const ok = run("sk-ant-oat01-fake-token\n");
    expect(ok.code).toBe(0);
    expect(ok.argv.map(c => c.argv.slice(0, 3).join(" "))).toEqual(["gateway stop --force", "models auth paste-token", "gateway start"]);
    expect(ok.argv[1].stdinBytes).toBeGreaterThan(10);
    expect(JSON.parse(readFileSync(fakeModels, "utf8")).profiles.map((p: any) => p.id)).toContain("anthropic:account-8");
  });
  it("a cancelled or failed setup-token ends the window there: the Gateway is never stopped", async () => {
    const { execFileSync } = await import("node:child_process");
    const { script } = await import("../server/exec/terminal.mjs" as any);
    const file = join(HOME, "signin.command");
    writeFileSync(file, script(process.env.ALTA_OPENCLAW!, SET.addArgs("claude", "anthropic:account-9"), "Alta", undefined, { before: [SET.STOP], after: [["gateway", "start"]], first: { path: "/usr/bin/false", args: ["setup-token"] } }), { mode: 0o700 });
    const before = calls(HOME).length;
    let code = 0;
    try { execFileSync("/bin/sh", [file], { env: process.env, stdio: "pipe" }); } catch (e: any) { code = e.status; }
    expect(code).not.toBe(0);
    expect(calls(HOME).slice(before).filter(c => c.bin === "openclaw").map(c => c.argv.join(" "))).toEqual([]);
  });
  it("a setup-token interrupted with Ctrl-C ends the window, even when it ends with code 0: no token asked, nothing stopped", async () => {
    const { spawn } = await import("node:child_process");
    const { script } = await import("../server/exec/terminal.mjs" as any);
    // Like `claude setup-token`: Ctrl-C makes it end with code 0.
    const first = join(HOME, "setup-token-fake");
    const ready = join(HOME, "setup-token-ready");
    writeFileSync(first, `#!/bin/sh\ntrap 'exit 0' INT\n: > '${ready}'\nwhile :; do sleep 0.05; done\n`, { mode: 0o700 });
    const file = join(HOME, "interrupt.command");
    writeFileSync(file, script(process.env.ALTA_OPENCLAW!, SET.addArgs("claude", "anthropic:account-7"), "Alta", undefined, { before: [SET.STOP], after: [["gateway", "start"]], first: { path: first, args: ["setup-token"] }, secret: SET.SECRET.claude }), { mode: 0o700 });
    for (const shell of ["/bin/sh", ...(existsSync("/bin/bash") ? ["/bin/bash"] : [])]) {
      const before = calls(HOME).length;
      // Its own process group, as a Terminal window's: Ctrl-C reaches the window's shell and the program alike.
      const child = spawn(shell, shell.endsWith("bash") ? ["--posix", file] : [file], { env: { ...process.env, FAKE_TTY: "1" }, detached: true, stdio: ["pipe", "pipe", "pipe"] });
      let out = "";
      child.stdout.on("data", d => { out += d; });
      const end = new Promise<number | null>(r => child.on("exit", code => r(code)));
      for (let i = 0; i < 100 && !existsSync(ready); i++) await new Promise(r => setTimeout(r, 50));
      expect(existsSync(ready)).toBe(true);
      process.kill(-child.pid!, "SIGINT");
      const code = await Promise.race([end, new Promise<string>(r => setTimeout(() => r("still waiting"), 5000))]);
      if (code === "still waiting") process.kill(-child.pid!, "SIGKILL");
      expect(code).toBe(130);
      expect(out).not.toMatch(/Paste the token/);
      expect(calls(HOME).slice(before).filter(c => c.bin === "openclaw")).toEqual([]);
      rmSync(ready);
    }
  });
  it("refuses what is not an account; a sign-in of another program is removed by signing that program out, reconnected by its own sign-in", () => {
    expect(SET.accountRemove.validate({ provider: "claude", account: "anthropic:route-claude-cli" })).toEqual([]);
    expect(SET.accountRemove.validate({ provider: "claude", account: "anthropic:route-unknown" })).not.toEqual([]);
    expect(SET.accountRemove.validate({ provider: "claude", account: "openai:account-2" })).not.toEqual([]);
    expect(SET.accountAdd.validate({ provider: "claude", account: "anthropic:route-claude-cli" })).not.toEqual([]);
    expect(SET.accountAdd.validate({ provider: "codex", account: "openai:account-2" })).toEqual([]);
    expect(SET.accountAdd.validate({ provider: "codex", account: "openai:a b" })).not.toEqual([]);
    expect(SET.accountOrder.validate({ provider: "claude", order: "anthropic:a,anthropic:a" })).not.toEqual([]);
    expect(SET.accountAdd.validate({ provider: "mistral" })).not.toEqual([]);
    expect(SET.accountAdd.validate({ provider: "codex" })).toEqual([]);
  });
});

describe("the executors on the fake openclaw", () => {
  beforeEach(() => seed([
    { id: "openai:account-2", provider: "openai", type: "oauth", email: "a@example.test" },
    { id: "openai:account-3", provider: "openai", type: "oauth", email: "b@example.test" },
  ]));
  it("the verb accounts reads OpenClaw's logins", async () => {
    expect((await rt.call("openclaw", "accounts", {}, "check")).accounts.codex.map((a: any) => a.id)).toEqual(["openai:account-2", "openai:account-3"]);
  });
  it("account.order: OpenClaw's order changed with its own command, the Gateway stopped around it, and kept in Alta's accounts file", async () => {
    const before = calls(HOME).length;
    expect(await order.run({ provider: "codex", order: "openai:account-3,openai:account-2" }, {})).toMatchObject({ ok: true });
    const argv = calls(HOME).slice(before).filter(c => c.bin === "openclaw").map(c => c.argv.join(" "));
    const set = "models auth order set --provider openai --agent main openai:account-3 openai:account-2";
    expect(argv.indexOf("gateway stop --force")).toBeGreaterThanOrEqual(0);
    expect(argv.indexOf("gateway stop --force")).toBeLessThan(argv.indexOf(set));
    expect(argv.indexOf(set)).toBeLessThan(argv.indexOf("gateway start"));
    // OpenClaw keeps the order apart from its list of profiles: the verb reads it.
    expect(JSON.parse(readFileSync(fakeModels, "utf8")).order).toEqual({ openai: ["openai:account-3", "openai:account-2"] });
    OCA.forget();
    expect((await rt.call("openclaw", "accounts", {}, "check")).accounts.codex.map((a: any) => a.id)).toEqual(["openai:account-3", "openai:account-2"]);
    expect(readAccountsFile()).toEqual({ schema: A.ACCOUNTS_SCHEMA, providers: { codex: { order: ["openai:account-3", "openai:account-2"] } } });
    expect(existsSync(accountsPath())).toBe(true);
  });
  it("account.remove: the Gateway stopped, the login signed out, the Gateway started again", async () => {
    const before = calls(HOME).length;
    expect(await remove.run({ provider: "codex", account: "openai:account-2" }, {})).toMatchObject({ ok: true });
    const argv = calls(HOME).slice(before).filter(c => c.bin === "openclaw").map(c => c.argv.join(" "));
    const out = "models auth logout openai:account-2 --yes --agent main";
    expect(argv.indexOf("gateway stop --force")).toBeGreaterThanOrEqual(0);
    expect(argv.indexOf("gateway stop --force")).toBeLessThan(argv.indexOf(out));
    expect(argv.indexOf(out)).toBeLessThan(argv.indexOf("gateway start"));
    expect(JSON.parse(readFileSync(fakeModels, "utf8")).profiles.map((p: any) => p.id)).toEqual(["openai:account-3"]);
  });
  it("account.remove of the last login: its plan says the agents that use the AI stop; of one among others, that they go on", async () => {
    const probe = await SET.accountRemove.probe({ provider: "codex", account: "openai:account-2" }, {});
    expect(SET.accountRemove.plan({ provider: "codex", account: "openai:account-2" }, probe).body.en).toMatch(/other ChatGPT accounts stay/);
    seed([{ id: "openai:account-2", provider: "openai", type: "oauth", email: "a@example.test" }]);
    OCA.forget();
    const last = await SET.accountRemove.probe({ provider: "codex", account: "openai:account-2" }, {});
    const plan = SET.accountRemove.plan({ provider: "codex", account: "openai:account-2" }, last);
    expect(plan.title.en).toBe("Remove the last ChatGPT account");
    // Said on the card itself, not only under "Details": what it does, and what stops with it.
    expect(plan.lead.en).toMatch(/signs this account out.*agents that use ChatGPT stop/);
    expect(plan.lead.fr).toMatch(/s'arrêtent/);
    expect(plan.body.en).toMatch(/agents that use ChatGPT stop until another ChatGPT account is added/);
    expect(plan.body.fr).toMatch(/dernier compte ChatGPT/);
  });
  it("account.remove of the Claude Code sign-in: Claude Code signs out (its own command), OpenClaw is not touched", async () => {
    const before = calls(HOME).length;
    const plan = SET.accountRemove.plan({ provider: "claude", account: "anthropic:route-claude-cli" }, { installed: true, last: true });
    expect(plan.command).toBe("claude auth logout");
    expect(plan.body.en).toMatch(/Claude Code signs out on this Mac/);
    expect(plan.lead.en).toMatch(/Claude Code signs out on this Mac.*agents that use Claude stop/);
    expect(await remove.run({ provider: "claude", account: "anthropic:route-claude-cli" }, {})).toMatchObject({ ok: true });
    const mine = calls(HOME).slice(before);
    expect(mine.filter(c => c.bin === "claude").map(c => c.argv.join(" "))).toEqual(["auth logout"]);
    expect(mine.filter(c => c.bin === "openclaw")).toEqual([]);
  });
  it("account.add of an AI's first login says so, never \"another\"; each add says on the card that a Terminal window opens and the Gateway stops a moment", async () => {
    seed([]);
    OCA.forget();
    const probe = await SET.accountAdd.probe({ provider: "codex" }, {});
    expect(probe.first).toBe(true);
    const plan = SET.accountAdd.plan({ provider: "codex" }, probe);
    expect(plan.title.en).toBe("Add a ChatGPT account");
    expect(plan.title.fr).toBe("Ajouter un compte ChatGPT");
    expect(JSON.stringify(plan)).not.toMatch(/one more|another/);
    expect(plan.lead.en).toMatch(/A Terminal window opens/);
    expect(plan.notice.en).toMatch(/Gateway stops for a moment/);
    const more = SET.accountAdd.plan({ provider: "codex" }, { installed: true, first: false });
    expect(more.title.en).toBe("Add another ChatGPT account");
    expect(more.lead.en).toMatch(/A Terminal window opens/);
  });
  it("account.add with an account: that login signed in again under its own id, not a new one", async () => {
    const plan = SET.accountAdd.plan({ provider: "codex", account: "openai:account-3" }, { installed: true });
    expect(plan.title.en).toBe("Reconnect a ChatGPT account");
    expect(plan.command).toContain("--profile-id openai:account-3");
  });
  it("the fake answers as the real one: no --profile-id on setup-token, --agent on each change, --force to stop out of a terminal", async () => {
    const { execFileSync } = await import("node:child_process");
    const run = (args: string[]) => { try { execFileSync(process.env.ALTA_OPENCLAW!, args, { env: { ...process.env, FAKE_TTY: "1" }, stdio: "pipe" }); return ""; } catch (e: any) { return String(e.stderr); } };
    expect(run(["models", "auth", "setup-token", "--provider", "anthropic", "--profile-id", "anthropic:x"])).toContain('does not recognize option "--profile-id"');
    expect(run(["models", "auth", "logout", "openai:account-2", "--yes"])).toContain("Pass --agent");
    expect(run(["models", "auth", "order", "set", "--provider", "openai", "openai:account-2"])).toContain("Pass --agent");
    let refused = "";
    try { execFileSync(process.env.ALTA_OPENCLAW!, ["gateway", "stop"], { env: { ...process.env, FAKE_TTY: "0" }, stdio: "pipe" }); } catch (e: any) { refused = String(e.stderr); }
    expect(refused).toContain("--force");
  });
  it("a document written from the last reading right after a start keeps the accounts of the one already written", async () => {
    const { observeAccounts, systemPath } = await import("../server/system/document.mjs" as any);
    const { mkdirSync } = await import("node:fs");
    const { dirname } = await import("node:path");
    mkdirSync(dirname(systemPath()), { recursive: true });
    writeFileSync(systemPath(), JSON.stringify({ connections: [{ id: "provider/codex", kind: "account", provider: "codex", accounts: [{ id: "openai:a", who: "a@example.test", state: "in-use" }, { id: "openai:b", who: "b@example.test", state: "limited", until: "2026-12-21T14:00:00Z" }] }] }));
    expect(await observeAccounts({ cached: true, runtime: "openclaw" })).toEqual({ codex: [{ id: "openai:a", who: "a@example.test" }, { id: "openai:b", who: "b@example.test", limitedUntil: "2026-12-21T14:00:00Z" }] });
  });
  it("at the server's start the runtime's logins are read once, and the document's reading from the last one has them", async () => {
    const { observeAccounts, readAccountsAtStart } = await import("../server/system/document.mjs" as any);
    const fresh = await rt.call("openclaw", "accounts", {}, "check");
    await readAccountsAtStart();
    expect(await observeAccounts({ cached: true, runtime: "openclaw" })).toEqual(fresh.accounts);
  });
  it("account.order: a Gateway that does not start again fails the run, though OpenClaw took the order", async () => {
    const env = { FAKE_OPENCLAW_FAIL: process.env.FAKE_OPENCLAW_FAIL, FAKE_OPENCLAW_GATEWAY: process.env.FAKE_OPENCLAW_GATEWAY };
    Object.assign(process.env, { FAKE_OPENCLAW_FAIL: "gateway", FAKE_OPENCLAW_GATEWAY: "down" });
    try {
      const r = await order.run({ provider: "codex", order: "openai:account-3" }, {});
      expect(r.ok).toBe(false);
      expect(r.error).toMatch(/Gateway did not start again/);
    } finally {
      for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  });
  it("a command met by OpenClaw's own maintenance is run again once it ends", async () => {
    const { oc } = await import("../runtimes/openclaw/lib/oc.mjs" as any);
    const busy = join(HOME, ".fake-busy");
    process.env.FAKE_OPENCLAW_BUSY = busy;
    try {
      writeFileSync(busy, "2");
      const r = await oc(["models", "auth", "list", "--agent", "main", "--json"], { wait: 10 });
      expect(r.ok).toBe(true);
      expect(readFileSync(busy, "utf8")).toBe("0");
      writeFileSync(busy, "9");
      const no = await oc(["models", "auth", "list", "--agent", "main", "--json"], { wait: 10 });
      expect(no.ok).toBe(false);
      expect(no.err).toContain("offline maintenance");
    } finally { delete process.env.FAKE_OPENCLAW_BUSY; }
  });
  it("account.add: a plan card that names OpenClaw's own sign-in, in a Terminal window", async () => {
    const plan = SET.accountAdd.plan({ provider: "codex" }, { installed: true });
    expect(plan.command).toContain("models auth login --provider openai --profile-id openai:account-n --agent main");
    expect(SET.accountAdd.plan({ provider: "claude" }, { installed: true }).command).toMatch(/^claude setup-token, then openclaw models auth paste-token/);
    expect(plan.title).toMatchObject({ en: "Add another ChatGPT account", fr: "Ajouter un autre compte ChatGPT" });
  });
});
