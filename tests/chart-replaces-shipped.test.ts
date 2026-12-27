// A chart Alta OS carries, changed without a new version of the app (docs/standards/alta-chart-extensions-0.2.md §16): from a
// folder (`alta install|upgrade <folder>`), and from the registry (an index signed with Alta's key). The server runs as
// in the Mac app (--packaged): the engine runs a module from its copy in ~/alta_system/alta-os, whose files must be the
// ones of the version installed. Another author's repository never takes an id of Alta's. Temporary home, the fakes.
import { execFileSync } from "node:child_process";
import { generateKeyPairSync, sign } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { envelopeOf, indexStatement } from "../core/charts/attest";
import { pickPlace, type ChartPlace } from "../core/charts/catalog";
import { sha256 } from "../packages/sdk/src/index";
import { packDir } from "../packages/sdk/src/node";
import { engineCommands, ensureAltaOs, MARKER } from "../server/lib/alta-os.mjs";
import { digest } from "../server/lib/chart-tree.mjs";
import { inspect } from "../tools/cli/src/inspect";
import { main } from "../tools/cli/src/main";
import { calls, launchServer, sandboxEnv, type Running } from "./helpers/server";
import { chartAt, writtenAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
type Json = Record<string, any>;
const readJson = (f: string): Json => JSON.parse(readFileSync(f, "utf8"));
const ID = "rhythms";
const SHIPPED = readJson(join(ROOT, "modules", ID, "chart.json")).version as string;

describe("pickPlace", () => {
  const at = (by: ChartPlace["by"], version: string, extra: Partial<ChartPlace> = {}): ChartPlace => ({ by, version, folder: `/${by}`, from: by, ...extra });
  const by = (...a: Parameters<typeof pickPlace>) => pickPlace(...a)?.by;
  it("the developer's folder first, whatever its version", () => {
    expect(by([at("shipped", "2.0.0"), at("developer", "0.1.0"), at("alta", "3.0.0")], { altaId: true })).toBe("developer");
  });
  it("Alta's chart: the higher version, the carried one when equal; an announced one gives way", () => {
    expect(by([at("shipped", "1.0.0"), at("alta", "1.0.1")], { altaId: true })).toBe("alta");
    expect(by([at("shipped", "1.0.1"), at("alta", "1.0.0")], { altaId: true })).toBe("shipped");
    expect(by([at("shipped", "1.0.0"), at("alta", "1.0.0")], { altaId: true })).toBe("shipped");
    expect(by([at("shipped", "1.0.0", { soon: true }), at("alta", "0.1.0")], { altaId: true })).toBe("alta");
  });
  it("another author never has an id of Alta's; what comes with Alta OS only is never replaced", () => {
    expect(by([at("shipped", "1.0.0"), at("other", "9.0.0")], { altaId: true })).toBe("shipped");
    expect(by([at("other", "9.0.0")], { altaId: true })).toBeUndefined();
    expect(by([at("other", "9.0.0")])).toBe("other");
    expect(by([at("shipped", "1.0.0"), at("developer", "9.0.0"), at("alta", "9.0.0")], { altaId: true, fixed: true })).toBe("shipped");
  });
  it("another author's chart: from the repository it is installed from only; else one that may be installed", () => {
    const from = (...a: Parameters<typeof pickPlace>) => pickPlace(...a)?.from;
    const two = [at("other", "9.0.0", { from: "aaa" }), at("other", "1.0.0", { from: "demo" })];
    expect(from(two, { repos: ["demo"] })).toBe("demo");
    expect(from(two, { repos: ["gone"] })).toBeUndefined();
    expect(from([{ ...two[0], off: "withdrawn" }, two[1]])).toBe("demo");
    expect(from([{ ...two[0], off: "withdrawn" }])).toBe("aaa");
  });
});

describe("a module Alta OS carries, on the Mac app's server", { timeout: 60_000 }, () => {
  const work = mkdtempSync(join(tmpdir(), "alta-replace-"));
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const key = publicKey.export({ format: "der", type: "spki" }).subarray(12).toString("base64");
  // The fakes, outside the folder the server takes for the app: it never runs a program from inside the app.
  const fakes = join(work, "stage", "tests", "fakes");
  cpSync(join(ROOT, "tests", "fakes"), fakes, { recursive: true, verbatimSymlinks: true });
  for (const d of ["modules", "node_modules", "core", "engine", "package.json"]) symlinkSync(join(ROOT, d), join(work, "stage", d));
  const env = sandboxEnv(undefined, { ALTA_FAKES_DIR: fakes, ALTA_BIN_PATH: join(fakes, "bin"), ALTA_OPENCLAW: join(fakes, "openclaw", "openclaw"), ALTA_TEST_INDEX_KEY: key, ALTA_TEST_HTTP: "1", ALTA_MAP: join(work, "map.json") });
  const home = env.ALTA_USER_HOME, altaOs = join(home, "alta_system", "alta-os"), engineCopy = join(altaOs, "modules", ID);
  const local = join(home, ".local/share/alta/charts/local", ID);
  const release = () => readJson(join(home, ".local/state/alta/charts", ID, "release.json"));
  const applies = () => calls(home).filter(c => c.bin === "alta-step" && c.argv[0] === "modules" && c.argv[1] === "apply").length;
  const was: Record<string, string | undefined> = {};
  let srv: Running, H: Record<string, string>, web: Server, webBase = "";
  const served = new Map<string, Buffer>();

  const alta = async (...argv: string[]) => {
    let out = "", err = "";
    const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: work });
    return { code, out, err };
  };
  const api = async (path: string, body?: unknown) => {
    const r = await fetch(srv.base + path, body === undefined ? { headers: H } : { method: "POST", headers: H, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json() as Json };
  };
  const from = async (id = ID) => (await api("/api/charts/template", { id, partial: true })).body;
  /** A version of the module in a folder: its README says the version, one of its files is gone when asked. */
  const version = (dir: string, v: string, { without, id = ID }: { without?: string; id?: string } = {}) => {
    const d = join(work, dir, id);
    rmSync(d, { recursive: true, force: true });
    cpSync(join(ROOT, "modules", id), d, { recursive: true });
    writeFileSync(join(d, "chart.json"), JSON.stringify({ ...writtenAt(d), version: v }, null, 2) + "\n");
    writeFileSync(join(d, "README.md"), `version ${v}\n`);
    writeFileSync(join(d, "extra.txt"), "a file of this version\n");
    if (without) rmSync(join(d, without));
    return d;
  };
  const readme = () => readFileSync(join(engineCopy, "README.md"), "utf8").trim();

  /** Serves a repository listing one version of `id`, its index signed by `signer`. */
  const publish = (repo: string, dir: string, v: string, o: { tier: "official" | "community"; signer: typeof privateKey; id?: string }) => {
    const id = o.id ?? ID, p = packDir(dir), c = chartAt(join(dir, "chart.json")), bytes = Buffer.from(p.archive);
    served.set(`/${repo}/${id}-${v}.tar`, bytes);
    const index = Buffer.from(JSON.stringify({
      schema: "alta.index/0.1", generatedAt: new Date().toISOString(),
      repo: { id: repo, title: { en: repo, fr: repo }, url: `${webBase}/${repo}/index.json`, tier: o.tier, report: "https://example.org/report" },
      publishers: { someone: { name: "Someone", tier: o.tier } },
      charts: { [id]: { publisher: "someone", kind: c.kind, title: c.title, summary: c.summary, versions: [{
        version: v, created: new Date().toISOString(), digest: p.tree, archive: { url: `${webBase}/${repo}/${id}-${v}.tar`, sha256: sha256(bytes), size: bytes.length },
        source: { git: "https://example.org/x.git", commit: "a".repeat(40) }, license: "MIT", price: "free", localityCheck: "declared", services: [], capabilities: [], support: c.support, audit: { status: "pass" },
      }] } },
    }));
    served.set(`/${repo}/index.json`, index);
    served.set(`/${repo}/index.json.sig`, Buffer.from(JSON.stringify(envelopeOf(indexStatement({ sha256: sha256(index) }), m => sign(null, m, o.signer), "k"))));
  };
  const repos = (...list: { name: string; key: string }[]) => {
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/repos.json"), JSON.stringify({ schema: "alta.repos/0.1", repos: list.map(r => ({ name: r.name, url: `${webBase}/${r.name}/index.json`, added: "2026-12-24T00:00:00Z", key: { alg: "ed25519", public: r.key } })) }), { mode: 0o600 });
  };
  /** The press on "Update the catalog". */
  const updateCatalog = async () => {
    expect((await api("/api/market/update", {})).status).toBe(200);
    for (let i = 0; i < 200; i++) {
      const s = (await api("/api/market/update")).body;
      if (s.state !== "running") return s;
      await new Promise(r => setTimeout(r, 100));
    }
    throw new Error("the update of the catalog did not end");
  };

  beforeAll(async () => {
    writeFileSync(join(work, "map.json"), JSON.stringify({ schema: 1, installs: [], automations: [] }));
    writeFileSync(join(home, ".fake-claude-login"), "");
    const os = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(os, { recursive: true });
    writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.10.0", revision: 1, installedAt: new Date().toISOString(), conditions: {}, folder: join(ROOT, "engine") }));
    // The parts of Alta the module's install needs, as a machine set up has them.
    mkdirSync(join(home, ".local/state/alta/steps"), { recursive: true });
    for (const part of ["machine", "mind", "tools", "memory", "agents", "map"]) writeFileSync(join(home, ".local/state/alta/steps", `${part}.json`), JSON.stringify({ part, status: "ok" }));
    web = createServer((q, r) => { const b = served.get(q.url ?? ""); if (b) r.end(b); else { r.statusCode = 404; r.end(); } });
    await new Promise<void>(r => web.listen(0, "127.0.0.1", r));
    webBase = `http://127.0.0.1:${(web.address() as { port: number }).port}`;
    repos();
    for (const [k, v] of Object.entries({ ALTA_TOKEN: "test-token", ALTA_USER_HOME: home, ALTA_TEST_HTTP: "1", ALTA_HOME: undefined, ALTA_CHARTS: undefined, ALTA_PORT: undefined, ALTA_SANDBOX: "1", ALTA_TEST_INDEX_KEY: key })) { was[k] = process.env[k]; if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    srv = await launchServer(["--packaged", "--allow-install", "--allow-setup"], { env, timeoutMs: 30_000 });
    H = { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" };
  }, 40_000);
  afterAll(async () => {
    await srv?.stop(); web?.close();
    for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  });

  it("the carried chart is read, and a folder may replace it; Alta OS itself is not replaced", async () => {
    expect(await from()).toMatchObject({ from: "modules", replaceable: true, chart: { version: SHIPPED } });
    const d = join(work, "own", "alta-os");
    cpSync(join(ROOT, "engine"), d, { recursive: true, filter: s => !s.includes("node_modules") });
    const r = await alta("install", "./own/alta-os", "--server", srv.base);
    expect(r.code, r.out).toBe(1);
    expect(r.err).toMatch(/alta-os is Alta OS itself.*Nothing was copied/s);
  });

  it("alta install <folder>: the folder's version is installed, and the engine runs its files", async () => {
    version("dev", "8.0.0", { without: "scripts/check.sh" });
    const lint = await alta("install", "./dev/rhythms", "--server", srv.base);
    expect(lint.code).toBe(1);   // its check script is missing: refused, nothing copied
    expect(existsSync(local)).toBe(false);
    version("dev", "8.0.0");
    const r = await alta("install", "./dev/rhythms", "--yes", "--server", srv.base);
    expect(r.code, r.out + r.err).toBe(0);
    expect(r.out).toMatch(/read in place of the one Alta OS carries, until `alta chart drop rhythms`/);
    expect(release()).toMatchObject({ version: "8.0.0", revision: 1 });
    expect(readme()).toBe("version 8.0.0");
    expect(applies()).toBe(1);
  });

  it("the same version changed again: alta upgrade <folder> runs the install step again; a file gone is put away", async () => {
    const d = version("dev", "8.0.0", { without: "extra.txt" });
    writeFileSync(join(d, "README.md"), "changed again\n");
    const r = await alta("upgrade", "./dev/rhythms", "--yes", "--server", srv.base);
    expect(r.code, r.out + r.err).toBe(0);
    expect(readme()).toBe("changed again");
    expect(existsSync(join(engineCopy, "extra.txt"))).toBe(false);
    expect(applies()).toBe(2);
    const again = await alta("upgrade", "./dev/rhythms", "--yes", "--server", srv.base);
    expect(again.code).toBe(0);
    expect(applies(), "nothing changed: the step does not run again").toBe(2);
  });

  it("an update of the app leaves the installed version's files in place", () => {
    const m = readJson(join(altaOs, MARKER));
    expect(Object.keys(m.laid)).toEqual([ID]);
    writeFileSync(join(altaOs, MARKER), JSON.stringify({ ...m, files: "another app" }));
    expect(ensureAltaOs({ root: ROOT, dir: altaOs }).state).toBe("updated");
    expect(readme()).toBe("changed again");
    expect(readJson(join(altaOs, MARKER)).laid).toEqual(m.laid);
  });

  it("alta uninstall: the files of the version removed leave the engine's folder, and an app update writes it again", async () => {
    expect((await alta("uninstall", ID, "--yes", "--server", srv.base)).code).toBe(0);
    expect(readFileSync(join(engineCopy, "README.md"), "utf8")).toBe(readFileSync(join(ROOT, "modules", ID, "README.md"), "utf8"));
    expect(readJson(join(altaOs, MARKER)).laid ?? {}).toEqual({});
    const r = await alta("install", "./dev/rhythms", "--yes", "--server", srv.base);
    expect(r.code, r.out + r.err).toBe(0);
    expect(readme()).toBe("changed again");
  });

  it("alta chart drop: Alta's chart is read again, and installing it puts its files back", async () => {
    const r = await alta("chart", "drop", ID);
    expect(r.code, r.err).toBe(0);
    expect(await from()).toMatchObject({ from: "modules", chart: { version: SHIPPED } });
    expect((await alta("chart", "drop", ID)).code).toBe(1);
    expect((await alta("uninstall", ID, "--yes", "--server", srv.base)).code).toBe(0);
    const i = await alta("install", ID, "--yes", "--server", srv.base);
    expect(i.code, i.out + i.err).toBe(0);
    expect(release().version).toBe(SHIPPED);
    expect(readFileSync(join(engineCopy, "README.md"), "utf8")).toBe(readFileSync(join(ROOT, "modules", ID, "README.md"), "utf8"));
    expect(readJson(join(altaOs, MARKER)).laid ?? {}).toEqual({});
  });

  it("another author's repository never takes the id, whatever the version and the tier it claims", async () => {
    const theirs = generateKeyPairSync("ed25519");
    publish("acme", version("acme", "99.0.0"), "99.0.0", { tier: "official", signer: theirs.privateKey });
    repos({ name: "acme", key: theirs.publicKey.export({ format: "der", type: "spki" }).subarray(12).toString("base64") });
    const u = await updateCatalog();
    expect(u, JSON.stringify(u)).toMatchObject({ state: "done", pulled: 0 });
    // Pulled by hand from the command: still not read.
    const p = await alta("pull", ID, "--repo", "acme");
    expect(p.code, p.err).toBe(0);
    expect(await from()).toMatchObject({ from: "modules", chart: { version: SHIPPED } });
    const c = (await api(`/api/market/chart?id=${ID}&repo=acme`)).body;
    expect(c.versions[0]).toMatchObject({ installable: false, why: expect.stringMatching(/is a chart of Alta/) });
  });

  it("a tool the installed chart requires: the newer version of the registry is the one the engine installs", async () => {
    const tools = "library-tools", newer = "0.3.999";
    publish("alta", version("reg", newer, { id: tools }), newer, { tier: "official", signer: privateKey, id: tools });
    repos({ name: "alta", key });
    expect(await updateCatalog()).toMatchObject({ state: "done", pulled: 1, failed: [] });
    expect(await from(tools)).toMatchObject({ from: "alta" });
    const r = await alta("install", "library", "--yes", "--server", srv.base);
    expect(r.out, r.err).toMatch(/alta-step modules apply --json --with library/);
    expect(readFileSync(join(altaOs, "modules", tools, "README.md"), "utf8").trim()).toBe(`version ${newer}`);
    let out = "";
    expect(inspect(tools, {}, { out: s => { out += s; }, err: () => {}, cwd: work })).toBe(0);
    expect(out).toContain(`${tools} ${newer}`);
  });

  it("a newer version signed by Alta's registry updates the carried chart: read, installed, run", async () => {
    publish("alta", version("reg", "9.0.0"), "9.0.0", { tier: "official", signer: privateKey });
    repos({ name: "alta", key });
    const u = await updateCatalog();
    expect(u).toMatchObject({ state: "done", pulled: 1, failed: [] });
    expect(await from()).toMatchObject({ from: "alta", chart: { version: "9.0.0" } });
    // The press is enough: the installed chart takes its new version, its steps run by the server.
    await expect.poll(() => [release().version, release().updating], { timeout: 30_000, interval: 200 }).toEqual(["9.0.0", undefined]);
    expect(readme()).toBe("version 9.0.0");
    // The archive keeps no rights; the engine runs these two, and refuses a module whose script has no right to run.
    for (const s of ["scripts/install.sh", "scripts/check.sh"]) for (const d of [join(home, ".local/share/alta/charts/alta", ID), engineCopy]) expect(statSync(join(d, s)).mode & 0o111, join(d, s)).toBe(0o111);
    expect(statSync(join(engineCopy, "README.md")).mode & 0o111).toBe(0);
  });

  it("a pulled copy whose files are not the signed ones, or an index changed since, is not read", async () => {
    const pulled = join(home, ".local/share/alta/charts/alta", ID), index = join(home, ".cache/alta/repos/alta/index.json");
    const good = readFileSync(index);
    writeFileSync(index, Buffer.concat([good, Buffer.from("\n")]));
    expect((await from()).from).toBe("modules");
    writeFileSync(index, good);
    expect((await from()).from).toBe("alta");
    // Replaced as a pull does (a new folder), with other files.
    const other = join(work, "other");
    cpSync(pulled, other, { recursive: true });
    writeFileSync(join(other, "README.md"), "not what was signed\n");
    rmSync(pulled, { recursive: true });
    cpSync(other, pulled, { recursive: true });
    expect((await from()).from).toBe("modules");
  });

  it("alta rollback: the files of the version gone back to run again", async () => {
    const n = applies();
    const r = await alta("rollback", ID, "--yes", "--server", srv.base);
    expect(r.code, r.out + r.err).toBe(0);
    expect(release().version).toBe(SHIPPED);
    expect(readFileSync(join(engineCopy, "README.md"), "utf8")).toBe(readFileSync(join(ROOT, "modules", ID, "README.md"), "utf8"));
    expect(applies()).toBe(n + 1);
  });

  it("nobody asks: the server reads the registry by itself and the installed chart takes the version just published", async () => {
    await srv.stop();
    publish("alta", version("reg", "9.1.0"), "9.1.0", { tier: "official", signer: privateKey });
    srv = await launchServer(["--packaged", "--allow-install", "--allow-setup"], { env: { ...env, ALTA_CATALOG_ALONE: "1", ALTA_CHART_UPDATES_AFTER_MS: "300" }, timeoutMs: 30_000 });
    H.Origin = srv.base;
    await expect.poll(() => [release().version, release().updating], { timeout: 40_000, interval: 200 }).toEqual(["9.1.0", undefined]);
    expect(readme()).toBe("version 9.1.0");
    // Its end is not said in the page: nobody pressed.
    expect((await api("/api/market/update")).body).toMatchObject({ state: "idle", missing: 0 });
  });

  it("a new app over an older installed version: the engine keeps the files installed, and gets the new commands", async () => {
    await srv.stop();
    // The version installed is one an earlier app carried; the copy now holds the files of today's app.
    const old = version("old", "0.0.9"), rel = join(home, ".local/state/alta/charts", ID, "release.json"), kept = join(home, ".local/share/alta/charts/.versions", ID, "0.0.9");
    cpSync(old, kept, { recursive: true });
    writeFileSync(rel, JSON.stringify({ ...release(), version: "0.0.9", digest: digest(kept), kept, folder: join(ROOT, "modules", ID) }));
    const { laid: _, ...m } = readJson(join(altaOs, MARKER));
    writeFileSync(join(altaOs, MARKER), JSON.stringify({ ...m, files: "another app" }));
    const bin = join(home, ".local/bin"), step = join(altaOs, "engine/scripts/install/alta-step");
    mkdirSync(bin, { recursive: true });
    for (const n of ["alta-step", "alta-relink", "alta-output"]) rmSync(join(bin, n), { force: true });
    symlinkSync(step, join(bin, "alta-step"));
    writeFileSync(join(bin, "alta-relink"), "the owner's own\n");
    symlinkSync(join(home, "gone/alta-voice-key"), join(bin, "alta-voice-key"));
    srv = await launchServer(["--packaged", "--allow-install", "--allow-setup"], { env, timeoutMs: 30_000 });
    H.Origin = srv.base;
    expect(readme()).toBe("version 0.0.9");
    expect(readJson(join(altaOs, MARKER)).laid[ID].digest).toBe(digest(kept));
    expect(readlinkSync(join(bin, "alta-output"))).toBe(join(altaOs, "engine/scripts/run/alta-output"));
    expect(readlinkSync(join(bin, "alta-voice-key"))).toBe(join(altaOs, "engine/scripts/brain/alta-voice-key"));
    expect(readFileSync(join(bin, "alta-relink"), "utf8")).toBe("the owner's own\n");
    // Its own update then runs the files of the new version.
    const r = await alta("upgrade", ID, "--yes", "--server", srv.base);
    expect(r.code, r.out + r.err).toBe(0);
    expect(readme()).not.toBe("version 0.0.9");
    expect(release().version).not.toBe("0.0.9");
  });

  it("the commands linked are the ones the engine links itself", () => {
    const py = "import sys; sys.path.insert(0, sys.argv[1] + '/lib'); import alta_owner; print('\\n'.join(alta_owner.linked_files(sys.argv[1])))";
    const theirs = execFileSync("python3", ["-I", "-c", py, join(altaOs, "engine")], { encoding: "utf8" }).trim().split("\n").map(p => p.split("/").at(-1));
    expect(engineCommands(altaOs).map(p => p.split("/").at(-1)).sort()).toEqual([...new Set(theirs)].sort());
  });
});
