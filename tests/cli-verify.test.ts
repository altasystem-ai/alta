// `alta attest`, `alta verify` and `alta repo sign`, in temp folders with throwaway keys generated here (never in the
// real home, never committed). Offline: nothing here opens a socket.
import { generateKeyPairSync } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EXIT, main, VERBS } from "../tools/cli/src/world/cli";
import { toBase64 } from "../core/charts/attest";
import { rawPublic } from "../tools/cli/src/ed25519";

const ROOT = join(__dirname, "..");
const REAL = join(homedir(), ".config", "alta", "repos.json");
const realStamp = () => (existsSync(REAL) ? statSync(REAL).mtimeMs : "absent");
const before = realStamp();
const temps: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "alta-verify-test-")); temps.push(d); return d; };
const ENV = ["ALTA_HOME", "ALTA_USER_HOME", "ALTA_SIGNING_KEY_FILE"];
const saved: Record<string, string | undefined> = {};

let work = "";
async function alta(argv: string[]) {
  let out = "", err = "";
  const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: work });
  return { code, out, err };
}
/** A throwaway Ed25519 key pair in the temp folder: <name>.key (0600) and <name>.pub (PEM), and the raw public key. */
function keys(name: string) {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  writeFileSync(join(work, `${name}.key`), privateKey.export({ format: "pem", type: "pkcs8" }), { mode: 0o600 });
  writeFileSync(join(work, `${name}.pub`), publicKey.export({ format: "pem", type: "spki" }));
  return { key: join(work, `${name}.key`), pub: join(work, `${name}.pub`), raw: toBase64(rawPublic(privateKey)), pem: String(privateKey.export({ format: "pem", type: "pkcs8" })) };
}

beforeAll(() => {
  for (const k of ENV) saved[k] = process.env[k];
  work = tmp();
  process.env.ALTA_HOME = join(work, "home");
  delete process.env.ALTA_USER_HOME;
  delete process.env.ALTA_SIGNING_KEY_FILE;
  cpSync(join(ROOT, "examples", "charts-repo", "charts", "night-reading"), join(work, "night-reading"), { recursive: true });
});
afterAll(() => {
  for (const k of ENV) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  for (const d of temps) rmSync(d, { recursive: true, force: true });
  expect(realStamp()).toBe(before);
});

