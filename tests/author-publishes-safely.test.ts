// What an author or a charts repository gives away: no file of secrets, no token of the git address, no signature that
// breaks what it signs, no version listed without its archive. Temporary folders and repositories, no network.
import { execFile, execFileSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-ignore: plain ESM script
import { checkPr } from "../registry/tools/check-pr.mjs";
import { SECRET_FILE } from "../core/charts/chart";
import { buildIndex } from "../tools/cli/src/index-build";
import { formatPublish, publish } from "../tools/cli/src/publish";
import { main } from "../tools/cli/src/world/cli";
import { authorTools } from "../tools/mcp/author/src/tools";

const ROOT = process.cwd(), REG = join(ROOT, "registry");
const tmp = () => mkdtempSync(join(tmpdir(), "alta-author-"));
const run = async (argv: string[], cwd: string) => { let out = "", err = ""; const code = await main(argv, { out: (s: string) => { out += s + "\n"; }, err: (s: string) => { err += s + "\n"; }, cwd }); return { code, out, err }; };
const git = (cwd: string, ...a: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.org", "-c", "commit.gpgsign=false", ...a], { cwd, encoding: "utf8" });
const chartIn = (d: string) => { const c = join(d, "note-keeper"); cpSync(join(REG, "charts/note-keeper"), c, { recursive: true }); return c; };
const pushed = (d: string, remote: string) => { git(d, "init", "-q"); git(d, "add", "."); git(d, "commit", "-qm", "x"); git(d, "remote", "add", "origin", remote); git(d, "update-ref", "refs/remotes/origin/main", "HEAD"); };
const pass = { status: "pass", at: "2026-12-01T00:00:00Z", by: "moderator: m" };

describe("alta lint", () => {
  it("refuses a file of secrets in a shareable chart, and a text file too big to be read", async () => {
    const d = tmp(), c = chartIn(d);
    writeFileSync(join(c, ".env"), "API_KEY=x\n");
    writeFileSync(join(c, "key.pem"), "-----\n");
    writeFileSync(join(c, "LONG.md"), "word ".repeat(400_000));
    const l = await run(["lint", "note-keeper"], d);
    expect(l.code).not.toBe(0);
    for (const s of [".env", "key.pem", "LONG.md is larger than 256 KB"]) expect(l.out).toContain(s);
    expect((await run(["package", "note-keeper", "--public"], d)).code).not.toBe(0);
  });
  it("tells a file of secrets from its example", () => {
    for (const p of [".env", "a/.env.local", "id_ed25519", "x/cert.key", "s.p12"]) expect(SECRET_FILE.test(p), p).toBe(true);
    for (const p of [".env.example", "docs/environment.md", "keyboard.md", "agents/a/KEY.md"]) expect(SECRET_FILE.test(p), p).toBe(false);
  });
});

describe("alta publish", () => {
  it("never says the token of the remote's address", async () => {
    const d = tmp(); chartIn(d); pushed(d, "https://me:FAKE_TOKEN_123@git.example.org/me/charts.git");
    const r = await publish("note-keeper", { cwd: d });
    expect(formatPublish(r) + JSON.stringify(r)).not.toContain("FAKE_TOKEN");
    expect(r.remote).toBe("https://git.example.org/me/charts.git");
    expect(r.ok).toBe(false);
  });
  it("refuses a link in the folder", async () => {
    const d = tmp(), c = chartIn(d); symlinkSync("chart.json", join(c, "COPY.json")); pushed(d, "https://git.example.org/me/charts.git");
    expect((await publish("note-keeper", { cwd: d })).problems.join("\n")).toMatch(/a link in the folder \(COPY\.json\)/);
  });
});

it("alta attest never writes inside the folder it signs", async () => {
  const d = tmp(), c = chartIn(d);
  writeFileSync(join(d, "k.pem"), generateKeyPairSync("ed25519").privateKey.export({ format: "pem", type: "pkcs8" }), { mode: 0o600 });
  const before = readdirSync(c);
  expect((await run(["attest", ".", "--key", "../k.pem"], c)).code).toBe(2);
  expect(readdirSync(c)).toEqual(before);
  expect((await run(["attest", ".", "--key", "../k.pem", "--out", "../a.json"], c)).code).toBe(0);
});

it("a list of repositories that cannot be read is said, never shown as empty", async () => {
  const home = tmp(), was = process.env.ALTA_HOME;
  mkdirSync(join(home, ".config/alta"), { recursive: true }); writeFileSync(join(home, ".config/alta/repos.json"), "{ not json");
  process.env.ALTA_HOME = home;
  try {
    for (const a of [["repo", "list"], ["search", "x"], ["pull", "x1"]]) { const r = await run(a, home); expect(r.code, a.join(" ")).toBe(1); expect(r.err).toContain("is not JSON"); }
  } finally { if (was === undefined) delete process.env.ALTA_HOME; else process.env.ALTA_HOME = was; }
});

describe("a charts repository", () => {
  it("checks a folder named site inside a chart", () => {
    const d = tmp(); for (const x of ["base", "head"]) cpSync(REG, join(d, x), { recursive: true });
    mkdirSync(join(d, "head/charts/note-keeper/site")); writeFileSync(join(d, "head/charts/note-keeper/site/SKILL.md"), "x\n");
    mkdirSync(join(d, "head/site"), { recursive: true }); writeFileSync(join(d, "head/site/index.json"), "{}");
    const r = checkPr({ base: join(d, "base"), head: join(d, "head"), author: "stranger" });
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).not.toContain("site/index.json");
  });
  it("serves no archive of a withdrawn version, lifts a withdrawal, and keeps the older archives", async () => {
    const d = tmp(), f = join(d, "r/charts/note-keeper/chart.json"), at = "https://a.example/archives";
    cpSync(REG, join(d, "r"), { recursive: true });
    const c = JSON.parse(readFileSync(f, "utf8")), v = c.version;
    const moderate = (m: object) => writeFileSync(join(d, "r/moderation.json"), JSON.stringify({ [`note-keeper@${v}`]: { audit: pass, ...m } }));
    const build = async (x: string, previous?: string) => { const r = await buildIndex(join(d, "r"), { out: join(d, x, "index.json"), archives: at, commit: "5".repeat(40), ...(previous ? { previous } : {}) }, ROOT); expect(r.problems).toEqual([]); writeFileSync(join(d, x, "index.json"), JSON.stringify(r.index)); return r.index!.charts["note-keeper"].versions; };
    moderate({});
    await build("s1");
    moderate({ withdrawn: { at: "2026-12-02T00:00:00Z", reason: { en: "x", fr: "x" } } });
    mkdirSync(join(d, "s2"));
    expect((await build("s2"))[0].archive).toBeUndefined();
    expect(existsSync(join(d, "s2/archives", `note-keeper-${v}.alta.tar`))).toBe(false);
    // A newer version: the older one, withdrawn then lifted.
    const prev = JSON.parse(readFileSync(join(d, "s1/index.json"), "utf8"));
    prev.charts["note-keeper"].versions[0].withdrawn = { at: "2026-12-02T00:00:00Z", reason: { en: "x", fr: "x" } };
    writeFileSync(join(d, "prev.json"), JSON.stringify(prev));
    writeFileSync(f, JSON.stringify({ ...c, version: "9.0.0", extensions: { ...c.extensions, "ai.altasystem.store": { ...c.extensions?.["ai.altasystem.store"], changes: { en: "n", fr: "n" } } } })); moderate({});
    const old = (await build("s3", join(d, "prev.json"))).find(x => x.version === v)!;
    expect(old.withdrawn).toBeUndefined();
    // tools/keep-archives.mjs, as index.yml runs it: the archive served now is taken only with the digest the index lists.
    const keep = async (body: Buffer) => {
      const server = createServer((_, res) => res.end(body)).listen(0, "127.0.0.1");
      await new Promise(r => server.once("listening", r));
      const index = readFileSync(join(d, "s3/index.json"), "utf8").replaceAll(at, `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
      writeFileSync(join(d, "s3/local.json"), index);
      try {
        return await new Promise<string>((ok, no) => execFile(process.execPath, [join(REG, "tools/keep-archives.mjs"), "--index", join(d, "s3/local.json"), "--repo", join(d, "r"), "--alta", "/nonexistent"],
          { env: { PATH: process.env.PATH } }, (e, out) => (e ? no(e) : ok(out))));
      } finally { server.close(); }
    };
    expect(await keep(Buffer.from("other"))).toContain("0 archives kept, 1 found nowhere");
    expect(await keep(readFileSync(join(d, "s1/archives", `note-keeper-${v}.alta.tar`)))).toContain("1 archive kept, 0 found nowhere");
    for (const n of [`note-keeper-${v}.alta.tar`, "note-keeper-9.0.0.alta.tar"]) expect(readdirSync(join(d, "s3/archives"))).toContain(n);
  });
});

it("the skill given to authors names tools the author server has", () => {
  const names = new Set(authorTools({ root: tmp() }).tools.map((t: { name: string }) => t.name));
  const text = readFileSync(join(ROOT, "skills/alta-author/SKILL.md"), "utf8");
  const table = text.split("## The loop")[0].split("\n").filter(l => l.startsWith("| `")).flatMap(l => [...l.split("|")[1].matchAll(/`([a-z_]+)`/g)].map(m => m[1]));
  const called = [...text.matchAll(/^([a-z_]+) +\{ "/gm)].map(m => m[1]);
  expect(table.length).toBeGreaterThan(5);
  for (const n of [...table, ...called]) expect(names.has(n), n).toBe(true);
});
