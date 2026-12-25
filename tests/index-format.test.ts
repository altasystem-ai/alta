// The index of a chart repository (alta.index/0.1) and the machine's list of repositories (alta.repos/0.1): rules,
// what is installable and why not, search by locality, the catalog derived from an index. Pure: no disk, no network.
import { describe, expect, it } from "vitest";
import { checkIndex, installable, searchIndex, catalogOf, urlProblem, versionOf, servicesOf, type Index, type IndexVersion } from "../core/charts/index-format";
import { checkRepos, checkRepoUrl, repoNameProblem, withRepo, withoutRepo, emptyRepos } from "../core/charts/repos";
import { checkCatalog } from "../core/charts/catalog";
import { REF_HOSTS } from "../core/platform/platform";
import { chartAt } from "./helpers/charts";

const T = (en: string) => ({ en, fr: en });
const D = (c: string) => c.repeat(64);
const ver = (version: string, extra: Partial<IndexVersion> = {}): IndexVersion => ({
  version, created: "2026-12-01T00:00:00Z", digest: D("a"), source: { git: "https://git.example.org/a/b", commit: "c".repeat(40) },
  license: "MIT", price: "free", localityCheck: "declared", services: [], capabilities: [], support: { platforms: [{ os: "macos" }, { os: "linux" }] },
  audit: { status: "pass", at: "2026-12-01T00:00:00Z", by: "ci" }, ...extra,
});
const index = (): Index => ({
  schema: "alta.index/0.1", generatedAt: "2026-12-05T00:00:00Z",
  repo: { id: "demo", title: T("Demo"), url: "https://charts.example.org/index.json", tier: "community", report: "https://charts.example.org/report" },
  publishers: { someone: { name: "Someone", tier: "community" }, checked: { name: "Checked", tier: "verified" } },
  charts: {
    "quiet-notes": { publisher: "someone", kind: "agent", title: T("Quiet notes"), summary: T("Notes that stay on your machine"), keywords: ["notes"],
      versions: [ver("1.1.0", { locality: "local", changes: T("Faster") }), ver("1.0.0", { locality: "local" })] },
    "mail-helper": { publisher: "checked", kind: "agent", title: T("Mail helper"), summary: T("Sorts your mail"),
      versions: [ver("0.2.0", { locality: "cloud", localityRange: { best: "local", worst: "cloud" }, services: [{ id: "mail", name: "Mail", hosts: ["mail.example.org"], phase: ["run"], required: true, account: "free" }] })] },
    "web-reader": { publisher: "someone", kind: "skill", title: T("Web reader"), summary: T("Reads pages"),
      versions: [ver("0.1.0", { locality: "cloud", audit: { status: "pending" } })] },
    "old-tool": { publisher: "someone", kind: "package", title: T("Old tool"), summary: T("An old tool"),
      versions: [ver("2.0.0", { withdrawn: { at: "2026-12-02T00:00:00Z", reason: T("It sent files away") }, changes: T("New") }), ver("1.0.0", { audit: { status: "malicious" } })] },
    "no-say": { publisher: "someone", kind: "agent", title: T("No say"), summary: T("Says nothing about the network"), versions: [ver("0.1.0")] },
  },
});