describe("alta attest, then alta verify", () => {
  it("are verbs of alta", () => {
    expect(VERBS).toContain("verify");
    expect(VERBS).toContain("attest");
  });

  it("round-trips in a temp folder: publish attestation, verified against the public key", async () => {
    const k = keys("publisher");
    const a = await alta(["attest", "night-reading", "--key", k.key]);
    expect(a.code, a.err).toBe(EXIT.ok);
    expect(a.out).toMatch(/signed a publish attestation of night-reading@1\.0\.0 into .*night-reading-1\.0\.0\.publish\.intoto\.json/);
    expect(a.out + a.err).not.toContain(k.pem.split("\n")[1]);
    const env = JSON.parse(readFileSync(join(work, "night-reading-1.0.0.publish.intoto.json"), "utf8"));
    expect(env.payloadType).toBe("application/vnd.in-toto+json");
    const v = await alta(["verify", "night-reading", "--key", k.pub]);
    expect(v.code, v.err).toBe(EXIT.ok);
    expect(v.out).toMatch(/^verified: night-reading@1\.0\.0/);
    expect(v.out).toMatch(/publish attestation/);
    expect(v.out).toMatch(/risk: low/);
    expect(v.out).toMatch(/does not say they are harmless/);
    const j = await alta(["verify", "night-reading", "--key", k.pub, "--json"]);
    expect(JSON.parse(j.out)).toMatchObject({ schema: "alta.verify/1", ok: true, subject: "night-reading@1.0.0", type: "publish", risk: { level: "low" }, problems: [] });
    // The raw base64 form of the public key works too.
    writeFileSync(join(work, "publisher.raw"), k.raw + "\n");
    expect((await alta(["verify", "night-reading", "--key", "publisher.raw"])).code).toBe(EXIT.ok);
  });

  it("the archive of alta package verifies too, with the attestation next to it", async () => {
    const k = keys("publisher");
    expect((await alta(["attest", "night-reading", "--key", k.key])).code).toBe(EXIT.ok);
    const p = await alta(["package", "night-reading", "--out", "night-reading-1.0.0.alta.tar"]);
    expect(p.code, p.err).toBe(EXIT.ok);
    const v = await alta(["verify", "night-reading-1.0.0.alta.tar", "--key", k.pub]);
    expect(v.code, v.err).toBe(EXIT.ok);
  });

  it("one changed byte in any file fails with the digest message", async () => {
    const k = keys("publisher");
    expect((await alta(["attest", "night-reading", "--key", k.key])).code).toBe(EXIT.ok);
    const f = join(work, "night-reading", "chart.json");
    const original = readFileSync(f);
    const changed = Uint8Array.from(original);
    const at = changed.indexOf(0x20); // a space, so the JSON stays valid
    changed[at] = 0x09;
    writeFileSync(f, changed);
    try {
      const v = await alta(["verify", "night-reading", "--key", k.pub]);
      expect(v.code).toBe(EXIT.problems);
      expect(v.err).toMatch(/not verified: night-reading@1\.0\.0\n {2}digest mismatch: the files' digest is [0-9a-f]{64}, the attestation signed [0-9a-f]{64}/);
      // A new file counts too.
      writeFileSync(f, original);
      writeFileSync(join(work, "night-reading", "extra.md"), "x");
      expect((await alta(["verify", "night-reading", "--key", k.pub])).err).toMatch(/digest mismatch/);
    } finally { writeFileSync(f, original); rmSync(join(work, "night-reading", "extra.md"), { force: true }); }
    expect((await alta(["verify", "night-reading", "--key", k.pub])).code).toBe(EXIT.ok);
  });

  it("another key fails; no key is bad usage; no attestation says where it looked", async () => {
    const k = keys("publisher"), other = keys("other");
    expect((await alta(["attest", "night-reading", "--key", k.key])).code).toBe(EXIT.ok);
    const v = await alta(["verify", "night-reading", "--key", other.pub]);
    expect(v.code).toBe(EXIT.problems);
    expect(v.err).toMatch(/bad signature/);
    expect((await alta(["verify", "night-reading"])).code).toBe(EXIT.usage);
    expect((await alta(["verify", "night-reading", "--key", k.pub, "--repo", "x"])).code).toBe(EXIT.usage);
    expect((await alta(["verify", "night-reading", "--key", "nope.pub"])).code).toBe(EXIT.usage);
    const none = await alta(["verify", "night-reading", "--key", k.pub, "--attestation", "missing.json"]);
    expect(none.code).toBe(EXIT.problems);
    expect(none.err).toMatch(/no attestation found/);
  });

  it("the private key: from a file only (or ALTA_SIGNING_KEY_FILE), readable by its owner only", async () => {
    const k = keys("loose");
    chmodSync(k.key, 0o644);
    const r = await alta(["attest", "night-reading", "--key", k.key]);
    expect(r.code).toBe(EXIT.problems);
    expect(r.err).toMatch(/can be read by other users of this machine: run chmod 600/);
    chmodSync(k.key, 0o600);
    expect((await alta(["attest", "night-reading"])).code).toBe(EXIT.usage);
    process.env.ALTA_SIGNING_KEY_FILE = k.key;
    try { expect((await alta(["attest", "night-reading", "--out", "env.intoto.json"])).code).toBe(EXIT.ok); } finally { delete process.env.ALTA_SIGNING_KEY_FILE; }
    expect((await alta(["verify", "night-reading", "--key", k.pub, "--attestation", "env.intoto.json"])).code).toBe(EXIT.ok);
    writeFileSync(join(work, "notakey.key"), "hello", { mode: 0o600 });
    const bad = await alta(["attest", "night-reading", "--key", "notakey.key"]);
    expect(bad.code).toBe(EXIT.problems);
    expect(bad.err).not.toContain("hello");
  });

  it("a review attestation needs its audit and tier; verified as a review", async () => {
    const k = keys("maintainer");
    expect((await alta(["attest", "night-reading", "--key", k.key, "--type", "review"])).code).toBe(EXIT.usage);
    expect((await alta(["attest", "night-reading", "--key", k.key, "--type", "provenance"])).code).toBe(EXIT.usage);
    const r = await alta(["attest", "night-reading", "--key", k.key, "--type", "review", "--audit", "pass", "--tier", "verified", "--out", "review.json"]);
    expect(r.code, r.err).toBe(EXIT.ok);
    const v = await alta(["verify", "night-reading", "--key", k.pub, "--attestation", "review.json", "--json"]);
    expect(JSON.parse(v.out)).toMatchObject({ ok: true, type: "review", predicate: { tier: "verified", audit: { status: "pass" } } });
  });
});

describe("alta verify --repo: the keys of a repository added here", () => {
  function cacheRepo(publicKeys: { id: string; alg: "ed25519"; public: string; revoked?: string }[], repoKey?: string) {
    const home = process.env.ALTA_HOME!;
    mkdirSync(join(home, ".config", "alta"), { recursive: true });
    writeFileSync(join(home, ".config", "alta", "repos.json"), JSON.stringify({ schema: "alta.repos/0.1", repos: [{ name: "demo", url: "https://charts.example.org/index.json", added: "2026-12-05T00:00:00Z", ...(repoKey ? { key: { alg: "ed25519", public: repoKey } } : {}) }] }));
    const index = JSON.parse(readFileSync(join(ROOT, "examples", "charts-repo", "index.json"), "utf8"));
    index.publishers.someone.keys = publicKeys;
    mkdirSync(join(home, ".cache", "alta", "repos", "demo"), { recursive: true });
    writeFileSync(join(home, ".cache", "alta", "repos", "demo", "index.json"), JSON.stringify(index));
    return index;
  }

  it("the publisher's key from the cached index verifies, and names the publisher", async () => {
    const k = keys("someone");
    cacheRepo([{ id: "someone-2026", alg: "ed25519", public: k.raw }]);
    expect((await alta(["attest", "night-reading", "--key", k.key])).code).toBe(EXIT.ok);
    const v = await alta(["verify", "night-reading", "--repo", "demo"]);
    expect(v.code, v.err).toBe(EXIT.ok);
    expect(v.out).toMatch(/signed by someone-2026 \(Someone, publisher in demo\)/);
  });

  it("a signature by a key marked revoked in the index fails", async () => {
    const k = keys("someone");
    cacheRepo([{ id: "someone-2025", alg: "ed25519", public: k.raw, revoked: "2026-12-01" }]);
    expect((await alta(["attest", "night-reading", "--key", k.key])).code).toBe(EXIT.ok);
    const v = await alta(["verify", "night-reading", "--repo", "demo"]);
    expect(v.code).toBe(EXIT.problems);
    expect(v.err).toMatch(/signed by a revoked key: someone-2025 \(Someone, publisher in demo\), revoked on 2026-12-01/);
  });

  it("files that are not the version the index lists fail, even well signed", async () => {
    const k = keys("someone");
    cacheRepo([{ id: "someone-2026", alg: "ed25519", public: k.raw }]);
    writeFileSync(join(work, "night-reading", "NOTES.md"), "more");
    try {
      expect((await alta(["attest", "night-reading", "--key", k.key])).code).toBe(EXIT.ok);
      const v = await alta(["verify", "night-reading", "--repo", "demo"]);
      expect(v.code).toBe(EXIT.problems);
      expect(v.err).toMatch(/the index of demo lists night-reading@1\.0\.0 with the digest [0-9a-f]{64}, not [0-9a-f]{64}/);
    } finally { rmSync(join(work, "night-reading", "NOTES.md")); }
  });

  it("an unknown repository, or one with no key, is said so", async () => {
    expect((await alta(["verify", "night-reading", "--repo", "elsewhere"])).err).toMatch(/no repository named elsewhere/);
    cacheRepo([]);
    expect((await alta(["verify", "night-reading", "--repo", "demo"])).err).toMatch(/gives no key/);
  });
});

describe("alta repo sign, and alta verify on an index", () => {
  it("signs an index; verify checks index.json.sig; a changed index fails", async () => {
    const k = keys("repo");
    cpSync(join(ROOT, "examples", "charts-repo", "index.json"), join(work, "index.json"));
    const s = await alta(["repo", "sign", "index.json", "--key", k.key]);
    expect(s.code, s.err).toBe(EXIT.ok);
    expect(existsSync(join(work, "index.json.sig"))).toBe(true);
    expect((await alta(["verify", "index.json", "--key", k.pub])).code).toBe(EXIT.ok);
    writeFileSync(join(work, "index.json"), readFileSync(join(work, "index.json"), "utf8").replace("2026", "2027"));
    const v = await alta(["verify", "index.json", "--key", k.pub]);
    expect(v.code).toBe(EXIT.problems);
    expect(v.err).toMatch(/digest mismatch/);
    expect((await alta(["repo", "sign", "night-reading/chart.json", "--key", k.key])).code).toBe(EXIT.problems);
  });

  it("the committed fixture signature verifies against the committed fixture key", async () => {
    const fx = join(ROOT, "examples", "charts-repo");
    const v = await alta(["verify", join(fx, "index.json"), "--key", join(fx, "repo-key.pub")]);
    // After a rebuild of index.json, sign it again: node examples/charts-repo/sign-fixture.mjs
    expect(v.code, `${v.err}\nrun: node examples/charts-repo/sign-fixture.mjs`).toBe(EXIT.ok);
    expect(existsSync(join(fx, "repo-key.key"))).toBe(false);
  });
});
