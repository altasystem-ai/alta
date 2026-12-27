// A chart of another author, pulled from a repository (docs/standards/alta-chart-extensions-0.2.md §16): once its repository
// withdraws the version it is listed and never installed; one that says it is Alta's is not; a repository added later
// never takes over the updates of an installed one. A temporary home, the fakes, nothing downloaded.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildIndex } from "../tools/cli/src/index-build";
import { type Index } from "../core/charts/index-format";
import { launchServer, ROOT, sandboxEnv, type Running } from "./helpers/server";
import { releaseFile } from "./helpers/releases";

type Json = Record<string, any>;
const ID = "note-keeper", REG = join(ROOT, "registry");
const readJson = (f: string): Json => JSON.parse(readFileSync(f, "utf8"));

describe("a pulled chart of another author", { timeout: 60_000 }, () => {
  const env = sandboxEnv(undefined, {}), home = env.ALTA_USER_HOME;
  let srv: Running, H: Record<string, string>, built: Index;

  const api = async (path: string, body?: unknown) => {
    const r = await fetch(srv.base + path, body === undefined ? { headers: H } : { method: "POST", headers: H, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json() as Json };
  };
  const listed = async () => (await api("/api/charts")).body.charts.find((c: Json) => c.id === ID) as Json;
  /** The copy a pull left, changed. */
  const pulled = (repo: string, f: (c: Json) => void = () => {}) => {
    const dir = join(home, ".local/share/alta/charts", repo, ID);
    cpSync(join(REG, "charts", ID), dir, { recursive: true });
    const c = readJson(join(dir, "chart.json"));
    f(c);
    writeFileSync(join(dir, "chart.json"), JSON.stringify(c));
  };
  /** The cached index of a repository, its versions changed. */
  const index = (repo: string, f: (versions: Json[]) => void = () => {}) => {
    const x = structuredClone(built);
    f(x.charts[ID].versions as Json[]);
    const dir = join(home, ".cache/alta/repos", repo);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.json"), JSON.stringify(x));
  };
  const withdrawn = { at: "2026-12-10T00:00:00Z", reason: { en: "It is harmful.", fr: "Il est nuisible." } };

  beforeAll(async () => {
    writeFileSync(join(home, ".fake-claude-login"), "");
    const os = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(os, { recursive: true });
    writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.1.0", revision: 1, installedAt: new Date().toISOString(), conditions: {}, folder: join(ROOT, "engine") }));
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/repos.json"), JSON.stringify({ schema: "alta.repos/0.1", repos: ["aaa", "demo"].map(name => ({ name, url: `https://${name}.example.org/index.json`, added: "2026-12-05T00:00:00Z", unsigned: true })) }));
    const b = await buildIndex(REG, { out: join(home, "built/index.json"), commit: "5".repeat(40), now: "2026-12-06T00:00:00Z" }, ROOT);
    expect(b.problems).toEqual([]);
    built = b.index!;
    built.charts[ID].versions[0].audit = { status: "pass" };
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    H = { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" };
  }, 40_000);
  afterAll(async () => { await srv?.stop(); });

  it("withdrawn after the pull: listed with the reason, refused at the plan and at the install", async () => {
    pulled("demo");
    index("demo", v => { v[0].withdrawn = withdrawn; v[0].audit = { status: "malicious" }; });
    expect((await listed()).installable).toEqual({ ok: false, reason: "NotOffered", detail: "withdrawn by the repository on 2026-12-10: It is harmful." });
    for (const path of ["template", "install"]) {
      const r = await api(`/api/charts/${path}`, { id: ID, values: {} });
      expect(r, path).toMatchObject({ status: 409, body: { reason: "NotOffered", error: expect.stringMatching(/withdrawn by the repository/) } });
    }
  });

  it("one that says it is Alta's own is shown as a community chart, and refused", async () => {
    index("demo");
    pulled("demo", c => { ((c.extensions ??= {})["ai.altasystem.engine"] ??= {}).origin = "alta"; });
    expect(await listed()).toMatchObject({ origin: "community", installable: { ok: false, reason: "NotOffered" } });
    expect(await api("/api/charts/install", { id: ID, values: {} })).toMatchObject({ status: 409, body: { reason: "NotOffered" } });
  });

  it("installed from a repository: another one that lists the id later never updates it, its own does", async () => {
    pulled("demo");
    const a = await api("/api/charts/install", { id: ID, values: {} });
    expect(a.status, JSON.stringify(a.body)).toBe(200);
    expect(readJson(releaseFile(home, ID))).toMatchObject({ version: "1.0.0", repo: "demo" });
    pulled("aaa", c => { c.version = "9.0.0"; c.author = "Someone else"; delete c.publisher; ((c.extensions ??= {})["ai.altasystem.store"] ??= {}).changes = { en: "n", fr: "n" }; });
    expect(await listed()).toMatchObject({ version: "1.0.0", installed: "1.0.0" });
    expect((await listed()).update).toBeUndefined();
    expect((await api("/api/charts/template", { id: ID, values: {} })).body).toMatchObject({ from: "demo", chart: { version: "1.0.0" } });
    pulled("demo", c => { c.version = "1.1.0"; ((c.extensions ??= {})["ai.altasystem.store"] ??= {}).changes = { en: "n", fr: "n" }; });
    expect(await listed()).toMatchObject({ version: "1.1.0", installed: "1.0.0", update: "due" });
    // A version this machine cannot take is not announced: no automatic update would ever bring it.
    pulled("demo", c => { c.version = "1.1.0"; ((c.extensions ??= {})["ai.altasystem.store"] ??= {}).changes = { en: "n", fr: "n" }; c.platforms = ["linux"]; });
    const other = await listed();
    expect([other.version, other.installable.ok, other.update]).toEqual(["1.1.0", false, undefined]);
    pulled("demo", c => { c.version = "1.1.0"; ((c.extensions ??= {})["ai.altasystem.store"] ??= {}).changes = { en: "n", fr: "n" }; });
  });

  it("a newer version withdrawn is no update, and a rollback never brings a withdrawn one back", async () => {
    const both = (which: string) => index("demo", v => { v.unshift({ ...v[0], version: "1.1.0" }); v[1].changes = { en: "n", fr: "n" }; v[0].changes = v[1].changes; v.find(x => x.version === which)!.withdrawn = withdrawn; });
    both("1.1.0");
    expect((await listed()).update).toBeUndefined();
    both("1.0.0");
    const up = await api("/api/charts/install", { id: ID, values: {} });
    expect(up.status, JSON.stringify(up.body)).toBe(200);
    expect(readJson(releaseFile(home, ID))).toMatchObject({ version: "1.1.0", repo: "demo" });
    expect(await api("/api/charts/rollback", { id: ID })).toMatchObject({ status: 409, body: { reason: "NotOffered" } });
  });
});