describe("checkIndex", () => {
  it("accepts a well-formed index", () => expect(checkIndex(index())).toEqual([]));
  it("refuses another schema, versions out of order, a missing changes, bad digests and http addresses", () => {
    expect(checkIndex({ schema: "alta.index/0.2" })).toEqual(["schema must be alta.index/0.1"]);
    const i = index();
    i.charts["quiet-notes"].versions.reverse();
    i.charts["mail-helper"].versions[0].digest = "abc";
    i.charts["mail-helper"].versions[0].archive = { url: "http://cdn.example.org/x.tar", sha256: D("b"), size: 10 };
    i.repo.report = "https://me:pw@example.org/";
    const p = checkIndex(i).join("\n");
    expect(p).toMatch(/quiet-notes@1\.1\.0: versions must be newest first/);
    expect(p).toMatch(/quiet-notes@1\.0\.0: a version after the first needs changes/);
    expect(p).toMatch(/mail-helper@0\.2\.0: digest must be a sha256/);
    expect(p).toMatch(/archive\.url must be an https address/);
    expect(p).toMatch(/repo\.report must not carry a user name or a password/);
  });
  it("refuses paid charts in a community repository, and an official publisher outside an official one", () => {
    const i = index();
    i.charts["no-say"].versions[0].price = "paid";
    i.publishers.someone.tier = "official";
    const p = checkIndex(i).join("\n");
    expect(p).toMatch(/paid charts are not open yet/);
    expect(p).toMatch(/an official publisher only in an official repository/);
    const o = index();
    o.repo.tier = "official";
    o.charts["no-say"].versions[0].price = "paid";
    expect(checkIndex(o).join("\n")).toMatch(/a paid version has its pricing/);
    o.charts["no-say"].versions[0].pricing = { model: "one-time", amount: 5, currency: "EUR" };
    expect(checkIndex(o)).toEqual([]);
  });
  it("names an unknown publisher, kind, audit status and a duplicate version", () => {
    const i = index() as any;
    i.charts["no-say"].publisher = "nobody";
    i.charts["no-say"].kind = "robot";
    i.charts["no-say"].versions[0].audit.status = "fine";
    i.charts["quiet-notes"].versions[1].version = "1.1.0";
    const p = checkIndex(i).join("\n");
    for (const re of [/no-say: publisher must be one of/, /no-say: unknown kind/, /audit\.status must be one of/, /quiet-notes@1\.1\.0: listed twice/]) expect(p).toMatch(re);
  });
  it("accepts http://127.0.0.1 only when asked (tests)", () => {
    expect(urlProblem("http://127.0.0.1:9/x")).toMatch(/https/);
    expect(urlProblem("http://127.0.0.1:9/x", { allowLoopbackHttp: true })).toBeUndefined();
    expect(urlProblem("http://localhost:9/x", { allowLoopbackHttp: true })).toMatch(/https/);
  });
});

describe("installable", () => {
  it("withdrawn, pending, error, malicious and deprecated block install with their sentence", () => {
    const i = index();
    expect(installable(i.charts["web-reader"], i.charts["web-reader"].versions[0])).toMatchObject({ ok: false, reason: "pending", why: expect.stringMatching(/review is pending/) });
    expect(installable(i.charts["old-tool"], i.charts["old-tool"].versions[0])).toMatchObject({ ok: false, reason: "withdrawn", why: "withdrawn by the repository on 2026-12-02: It sent files away" });
    expect(installable(i.charts["old-tool"], i.charts["old-tool"].versions[1])).toMatchObject({ ok: false, reason: "malicious" });
    expect(installable({}, ver("1.0.0", { audit: { status: "error" } }))).toMatchObject({ ok: false, reason: "error" });
    expect(installable({ deprecated: true }, ver("1.0.0"))).toMatchObject({ ok: false, reason: "deprecated" });
    expect(installable({ deprecated: true, replacedBy: "x-y" }, ver("1.0.0")).ok).toBe(true);
    expect(installable({}, ver("1.0.0", { audit: { status: "warn" } }))).toEqual({ ok: true, note: "the review left a warning" });
  });
});

describe("searchIndex", () => {
  it("locality local: what says local, and what may be local (shown as possible); never what says nothing", () => {
    const hits = searchIndex(index(), { locality: "local" });
    expect(hits.map(h => [h.id, h.localityNote ?? null])).toEqual([["mail-helper", "local possible"], ["quiet-notes", null]]);
    expect(searchIndex(index(), { locality: "cloud" }).map(h => h.id)).toEqual(["mail-helper", "web-reader"]);
  });
  it("words, kind, tier, free and the machine", () => {
    expect(searchIndex(index(), { words: ["NOTES"] }).map(h => h.id)).toEqual(["quiet-notes"]);
    expect(searchIndex(index(), { kind: "skill" }).map(h => h.id)).toEqual(["web-reader"]);
    expect(searchIndex(index(), { tier: "verified" }).map(h => h.id)).toEqual(["mail-helper"]);
    expect(searchIndex(index(), { free: true })).toHaveLength(5);
    const i = index();
    i.charts["no-say"].versions[0].support = { platforms: [{ os: "windows" }] };
    expect(searchIndex(i, { fits: REF_HOSTS.local }).map(h => h.id)).not.toContain("no-say");
  });
  it("says which version is installable, or why none is", () => {
    const hits = Object.fromEntries(searchIndex(index()).map(h => [h.id, h]));
    expect(hits["quiet-notes"]).toMatchObject({ version: "1.1.0", installableVersion: "1.1.0", installable: { ok: true } });
    expect(hits["old-tool"].installableVersion).toBeUndefined();
    expect(hits["old-tool"].installable).toMatchObject({ ok: false, reason: "withdrawn" });
  });
});

