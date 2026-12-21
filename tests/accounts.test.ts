// Several accounts of one AI (RFC 0039 §1, §4): the accounts of a provider from the runtime's logins and the owner's
// order (core/system/accounts.ts), their place in the document's connections, the adapter's reading of OpenClaw's two
// documents, and the three executors played on the fake openclaw (the argv it got, the order it keeps, the accounts
// file Alta writes). Everything in a temporary home.
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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
    { id: "anthropic:claude-code", who: "Claude Code" },
    { id: "anthropic:account-3", who: "sk-ant-api03-abcdefghijklmnop1234567890" },
  ];
  it("in the runtime's order; the first usable one in use, the others next", () => {
    expect(A.accountsOf(logins, undefined, "claude", NOW).map(a => [a.id, a.state])).toEqual([
      ["anthropic:account-2", "in-use"], ["anthropic:claude-code", "ready"], ["anthropic:account-3", "ready"]]);
  });
  it("the owner's order first, the logins it does not name after; an id the runtime no longer has is dropped", () => {
    const file = { schema: A.ACCOUNTS_SCHEMA, providers: { claude: { order: ["anthropic:claude-code", "anthropic:gone"] } } } as const;
    expect(A.accountsOf(logins, file as any, "claude", NOW).map(a => a.id)).toEqual(["anthropic:claude-code", "anthropic:account-2", "anthropic:account-3"]);
  });
  it("limited until a date that has not passed; signed out; a later one takes over", () => {
    const l = [{ id: "anthropic:a", limitedUntil: "2026-12-21T14:00:00Z" }, { id: "anthropic:b", signedOut: true }, { id: "anthropic:c" }, { id: "anthropic:d", limitedUntil: "2026-12-21T09:00:00Z" }];
    expect(A.accountsOf(l, undefined, "claude", NOW).map(a => [a.state, a.until])).toEqual([
      ["limited", "2026-12-21T14:00:00Z"], ["signed-out", undefined], ["in-use", undefined], ["ready", undefined]]);
  });
  it("never shows what looks like a secret: the login's name instead", () => {
    expect(A.accountsOf(logins, undefined, "claude", NOW)[2].who).toBe("account-3");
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
    accounts: (id: string) => (id === "claude" ? A.accountsOf([{ id: "anthropic:claude-code", who: "Claude Code" }, { id: "anthropic:account-2", who: "b@example.test" }], undefined, id, NOW) : undefined),
  });
  it("on a connected account, in their order; none on the others", () => {
    expect(rows.find((r: any) => r.id === "provider/claude").accounts.map((a: any) => a.state)).toEqual(["in-use", "ready"]);
    expect(rows.find((r: any) => r.id === "provider/codex").accounts).toBeUndefined();
    expect(rows.find((r: any) => r.id === "provider/claude").detail).toBeUndefined();
  });
});

describe("OpenClaw's logins as accounts (runtimes/openclaw/lib/accounts.mjs)", () => {
  it("in OpenClaw's order of each provider, the profiles it does not name after", () => {
    const list = { profiles: [{ id: "google:a", provider: "google", type: "api_key" }, { id: "google:b", provider: "google", type: "api_key" }, { id: "google:c", provider: "google", type: "api_key" }] };
    expect(OCA.accountsFrom(list, {}, NOW, { google: ["google:c", "google:a"] }).gemini.map((a: any) => a.id)).toEqual(["google:c", "google:a", "google:b"]);
  });
  it("keyed by Alta's providers; a ChatGPT key is no ChatGPT account; the Claude Code route is one account", () => {
    const list = { profiles: [
      { id: "anthropic:account-2", provider: "anthropic", type: "token", email: "b@example.test", cooldownUntil: "2026-12-21T12:00:00Z" },
      { id: "openai:account-2", provider: "openai", type: "oauth", email: "c@example.test" },
      { id: "openai:key", provider: "openai", type: "api_key" },
      { id: "google:account-2", provider: "google", type: "api_key" },
      { id: "anthropic:old", provider: "anthropic", type: "token", expiresAt: "2026-12-01T00:00:00Z" },
    ] };
    const status = { auth: { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli" }] } };
    expect(OCA.accountsFrom(list, status, NOW)).toEqual({
      claude: [{ id: OCA.CLAUDE_CLI, who: "Claude Code" }, { id: "anthropic:account-2", who: "b@example.test", plan: "Token", limitedUntil: "2026-12-21T12:00:00Z" }, { id: "anthropic:old", plan: "Token", signedOut: true }],
      codex: [{ id: "openai:account-2", who: "c@example.test" }],
      gemini: [{ id: "google:account-2", who: "API key", plan: "API key" }],
    });
  });
  it("the next name of a new login, and OpenClaw's own command for each provider", () => {
    expect(SET.nextName(["anthropic:account-2"], "anthropic")).toBe("account-3");
    expect(SET.addArgs("claude", "anthropic:account-3")).toEqual(["models", "auth", "setup-token", "--provider", "anthropic", "--profile-id", "anthropic:account-3"]);
    expect(SET.addArgs("codex", "openai:account-2")).toEqual(["models", "auth", "login", "--provider", "openai", "--profile-id", "openai:account-2"]);
    expect(SET.addArgs("gemini", "google:account-2")).toEqual(["models", "auth", "paste-api-key", "--provider", "google", "--profile-id", "google:account-2"]);
    expect(SET.orderArgs("claude", [OCA.CLAUDE_CLI, "anthropic:a", "anthropic:b"])).toEqual(["models", "auth", "order", "set", "--provider", "anthropic", "anthropic:a", "anthropic:b"]);
  });
  it("refuses what is not an account and the Claude Code sign-in", () => {
    expect(SET.accountRemove.validate({ provider: "claude", account: OCA.CLAUDE_CLI })).not.toEqual([]);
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
    expect(argv.indexOf("gateway stop")).toBeLessThan(argv.indexOf("models auth order set --provider openai openai:account-3 openai:account-2"));
    expect(argv.indexOf("models auth order set --provider openai openai:account-3 openai:account-2")).toBeLessThan(argv.indexOf("gateway start"));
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
    expect(argv.indexOf("gateway stop")).toBeLessThan(argv.indexOf("models auth logout openai:account-2 --yes"));
    expect(argv.indexOf("models auth logout openai:account-2 --yes")).toBeLessThan(argv.indexOf("gateway start"));
    expect(JSON.parse(readFileSync(fakeModels, "utf8")).profiles.map((p: any) => p.id)).toEqual(["openai:account-3"]);
  });
  it("account.add: a plan card that names OpenClaw's own sign-in, in a Terminal window", async () => {
    const plan = SET.accountAdd.plan({ provider: "codex" }, { installed: true });
    expect(plan.command).toContain("models auth login --provider openai --profile-id openai:account-n");
    expect(plan.title).toMatchObject({ en: "Add another ChatGPT account", fr: "Ajouter un autre compte ChatGPT" });
  });
});
