// `alta repo add|update|remove|index`, `alta search` and `alta pull` against a repository served on 127.0.0.1 (a random
// port), with a temporary home (ALTA_HOME). Nothing here reads or writes the real home, and nothing leaves 127.0.0.1.
import { createServer, type Server } from "node:http";
import { generateKeyPairSync } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { main, EXIT, VERBS } from "../tools/cli/src/world/cli";
import { buildIndex } from "../tools/cli/src/index-build";
import { verifyIndex } from "../tools/cli/src/repos";
import { remoteGet } from "../tools/cli/src/net";
import { checkIndex, type Index } from "../core/charts/index-format";
import { pack, unpack } from "../packages/sdk/src/index";
import { chartAt } from "./helpers/charts";

const ROOT = join(__dirname, "..");
const FIXTURE = join(ROOT, "examples", "charts-repo");
const temps: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "alta-repos-test-")); temps.push(d); return d; };

// The real home must not change: compare before and after.
const REAL = join(homedir(), ".config", "alta", "repos.json");
const realStamp = () => (existsSync(REAL) ? statSync(REAL).mtimeMs : "absent");
const before = realStamp();

/** A tiny static server: files by path, ETag, and switches the tests flip. */
const files = new Map<string, Uint8Array>();
const hits: string[] = [];
let redirectTo: string | undefined;
let server: Server;
let port = 0;
const url = (p: string) => `http://127.0.0.1:${port}${p}`;
const etagOf = (b: Uint8Array) => `"${b.length}-${b.reduce((a, x) => (a * 31 + x) >>> 0, 7)}"`;

let home = "";
const saved: Record<string, string | undefined> = {};
const ENV = ["ALTA_HOME", "ALTA_TEST_HTTP", "ALTA_ROOT", "ALTA_CHARTS", "ALTA_USER_HOME"];

async function alta(argv: string[]) {
  let out = "", err = "";
  const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: home });
  return { code, out, err };
}

let index: Index;
const serveIndex = (i: Index) => files.set("/index.json", new TextEncoder().encode(JSON.stringify(i, null, 1)));

beforeAll(async () => {
  for (const k of ENV) saved[k] = process.env[k];
  home = tmp();
  process.env.ALTA_HOME = home;
  process.env.ALTA_TEST_HTTP = "1";
  process.env.ALTA_ROOT = home; // not the Alta OS repository: no local folder, only the repositories added
  delete process.env.ALTA_CHARTS;
  delete process.env.ALTA_USER_HOME;
  server = createServer((req, res) => {
    hits.push(`${req.method} ${req.url} ${req.headers["user-agent"]}`);
    if (redirectTo && req.url === "/moved.json") { res.writeHead(302, { Location: redirectTo }); res.end(); return; }
    const b = files.get(String(req.url));
    if (!b) { res.writeHead(404); res.end(); return; }
    const etag = etagOf(b);
    if (req.headers["if-none-match"] === etag) { res.writeHead(304, { ETag: etag }); res.end(); return; }
    res.writeHead(200, { "Content-Type": "application/octet-stream", ETag: etag, "Content-Length": b.length });
    res.end(Buffer.from(b));
  });
  await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
  port = (server.address() as { port: number }).port;
  // The fixture's index, built with the archives served here.
  const out = tmp();
  const built = await buildIndex(FIXTURE, { out: join(out, "index.json"), archives: url("/archives"), checkouts: join(FIXTURE, "checkouts"), commit: "3".repeat(40), now: "2026-12-05T00:00:00Z" }, ROOT);
  expect(built.problems).toEqual([]);
  index = built.index!;
  for (const f of readdirSync(join(out, "archives"))) files.set(`/archives/${f}`, new Uint8Array(readFileSync(join(out, "archives", f))));
  serveIndex(index);
});

afterAll(() => {
  server?.close();
  for (const k of ENV) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  for (const d of temps) rmSync(d, { recursive: true, force: true });
  expect(realStamp()).toBe(before);
});

describe("alta repo add", () => {
  it("refuses an http address that is not 127.0.0.1 in tests, an address with credentials, a reserved name", async () => {
    expect((await alta(["repo", "add", "x1", "http://charts.example.org/index.json"])).code).toBe(EXIT.usage);
    expect((await alta(["repo", "add", "x1", "https://me:pw@charts.example.org/index.json"])).code).toBe(EXIT.usage);
    expect((await alta(["repo", "add", "modules", "https://charts.example.org/index.json"])).code).toBe(EXIT.usage);
    const was = process.env.ALTA_TEST_HTTP;
    delete process.env.ALTA_TEST_HTTP;
    try { expect((await alta(["repo", "add", "x1", url("/index.json")])).code).toBe(EXIT.usage); } finally { process.env.ALTA_TEST_HTTP = was; }
    expect(existsSync(join(home, ".config/alta/repos.json"))).toBe(false);
    expect(hits).toEqual([]); // add never fetches
  });
});