describe("catalogOf", () => {
  it("one installable version per chart, a valid alta.catalog/0.2, pins honoured", () => {
    const c = catalogOf(index());
    expect(c.charts.map(e => `${e.id}@${e.version}`)).toEqual(["mail-helper@0.2.0", "no-say@0.1.0", "quiet-notes@1.1.0"]);
    expect(checkCatalog(c)).toEqual([]);
    expect(c.charts[0]).toMatchObject({ origin: "community", source: { git: "https://git.example.org/a/b", commit: "c".repeat(40), sha256: D("a") } });
    expect(catalogOf(index(), { "quiet-notes": "1.0.0" }).charts.find(e => e.id === "quiet-notes")?.version).toBe("1.0.0");
  });
});

describe("from a chart", () => {
  it("copies locality and the services of external, read defensively", () => {
    expect(servicesOf({})).toEqual([]);
    expect(servicesOf({ external: { services: [{ id: "g", name: "Google", hosts: ["*.googleapis.com"], phase: ["run"], account: "free", purpose: T("x") }, "bad"] } }))
      .toEqual([{ id: "g", name: "Google", hosts: ["*.googleapis.com"], phase: ["run"], required: true, account: "free" }]);
    const v = versionOf({ version: "1.0.0", license: "MIT", price: "free", locality: "local-first", capabilities: ["agent"], support: { platforms: [{ os: "macos" }] } },
      { digest: D("a"), created: "2026-12-01T00:00:00Z", source: { git: "https://x.example.org/y", commit: "c".repeat(40) } });
    expect(v).toMatchObject({ locality: "local-first", localityCheck: "declared", audit: { status: "pending" }, services: [] });
    expect(versionOf({ locality: "everywhere" }, { digest: D("a"), created: "x", source: { git: "", commit: "" } }).locality).toBeUndefined();
  });
});

describe("alta.repos/0.1", () => {
  it("names, addresses, keys", () => {
    expect(repoNameProblem("demo")).toBeUndefined();
    expect(repoNameProblem("modules")).toMatch(/local folder/);
    expect(repoNameProblem("Demo")).toMatch(/lower-case/);
    expect(checkRepoUrl("http://charts.example.org/index.json")).toMatch(/https/);
    expect(checkRepoUrl("https://u:p@charts.example.org/index.json")).toMatch(/user name/);
    const r = withRepo(emptyRepos(), { name: "demo", url: "https://charts.example.org/index.json", added: "2026-12-05T00:00:00Z", unsigned: true });
    expect(typeof r).toBe("object");
    expect(checkRepos(r)).toEqual([]);
    expect(withRepo(r as any, { name: "demo", url: "https://x.example.org/i.json", added: "2026-12-05T00:00:00Z" })).toMatch(/already there/);
    expect(withoutRepo(r as any, "other")).toMatch(/no repository named other/);
    expect(checkRepos({ schema: "alta.repos/0.1", repos: [{ name: "x1", url: "https://a.example.org/i", added: "2026-12-05T00:00:00Z", key: { alg: "rsa", public: "x" }, token: "y" }] }).join("\n")).toMatch(/key must be[\s\S]*token: unknown key/);
  });
});

describe("the index builder's locality (recomputed, never copied)", () => {
  it("a declared chart is linted, with its range; a content chart is local; an undeclared one stays declared", async () => {
    const { localityFields } = await import("../tools/cli/src/index-build");
    const { readFileSync } = await import("node:fs");
    const chart = (p: string) => chartAt(new URL(`../${p}/chart.json`, import.meta.url));
    expect(localityFields(chart("examples/charts-repo/checkouts/sky-notes"))).toEqual({ locality: "cloud", localityRange: { best: "local-first", worst: "cloud" }, localityCheck: "linted" });
    expect(localityFields({ kind: "content" })).toEqual({ locality: "local", localityCheck: "linted" });
    expect(localityFields({ kind: "agent" })).toEqual({ localityCheck: "declared" });
    // An author who says "local" while the chart names an online model is listed as what the chart names.
    const lying = { ...chart("examples/charts-repo/checkouts/sky-notes"), locality: "local" };
    expect(localityFields(lying).locality).toBe("cloud");
    const fixture = JSON.parse(readFileSync(new URL("../examples/charts-repo/index.json", import.meta.url), "utf8"));
    for (const c of Object.values(fixture.charts) as any[]) for (const v of c.versions) expect(v.localityCheck, c.title.en).toBe("linted");
  });
});
