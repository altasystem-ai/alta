// The need kind `database` (RFC 0015, docs/standards/alta-chart-extensions-0.2.md §4a): its two providers, the machine fact
// `postgres` that makes the existing one a candidate, the binding with and without a Postgres on the machine, the
// sign-in that asks for a password, and the check `database` on the fake `alta-database` (tests/fakes/bin; never a
// real Postgres).
import { writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { chartProblems, CHEAP_CHECKS } from "../core/charts/chart";
import { bind, bindingLines, ownerAnswer, ownerFromAnswers, resolveCheckNeeds, NEED_FEATURES, NEED_KINDS, NEED_WHY, needService, provider, providersOf } from "../core/charts/needs";
import { expandChart } from "../core/charts/bindings";
import { answeredBinding, needStep } from "../core/charts/plan";
import { signinTool } from "../core/runs/signin";
import { DATABASE_PROVIDERS, checkFix, checkProblems } from "../core/steps/checks";
import { FOUND, REF_HOSTS, type Host } from "../core/platform/platform";

const FAKES = join(import.meta.dirname, "..", "tests/fakes");
const env = sandboxEnv(undefined, { ALTA_BIN_PATH: join(FAKES, "bin") });
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const chart = (need: object = {}) => ({ needs: { database: need } });
const bare: Host = { ...REF_HOSTS.local, machine: { memory: 16 * 2 ** 30, disk: 200 * 2 ** 30 } } as Host;
const withPg: Host = { ...bare, found: ["postgres"] };

describe("the kind database", () => {
  it("is a kind with the feature vector and two local providers, tested equal to the check's list", () => {
    expect(NEED_KINDS).toContain("database");
    expect(NEED_FEATURES.database).toEqual(["vector"]);
    expect(NEED_WHY.database).toEqual({ en: "It needs a database to keep its data.", fr: "Il a besoin d'une base de données pour garder ses données." });
    expect(providersOf("database").map(p => p.id)).toEqual([...DATABASE_PROVIDERS]);
    expect(FOUND).toEqual(["postgres"]);
    for (const p of providersOf("database")) {
      expect(p.local).toBe(true);
      expect(p.service).toBeUndefined();
      expect(needService("database", p)).toBeUndefined();
      expect(p.features).toEqual(["vector"]);
    }
    expect(provider("postgres-own")).toMatchObject({ word: "own", signins: [], proof: { type: "database", provider: "postgres-own" } });
    // Its one repair restarts its service, which the chart that installs it declares (alta-os: `postgres`).
    expect(provider("postgres-own")!.repairs).toEqual([{ id: "need-postgres-own-restart", kind: "service.restart", args: { id: "postgres" } }]);
    expect(provider("postgres-own")!.resources).toBeUndefined();
    expect(provider("postgres-existing")).toMatchObject({ word: "existing", found: ["postgres"], proof: { type: "database", provider: "postgres-existing" } });
    expect(chartProblems({ ...chart({ features: ["vector"] }) } as never).filter(p => /need/.test(p.rule ?? "") && p.level !== "warning")).toEqual([]);
  });

  it("no Postgres on the machine: Alta's own, with no question", () => {
    const b = bind(chart({ features: ["vector"] }), {}, bare).database;
    expect(b).toMatchObject({ status: "bound", provider: "postgres-own", rule: 3, candidates: ["postgres-own"] });
    expect(answeredBinding(b)).toBe(true);
    expect(bindingLines({ database: b })).toEqual({
      en: ["- Data kept in a dedicated Postgres"], fr: ["- Données gardées dans un Postgres dédié"],
    });
  });

  it("a Postgres answers on the machine: the owner is asked, Alta's own first", () => {
    const b = bind(chart(), {}, withPg).database;
    expect(b).toMatchObject({ status: "choose", provider: "postgres-own", rule: 6, candidates: ["postgres-own", "postgres-existing"] });
    expect(answeredBinding(b)).toBe(false);
    expect(bind(chart({ prefer: ["postgres-existing"] }), {}, withPg).database).toMatchObject({ status: "choose", provider: "postgres-existing" });
    // The owner's answer is their default of the kind: the next chart reuses it, with no question.
    expect(bind(chart(), { owner: ownerFromAnswers({ database: "existing" }) }, withPg).database).toMatchObject({ status: "bound", provider: "postgres-existing", rule: 4 });
    expect(bind(chart(), { picked: { database: "postgres-existing" } }, withPg).database).toMatchObject({ provider: "postgres-existing", rule: 0 });
    // That default on a machine with no such Postgres any more: not a candidate, Alta's own.
    expect(bind(chart(), { owner: { database: "postgres-existing" } }, bare).database).toMatchObject({ provider: "postgres-own" });
  });

  it("its choice says which Postgres it is, with what is known of it", () => {
    const hint = (facts?: Host["facts"]) => (needStep("x", bind(chart(), {}, { ...withPg, ...(facts ? { facts } : {}) }).database)!.choices as { id: string; hint: { en: string; fr: string } }[]).find(c => c.id === "postgres-existing")!.hint;
    expect(hint({ postgres: { port: 5432, version: "18", by: "Homebrew" } })).toEqual({
      en: "PostgreSQL 18, installed with Homebrew, on port 5432. A database is added to that Postgres; nothing else of it is changed.",
      fr: "PostgreSQL 18, installé avec Homebrew, sur le port 5432. Une base est ajoutée à ce Postgres ; rien d'autre n'y est modifié.",
    });
    expect(hint({ postgres: { port: 5433 } }).en).toMatch(/^PostgreSQL, on port 5433\. /);
    expect(hint().en).toMatch(/^Keeps its data in the Postgres already on this machine\. /);
  });

  it("the owner's default is kept in the engine's words", () => {
    expect(ownerAnswer("database", "postgres-own")).toEqual({ database: "own" });
    expect(ownerAnswer("database", "postgres-existing")).toEqual({ database: "existing" });
    expect(ownerFromAnswers({ database: "own" })).toEqual({ database: "postgres-own" });
    expect(ownerFromAnswers({ database: "sqlite" })).toEqual({});
    expect(ownerAnswer("database", "ollama")).toBeUndefined();
  });

  it("the existing one brings its sign-in: a password, typed as a secret, to the program alta-database", () => {
    const c = { ...chart(), id: "x" };
    const out = expandChart(c as never, bind(c, { picked: { database: "postgres-existing" } }, withPg)) as any;
    expect(out.signins["need-postgres"]).toMatchObject({ use: "signin.cli", args: { tool: "postgres", flow: "secret" }, proof: { type: "signin", tool: "postgres" } });
    expect(signinTool("postgres")).toMatchObject({ program: "alta-database", ways: { secret: { argv: ["set"] } }, status: { argv: ["status"], read: "exit-0" } });
    // A proof names the need: the provider it is bound to is read.
    expect(resolveCheckNeeds({ type: "database", provider: "need:database", name: "notes" } as never, () => "postgres-existing")).toEqual({ type: "database", provider: "postgres-existing", name: "notes" });
    const own = expandChart(c as never, bind(c, {}, bare)) as any;
    expect(Object.keys(own.signins ?? {})).toEqual([]);
  });
});

describe("the check database { provider, feature?, name? }", () => {
  let check: any;
  const state = (s: object) => writeFileSync(join(HOME, ".fake-database.json"), JSON.stringify(s));
  beforeAll(async () => { check = (await import("../server/checks/index.mjs" as any)).runCheck; });
  afterEach(() => { for (const f of [".fake-database.json", "calls.jsonl"]) rmSync(join(HOME, f), { force: true }); });

  it("is in the standard, cheap, and refuses what is not a provider, a feature or a name", () => {
    expect(CHEAP_CHECKS).toContain("database");
    expect(checkProblems("x", { type: "database", provider: "postgres-own" })).toEqual([]);
    expect(checkProblems("x", { type: "database", provider: "postgres-existing", feature: "vector", name: "gbrain" })).toEqual([]);
    for (const bad of [{}, { provider: "mysql" }, { provider: "postgres-own", feature: "gis" }, { provider: "postgres-own", name: "Robert'); DROP" }, { provider: "postgres-own", answers: false }, { provider: "postgres-own", answers: true, name: "gbrain" }])
      expect(checkProblems("x", { type: "database", ...bad } as never)).toEqual(["x: database check needs provider postgres-own, postgres-existing, and when given a feature (vector) and a database name, or answers: true alone"]);
  });

  it("passes when it answers and holds what is asked; one read-only command, constant arguments", async () => {
    expect(await check({ type: "database", provider: "postgres-own" })).toMatchObject({ status: "pass" });
    expect(await check({ type: "database", provider: "postgres-own", feature: "vector", name: "gbrain" })).toMatchObject({ status: "pass" });
    expect(calls(HOME).filter(c => c.bin === "alta-database").map(c => c.argv)).toEqual([["check", "own"], ["check", "own", "--feature", "vector", "--name", "gbrain"]]);
  });

  it("answers: only whether it answers, told for the owner's Postgres too", async () => {
    const read = async (provider: string) => (await check({ type: "database", provider, answers: true })).status;
    expect(checkProblems("x", { type: "database", provider: "postgres-existing", answers: true })).toEqual([]);
    state({ provider: "existing", access: false });
    expect(await read("postgres-existing")).toBe("pass");
    state({ provider: "existing", answers: false });
    expect(await read("postgres-existing")).toBe("fail");
    expect((await check({ type: "database", provider: "postgres-existing" })).status).toBe("unverifiable");
    state({ provider: "own" });
    expect(await read("postgres-existing")).toBe("fail");
  });

  it("fails with the part that does not hold, and never says a password", async () => {
    expect(await check({ type: "database", provider: "postgres-existing" })).toMatchObject({ status: "fail", detail: expect.stringContaining("another one") });
    state({ provider: "existing", access: false, password: "s3cret-of-the-owner" });
    const r = await check({ type: "database", provider: "postgres-existing" });
    expect(r).toMatchObject({ status: "fail", detail: expect.stringContaining("does not let Alta in") });
    expect(JSON.stringify(r)).not.toContain("s3cret");
    expect(checkFix({ type: "database", provider: "postgres-existing" }, r)?.fr).toMatch(/base de données/);
    state({ loopback: false });
    expect(await check({ type: "database", provider: "postgres-own" })).toMatchObject({ status: "fail", detail: expect.stringContaining("beyond this machine") });
    state({ databases: [], features: [] });
    expect(await check({ type: "database", provider: "postgres-own", name: "gbrain" })).toMatchObject({ status: "fail", detail: expect.stringContaining("not there") });
    expect(await check({ type: "database", provider: "postgres-own", feature: "vector" })).toMatchObject({ status: "fail", detail: expect.stringContaining("not available") });
  });

  it("a Postgres that does not answer: the one Alta runs has failed, and the guard starts it again; the owner's own is unverifiable", async () => {
    state({ answers: false });
    expect(await check({ type: "database", provider: "postgres-own" })).toMatchObject({ status: "fail" });
    state({ provider: "existing", answers: false });
    expect(await check({ type: "database", provider: "postgres-existing" })).toMatchObject({ status: "unverifiable" });
  });
});