describe("a repository served on 127.0.0.1", () => {
  it("the catalogue Alta runs (alta) is known by default, listed, and removable; nothing is fetched", async () => {
    const f = join(home, ".config/alta/repos.json");
    expect(existsSync(f)).toBe(false);
    expect((await alta(["repo", "list"])).out).toMatch(/alta +- charts +https:\/\/registry\.altasystem\.ai\/index\.json/);
    const rm = await alta(["repo", "remove", "alta"]);
    expect(rm.code, rm.err).toBe(EXIT.ok);
    expect(JSON.parse(readFileSync(f, "utf8")).repos).toEqual([]);
    expect((await alta(["repo", "list"])).out).not.toMatch(/^alta /m);
    expect(hits).toEqual([]);
  });

  it("add, update, search by locality: exactly the local chart", async () => {
    const add = await alta(["repo", "add", "demo", url("/index.json"), "--insecure-unsigned"]);
    expect(add.code, add.err).toBe(EXIT.ok);
    expect(add.err).toMatch(/--insecure-unsigned/);
    const f = join(home, ".config/alta/repos.json");
    expect(statSync(f).mode & 0o777).toBe(0o600);
    expect(JSON.parse(readFileSync(f, "utf8"))).toMatchObject({ schema: "alta.repos/0.1", repos: [{ name: "demo", url: url("/index.json"), unsigned: true }] });
    expect(hits).toEqual([]);
    const up = await alta(["repo", "update"]);
    expect(up.code, up.err).toBe(EXIT.ok);
    expect(up.out).toMatch(/demo: 3 charts \(no signature, accepted because demo was added with --insecure-unsigned\)/);
    expect(hits.every(h => / alta-cli\/\d+\.\d+\.\d+$/.test(h)), hits.join("\n")).toBe(true);
    expect(existsSync(join(home, ".cache/alta/repos/demo/index.json"))).toBe(true);
    const s = JSON.parse((await alta(["search", "--locality", "local", "--json"])).out);
    expect(s.charts.map((c: { chart: string }) => c.chart)).toEqual(["night-reading", "sky-notes", "tea-timer"]);
    expect(s.charts[0]).toMatchObject({ repo: "demo", version: "1.0.0", locality: "local", installable: true });
    // The alias, the words, and the list with its date.
    expect((await alta(["repo", "search", "tea"])).out).toMatch(/tea-timer[\s\S]*not installable: its review is not finished/);
    expect((await alta(["repo", "list"])).out).toMatch(/demo +3 charts +http:\/\/127\.0\.0\.1:\d+\/index\.json +updated \d{4}-\d{2}-\d{2}/);
  });

  it("update again: the ETag answers 304, the index is kept", async () => {
    const n = hits.length;
    const up = await alta(["repo", "update", "demo"]);
    expect(up.out).toMatch(/demo: up to date \(3 charts\)/);
    expect(hits.length).toBe(n + 1);
  });

  it("pull: one byte changed in the archive fails on its sha256 and leaves nothing", async () => {
    const name = "/archives/night-reading-1.0.0.alta.tar";
    const good = files.get(name)!;
    const bad = good.slice();
    bad[600] ^= 1;
    files.set(name, bad);
    try {
      const r = await alta(["pull", "night-reading"]);
      expect(r.code).toBe(EXIT.problems);
      expect(r.err).toMatch(/the archive's sha256 is [0-9a-f]{64}, the index says [0-9a-f]{64}[\s\S]*nothing was kept/);
      const pulled = join(home, ".local/share/alta/charts");
      expect(existsSync(join(pulled, "demo", "night-reading"))).toBe(false);
      expect(existsSync(pulled) ? readdirSync(pulled).filter(n => n.startsWith(".")) : []).toEqual([]);
    } finally { files.set(name, good); }
  });

  it("pull: an archive that matches its sha256 but not the tree digest is refused too", async () => {
    const i = structuredClone(index);
    const v = i.charts["night-reading"].versions[0];
    v.digest = "0".repeat(63) + "1";
    serveIndex(i);
    try {
      expect((await alta(["repo", "update", "demo"])).code).toBe(EXIT.ok);
      const r = await alta(["pull", "night-reading"]);
      expect(r.code).toBe(EXIT.problems);
      expect(r.err).toMatch(/the tree digest of the archive is [0-9a-f]{64}, the index says 0{63}1/);
      expect(existsSync(join(home, ".local/share/alta/charts/demo/night-reading"))).toBe(false);
    } finally { serveIndex(index); await alta(["repo", "update", "demo"]); }
  });

  it("pull: an archive this disk cannot hold is refused in words and leaves nothing", async () => {
    const name = "/archives/night-reading-1.0.0.alta.tar";
    const good = files.get(name)!;
    // `x` is a file and a folder at once.
    const odd = pack([...unpack(good), { path: "x", bytes: new Uint8Array([1]) }, { path: "x/y", bytes: new Uint8Array([2]) }]);
    const i = structuredClone(index);
    const v = i.charts["night-reading"].versions[0];
    v.digest = odd.tree; v.archive!.sha256 = odd.sha256;
    files.set(name, odd.archive);
    serveIndex(i);
    try {
      expect((await alta(["repo", "update", "demo"])).code).toBe(EXIT.ok);
      const r = await alta(["pull", "night-reading"]);
      expect(r.code).toBe(EXIT.problems);
      expect(r.err).toMatch(/the archive cannot be written on this disk[\s\S]*nothing was kept/);
      expect(readdirSync(join(home, ".local/share/alta/charts")).filter(n => n.startsWith("."))).toEqual([]);
    } finally { files.set(name, good); serveIndex(index); await alta(["repo", "update", "demo"]); }
  });

  it("pull: a chart that says it is Alta's own, from a publisher that is not official, is refused and leaves nothing", async () => {
    const name = "/archives/night-reading-1.0.0.alta.tar";
    const good = files.get(name)!;
    const theirs = pack(unpack(good).map(f => (f.path === "chart.json" ? { ...f, bytes: new TextEncoder().encode(JSON.stringify({ ...JSON.parse(new TextDecoder().decode(f.bytes)), extensions: { "ai.altasystem.engine": { origin: "alta" } } })) } : f)));
    const i = structuredClone(index);
    const v = i.charts["night-reading"].versions[0];
    v.digest = theirs.tree; v.archive!.sha256 = theirs.sha256; v.archive!.size = theirs.archive.length;
    files.set(name, theirs.archive); serveIndex(i);
    try {
      expect((await alta(["repo", "update", "demo"])).code).toBe(EXIT.ok);
      const r = await alta(["pull", "night-reading"]);
      expect(r.code).toBe(EXIT.problems);
      expect(r.err).toMatch(/says it is Alta's own chart \(origin "alta"\), and its publisher \S+ is not official/);
      expect(existsSync(join(home, ".local/share/alta/charts/demo/night-reading"))).toBe(false);
    } finally { files.set(name, good); serveIndex(index); await alta(["repo", "update", "demo"]); }
  });

  it("pull: digest checked, linted, kept for alta install; alta lint accepts the folder", async () => {
    const r = await alta(["pull", "night-reading"]);
    expect(r.code, r.err).toBe(EXIT.ok);
    expect(r.out).toMatch(/pulled night-reading 1\.0\.0 from demo/);
    const dir = join(home, ".local/share/alta/charts/demo/night-reading");
    expect(chartAt(join(dir, "chart.json")).id).toBe("night-reading");
    expect((await alta(["lint", dir])).code).toBe(EXIT.ok);
    // Again: the copy that was there goes to the archive, never deleted.
    const again = JSON.parse((await alta(["pull", "night-reading", "--json"])).out);
    expect(again.replaced).toMatch(/\.local\/share\/archive\/\d{4}-\d{2}-\d{2}\/pulled-demo-night-reading\./);
    expect(existsSync(again.replaced)).toBe(true);
  });

  it("a pending or withdrawn version is listed, and refused by pull with its sentence", async () => {
    const pending = await alta(["pull", "tea-timer"]);
    expect(pending.code).toBe(EXIT.problems);
    expect(pending.err).toMatch(/tea-timer 0\.1\.0 is not installable: its review is not finished: nothing is installable while a review is pending/);
    const i = structuredClone(index);
    i.charts["sky-notes"].versions[0].withdrawn = { at: "2026-12-05T10:00:00Z", reason: { en: "It asked for more than it said", fr: "Elle demandait plus qu'elle ne disait" } };
    serveIndex(i);
    try {
      await alta(["repo", "update", "demo"]);
      const s = JSON.parse((await alta(["search", "sky", "--json"])).out);
      expect(s.charts).toEqual([expect.objectContaining({ chart: "sky-notes", installable: false, why: "withdrawn by the repository on 2026-12-05: It asked for more than it said" })]);
      const w = await alta(["pull", "sky-notes@0.1.0"]);
      expect(w.code).toBe(EXIT.problems);
      expect(w.err).toMatch(/withdrawn by the repository on 2026-12-05/);
      expect(existsSync(join(home, ".local/share/alta/charts/demo/sky-notes"))).toBe(false);
    } finally { serveIndex(index); await alta(["repo", "update", "demo"]); }
    expect((await alta(["pull", "nothing-here"])).code).toBe(EXIT.problems);
    expect((await alta(["pull", "sky-notes@9.9.9"])).err).toMatch(/no version 9\.9\.9/);
  });

  it("a repository added with a key never takes an index without its signature, and the two options are not given together", async () => {
    const { publicKey } = generateKeyPairSync("ed25519");
    const f = join(home, "both.pub");
    writeFileSync(f, publicKey.export({ type: "spki", format: "pem" }) as string);
    const both = await alta(["repo", "add", "both", url("/index.json"), "--key", f, "--insecure-unsigned"]);
    expect(both.code).toBe(2);
    expect(both.err).toMatch(/give one of the two/);
    // One recorded with both all the same: its signature is asked for.
    const key = { alg: "ed25519" as const, public: "x" };
    expect(verifyIndex(new Uint8Array(), undefined, { name: "both", url: url("/index.json"), added: "2026-12-05T00:00:00Z", key, unsigned: true })).toMatchObject({ ok: false });
  });

  it("a repository added without --insecure-unsigned needs index.json.sig and a key to check it with", async () => {
    expect((await alta(["repo", "add", "signed", url("/index.json")])).code).toBe(EXIT.ok);
    const no = await alta(["repo", "update", "signed"]);
    expect(no.code).toBe(EXIT.problems);
    expect(no.err).toMatch(/no signature; an unsigned index is refused/);
    expect(existsSync(join(home, ".cache/alta/repos/signed/index.json"))).toBe(false);
    files.set("/index.json.sig", new TextEncoder().encode('{"payloadType":"application/vnd.in-toto+json","payload":"","signatures":[]}'));
    try {
      // A signature with no key to check it against is refused (never accepted as if it were checked).
      const nokey = await alta(["repo", "update", "signed"]);
      expect(nokey.code).toBe(EXIT.problems);
      expect(nokey.err).toMatch(/added without --key, so nothing can check it/);
      expect(existsSync(join(home, ".cache/alta/repos/signed/index.json"))).toBe(false);
    } finally { files.delete("/index.json.sig"); }
  });

  it("a repository added with --key: its index is verified; a bad signature is refused and the previous index is kept", async () => {
    // A throwaway key, generated in a temp folder at test time.
    const keys = tmp();
    const { privateKey, publicKey } = generateKeyPairSync("ed25519");
    writeFileSync(join(keys, "repo.key"), privateKey.export({ format: "pem", type: "pkcs8" }), { mode: 0o600 });
    writeFileSync(join(keys, "repo.pub"), publicKey.export({ format: "pem", type: "spki" }));
    expect((await alta(["repo", "remove", "signed"])).code).toBe(EXIT.ok);
    expect((await alta(["repo", "add", "signed", url("/index.json"), "--key", join(keys, "repo.pub")])).code).toBe(EXIT.ok);
    writeFileSync(join(keys, "index.json"), files.get("/index.json")!);
    const s = await alta(["repo", "sign", join(keys, "index.json"), "--key", join(keys, "repo.key")]);
    expect(s.code, s.err).toBe(EXIT.ok);
    expect(s.out + s.err).not.toMatch(/PRIVATE KEY/);
    const good = readFileSync(join(keys, "index.json.sig"));
    files.set("/index.json.sig", new Uint8Array(good));
    try {
      const yes = await alta(["repo", "update", "signed"]);
      expect(yes.code, yes.err).toBe(EXIT.ok);
      expect(yes.out).toMatch(/signature verified with the key of signed/);
      expect(existsSync(join(home, ".cache/alta/repos/signed/index.json.sig"))).toBe(true);
      expect((await alta(["repo", "list", "--json"])).out).toMatch(/"signature": "verified"/);
      // Two repositories list the same chart: pull asks which.
      expect((await alta(["pull", "night-reading"])).code).toBe(EXIT.usage);
      // A new index whose signature does not hold: refused, the previous one stays.
      const kept = readFileSync(join(home, ".cache/alta/repos/signed/index.json"), "utf8");
      files.set("/index.json", new TextEncoder().encode(JSON.stringify({ ...index, generatedAt: "2030-01-01T00:00:00Z" }, null, 1)));
      const bad = await alta(["repo", "update", "signed"]);
      expect(bad.code).toBe(EXIT.problems);
      expect(bad.err).toMatch(/the signature does not hold: digest mismatch/);
      expect(bad.err).toMatch(/the previous index is kept/);
      expect(readFileSync(join(home, ".cache/alta/repos/signed/index.json"), "utf8")).toBe(kept);
      // A signature by another key: refused too.
      const other = generateKeyPairSync("ed25519");
      writeFileSync(join(keys, "other.key"), other.privateKey.export({ format: "pem", type: "pkcs8" }), { mode: 0o600 });
      writeFileSync(join(keys, "index.json"), files.get("/index.json")!);
      expect((await alta(["repo", "sign", join(keys, "index.json"), "--key", join(keys, "other.key")])).code).toBe(EXIT.ok);
      files.set("/index.json.sig", new Uint8Array(readFileSync(join(keys, "index.json.sig"))));
      const wrong = await alta(["repo", "update", "signed"]);
      expect(wrong.code).toBe(EXIT.problems);
      expect(wrong.err).toMatch(/bad signature: no trusted key verifies it/);
      expect(readFileSync(join(home, ".cache/alta/repos/signed/index.json"), "utf8")).toBe(kept);
      // An index signed by the right key but generated before the one kept here (a replay): refused, so a version
      // withdrawn since cannot come back.
      files.set("/index.json", new TextEncoder().encode(JSON.stringify({ ...index, generatedAt: "2020-01-01T00:00:00Z" }, null, 1)));
      writeFileSync(join(keys, "index.json"), files.get("/index.json")!);
      expect((await alta(["repo", "sign", join(keys, "index.json"), "--key", join(keys, "repo.key")])).code).toBe(EXIT.ok);
      files.set("/index.json.sig", new Uint8Array(readFileSync(join(keys, "index.json.sig"))));
      const old = await alta(["repo", "update", "signed"]);
      expect(old.code).toBe(EXIT.problems);
      expect(old.err).toMatch(/before the index already here .*an older index is refused/);
      expect(readFileSync(join(home, ".cache/alta/repos/signed/index.json"), "utf8")).toBe(kept);
    } finally { files.delete("/index.json.sig"); serveIndex(index); }
  });

  it("remove: forgotten, its cache moved to the archive", async () => {
    const r = await alta(["repo", "remove", "signed"]);
    expect(r.code).toBe(EXIT.ok);
    expect(r.out).toMatch(/moved to .*\.local\/share\/archive\/\d{4}-\d{2}-\d{2}\/repo-signed\./);
    expect(existsSync(join(home, ".cache/alta/repos/signed"))).toBe(false);
    expect((await alta(["repo", "remove", "signed"])).code).toBe(EXIT.problems);
  });

  it("an invalid index is refused and the previous one kept", async () => {
    files.set("/index.json", new TextEncoder().encode(JSON.stringify({ ...index, charts: { "night-reading": { ...index.charts["night-reading"], publisher: "nobody" } } })));
    try {
      const r = await alta(["repo", "update", "demo"]);
      expect(r.code).toBe(EXIT.problems);
      expect(r.err).toMatch(/not a valid alta\.index\/0\.1[\s\S]*publisher must be one of[\s\S]*the previous index is kept/);
      expect(JSON.parse(readFileSync(join(home, ".cache/alta/repos/demo/index.json"), "utf8")).charts["night-reading"].publisher).toBe("someone");
    } finally { serveIndex(index); }
  });
});

describe("net.ts", () => {
  it("no redirect to another host, a size limit, https outside tests", async () => {
    redirectTo = `http://localhost:${port}/index.json`;
    try { await expect(remoteGet(url("/moved.json"), { limit: 1 << 20 })).rejects.toThrow(/redirects to another host/); } finally { redirectTo = undefined; }
    redirectTo = url("/index.json");
    try { expect((await remoteGet(url("/moved.json"), { limit: 1 << 20 })).status).toBe(200); } finally { redirectTo = undefined; }
    await expect(remoteGet(url("/index.json"), { limit: 10 })).rejects.toThrow(/larger than/);
    await expect(remoteGet("https://u:p@charts.example.org/x", { limit: 10 })).rejects.toThrow(/user name/);
    const was = process.env.ALTA_TEST_HTTP;
    delete process.env.ALTA_TEST_HTTP;
    try { await expect(remoteGet(url("/index.json"), { limit: 1 << 20 })).rejects.toThrow(/https/); } finally { process.env.ALTA_TEST_HTTP = was; }
  });

  it("is the only file of the CLI with network code", () => {
    const dir = join(ROOT, "tools/cli/src");
    const offenders = readdirSync(dir).filter(f => f.endsWith(".ts") && f !== "net.ts")
      .filter(f => /\bfetch\s*\(|["']node:https?["']|["']node:(tls|dgram|dns)["']/.test(readFileSync(join(dir, f), "utf8")));
    expect(offenders).toEqual([]);
  });
});

describe("alta repo index", () => {
  it("the committed fixture index is what the builder writes (but the date), and is valid", async () => {
    const committed = JSON.parse(readFileSync(join(FIXTURE, "index.json"), "utf8"));
    expect(checkIndex(committed)).toEqual([]);
    const r = await buildIndex(FIXTURE, { checkouts: join(FIXTURE, "checkouts"), commit: "3".repeat(40), now: committed.generatedAt }, ROOT);
    expect(r.problems).toEqual([]);
    expect(r.index).toEqual(committed);
    // Nothing installable unless a review says so: the pending default.
    expect(committed.charts["tea-timer"].versions[0].audit).toEqual({ status: "pending" });
  });

  it("refuses a chart that says it is Alta's own in a community repository", async () => {
    const dir = tmp();
    cpSync(FIXTURE, dir, { recursive: true });
    const file = join(dir, "charts/night-reading/chart.json"), c = JSON.parse(readFileSync(file, "utf8"));
    delete c.source;
    writeFileSync(file, JSON.stringify({ ...c, extensions: { ...c.extensions, "ai.altasystem.engine": { ...c.extensions?.["ai.altasystem.engine"], origin: "alta" } } }));
    const r = await buildIndex(dir, { checkouts: join(FIXTURE, "checkouts"), commit: "3".repeat(40) }, ROOT);
    expect(r.index).toBeUndefined();
    expect(r.problems).toEqual([expect.stringMatching(/charts\/night-reading: origin "alta" is only for an official publisher/)]);
  });

  it("refuses a pointer whose checkout is not the commit it names, and a chart without a publisher file", async () => {
    const d = tmp();
    mkdirSync(join(d, "sources"), { recursive: true });
    writeFileSync(join(d, "repo.json"), readFileSync(join(FIXTURE, "repo.json")));
    writeFileSync(join(d, "sources", "sky-notes.json"), JSON.stringify({ git: "https://git.example.org/a/b", commit: "1".repeat(40), sha256: "f".repeat(64) }));
    const r = await alta(["repo", "index", d, "--checkouts", join(FIXTURE, "checkouts")]);
    expect(r.code).toBe(EXIT.problems);
    expect(r.err).toMatch(/sources\/sky-notes\.json: the checkout's tree digest is [0-9a-f]{64}, the pointer says f{64}/);
    writeFileSync(join(d, "sources", "sky-notes.json"), readFileSync(join(FIXTURE, "sources", "sky-notes.json")));
    expect((await alta(["repo", "index", d, "--checkouts", join(FIXTURE, "checkouts")])).err).toMatch(/its publisher quiet-lab has no file publishers\/quiet-lab\.json/);
    expect(existsSync(join(d, "index.json"))).toBe(false);
  });
});

describe("the verbs", () => {
  it("help lists search, pull and rollback", async () => {
    expect([...VERBS]).toEqual(expect.arrayContaining(["repo", "search", "pull"]));
    const h = JSON.parse((await alta(["help", "--json"])).out);
    expect(h.commands.map((c: { verb: string }) => c.verb)).toEqual(expect.arrayContaining(["search", "pull"]));
    expect((await alta(["rollback", "x", "0"])).code).toBe(EXIT.usage);
    expect((await alta(["search", "--locality", "nowhere"])).code).toBe(EXIT.usage);
    expect((await alta(["pull"])).code).toBe(EXIT.usage);
  });
});
