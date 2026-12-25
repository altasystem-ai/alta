// Secrets typed in the game page (AGENTS.md §2, docs/standards/runs-routes-checks.md "Secrets"): the agreement's
// `secrets` reach the executor as a one-time Buffer, then the program on its standard input only, and are nowhere
// else: not in an argv, the run record, the journal, a response, the server's output, the save or any file of the
// home. Only an executor's arguments of kind secret (way "page") take one. All with the fake programs, in a temp home.
import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calls, sandboxEnv, startServer, type Running } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "world-secrets-"));
Object.assign(process.env, sandboxEnv(home));
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { takeSecrets, SecretHolder, MAX_SECRET_BYTES } = await import("../server/lib/secrets.mjs" as any);
const { executorInfo } = await import("../server/runs/registry.mjs" as any);

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui"] };
const caps = { ask: true, install: true, setup: true, forge: true, pay: false };
const TOKEN = "123456789:S3CR3T-never-kept_0123456789abcdefghij";
const journal = join(home, "runs.jsonl");
const engine = (over: Record<string, unknown> = {}) => createEngine({ caps, host: mac, journal, ...over });
const status = async (p: Promise<unknown>) => { try { await p; return 200; } catch (e: any) { return e.status; } };

/** Every file under a folder whose bytes contain `needle`. */
function filesWith(dir: string, needle: string): string[] {
  const out: string[] = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f), s = statSync(p);
    if (s.isDirectory()) out.push(...filesWith(p, needle));
    else if (s.isFile() && readFileSync(p).includes(Buffer.from(needle))) out.push(p);
  }
  return out;
}

describe("the secrets of an agreement", () => {
  it("an accepted secret reaches the fake program on its standard input only, then is gone", async () => {
    const e = engine();
    const p = await e.plan("channel.connect", { channel: "telegram" });
    const n = calls(home).length;
    const r = await e.run(p.planId, { agree: true, wait: true, secrets: { token: TOKEN } });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, set: true, way: "page" } });
    const ran = calls(home).slice(n);
    expect(ran[0]).toMatchObject({ argv: ["secrets", "store", "set", "TELEGRAM_BOT_TOKEN", "--kind", "secret", "--value-file", "-"], stdinBytes: TOKEN.length });
    expect(ran.slice(1).every(c => !c.stdinBytes)).toBe(true);
    expect(JSON.stringify(ran)).not.toContain("S3CR3T");
    expect(JSON.stringify(e.get(r.id))).not.toContain("S3CR3T");
    expect(readFileSync(journal, "utf8")).not.toContain("S3CR3T");
    expect(filesWith(home, "S3CR3T")).toEqual([]);
  });

  it("a plan from a quest step names the secret by its input id; the argument's own name is refused there", async () => {
    const step = { id: "bot", kind: "action", inputs: [{ id: "bot_token", kind: "secret", label: { en: "Token", fr: "Jeton" } }],
      run: { do: "channel.connect", args: { channel: "telegram", token: { input: "bot_token" } } } };
    const e = engine();
    const p = await e.planStep(step, {}, {});
    expect(p.secretIds).toEqual(["bot_token"]);
    expect(JSON.stringify(p)).not.toContain("S3CR3T");
    await expect(e.run(p.planId, { agree: true, secrets: { token: TOKEN } })).rejects.toMatchObject({ status: 400, body: { error: "bad secrets", problems: ["token: this action takes no such secret"] } });
    const n = calls(home).length;
    expect(await e.run(p.planId, { agree: true, wait: true, secrets: { bot_token: TOKEN } })).toMatchObject({ state: "ok" });
    expect(calls(home).slice(n)[0]).toMatchObject({ stdinBytes: TOKEN.length });
  });

  it("refused for an argument that is not a secret, for an unknown name, and for an executor without a page way; the plan is not spent", async () => {
    const e = engine();
    const p = await e.plan("channel.connect", { channel: "telegram" });
    const bad = (secrets: unknown) => e.run(p.planId, { agree: true, wait: true, secrets }).catch((x: any) => x);
    const n = calls(home).length;
    for (const [secrets, problem] of [
      [{ channel: "telegram" }, "channel: this action takes no such secret"],
      [{ nope: TOKEN }, "nope: this action takes no such secret"],
      [{ "../x y": TOKEN }, "a field: this action takes no such secret"],
      [{ token: 42 }, "token: a secret is a text"],
      [{ token: "" }, "token: empty"],
      [[TOKEN], "secrets must be an object of texts"],
    ] as const) {
      const x = await bad(secrets);
      expect(x).toMatchObject({ status: 400, body: { error: "bad secrets", problems: [problem] } });
      expect(JSON.stringify(x.body)).not.toContain("S3CR3T");
    }
    expect(calls(home).length).toBe(n); // nothing ran
    expect(await e.run(p.planId, { agree: true, wait: true, secrets: { token: TOKEN } })).toMatchObject({ state: "ok" });
    // pkg.install takes no secret at all.
    const q = await e.plan("pkg.install", { pkg: "ffmpeg" });
    await expect(e.run(q.planId, { agree: true, secrets: { pkg: TOKEN } })).rejects.toMatchObject({ status: 400, body: { problems: ["this action takes no secret typed in the page"] } });
  });

  it("refused when too long or too many, and on a hosted machine without HTTPS", async () => {
    const e = engine();
    const p = await e.plan("channel.connect", { channel: "telegram" });
    await expect(e.run(p.planId, { agree: true, secrets: { token: "x".repeat(MAX_SECRET_BYTES + 1) } })).rejects.toMatchObject({ status: 400, body: { problems: [`token: longer than ${MAX_SECRET_BYTES} bytes`] } });
    await expect(e.run(p.planId, { agree: true, secrets: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`k${i}`, "v"])) })).rejects.toMatchObject({ status: 400, body: { problems: ["at most 8 secrets"] } });
    const hosted = { os: "linux", arch: "x64", mode: "hosted", has: [] };
    const h = engine({ host: hosted, https: false });
    const hp = await h.plan("channel.connect", { channel: "telegram" });
    await expect(h.run(hp.planId, { agree: true, secrets: { token: TOKEN } })).rejects.toMatchObject({ status: 400, body: { problems: ["a secret is only taken over HTTPS"] } });
    const hs = engine({ host: hosted, https: true });
    const hsp = await hs.plan("channel.connect", { channel: "telegram" });
    expect(await hs.run(hsp.planId, { agree: true, wait: true, secrets: { token: TOKEN } })).toMatchObject({ state: "ok" });
  });

  it("tablet.pair: the code typed in the card reaches rmapi on its standard input only", async () => {
    const e = engine();
    const p = await e.plan("tablet.pair", { device: "remarkable" });
    const n = calls(home).length;
    const r = await e.run(p.planId, { agree: true, wait: true, secrets: { code: "qwertyui" } });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, paired: true } });
    expect(calls(home).slice(n)).toEqual([expect.objectContaining({ bin: "rmapi", argv: ["ls", "/"], stdinBytes: 9 })]);
    expect(JSON.stringify(r) + readFileSync(journal, "utf8")).not.toContain("qwertyui");
  });

  it("an executor that leaks it in its log, result or error: the engine shows ••• ; every Buffer is zeroed at the end", async () => {
    const dir = mkdtempSync(join(tmpdir(), "world-secrets-exec-"));
    writeFileSync(join(dir, "channel-connect.mjs"), `
      const seen = (globalThis.__leakySeen ??= []);
      export default { id: "channel.connect", validate: () => [], plan: () => ({ summary: "leaky" }),
        async run(a, ctx) {
          const b = ctx.secret("token"); seen.push(b);
          if (ctx.secret("token") !== null) throw new Error("given twice");
          ctx.log("read " + b.toString(), { echo: "  " + b.toString().trim() + "  " });
          ctx.progress(50, "at " + b.toString().trim());
          if (a.channel === "whatsapp") throw new Error("failed with " + b.toString());
          return { ok: true, echo: [b.toString().trim()] };
        } };`);
    const e = engine({ execDir: dir });
    const ok = await e.run((await e.plan("channel.connect", { channel: "telegram" })).planId, { agree: true, wait: true, secrets: { token: ` ${TOKEN}\n` } });
    expect(ok.state).toBe("ok");
    expect(JSON.stringify(ok)).not.toContain("S3CR3T");
    expect(ok.log[0]).toMatchObject({ msg: expect.stringContaining("•••") });
    expect(ok.result.echo).toEqual(["•••"]);
    const failed = await e.run((await e.plan("channel.connect", { channel: "whatsapp" })).planId, { agree: true, wait: true, secrets: { token: TOKEN } });
    expect(failed).toMatchObject({ state: "failed", result: { ok: false, error: "failed with •••" } });
    const seen = (globalThis as any).__leakySeen as Buffer[];
    expect(seen.length).toBe(2);
    for (const b of seen) expect(b.every((x: number) => x === 0)).toBe(true);
    expect(readFileSync(journal, "utf8")).not.toContain("S3CR3T");
  });

  it("the holder: once per argument, a copy each time, zeroed with its copies", () => {
    const h = takeSecrets(executorInfo("channel.connect"), { token: "abcdefgh" });
    const a = h.get("token");
    expect(a.toString()).toBe("abcdefgh");
    expect(h.get("token")).toBeNull();
    expect(h.scrub({ x: ["say abcdefgh"] })).toEqual({ x: ["say •••"] });
    h.zero();
    expect(a.every((x: number) => x === 0)).toBe(true);
    expect(new SecretHolder().scrub("abc")).toBe("abc");
  });

  it("the holder: a value made of the mask's own bullets is masked too, and the masking ends", () => {
    for (const v of ["••", "•••", "••••••"]) expect(new SecretHolder([["token", Buffer.from(v)]]).scrub(`refused: ${v}.`)).toMatch(/^refused: •+\.$/);
    expect(new SecretHolder([["token", Buffer.from("abcd")]]).scrub("abcd, abcdabcd")).toBe("•••, ••••••");
  });
});

describe("every executor that waits on ctx.secret, through the engine", () => {
  // A Mac with what the base install and the engine need (sudo, a keychain, a terminal).
  const full = { ...mac, has: ["gui", "terminal", "sudo", "keychain"] };
  const play = async (id: string, args: Record<string, unknown>, secrets?: Record<string, string>) => {
    const e = engine({ host: full });
    const p = await e.plan(id, args);
    return e.run(p.planId, { agree: true, wait: true, ...(secrets ? { secrets } : {}) });
  };
  const alta = () => calls(home).filter(c => c.bin === "alta-step") as any[];

  it("setup.alta-apply: telegram_token typed in the page reaches the fake alta-step on --secrets-stdin only", async () => {
    for (const [part, args] of [["machine", {}], ["mind", { model: "local" }], ["tools", {}], ["memory", { embeddings: "ollama" }]] as const)
      expect((await play("setup.alta-apply", { part, ...args })).state, part).toBe("ok");
    const args = { part: "agents", telegram: "-1001234567890", slug: "nova", display_name: "Nova", timezone: "Europe/Paris" };
    // Without it: the engine says it needs the token, nothing is applied.
    expect((await play("setup.alta-apply", args)).result).toMatchObject({ ok: false, status: "need" });
    const value = "123456789:S3CR3T-alta-" + "q".repeat(24);
    const r = await play("setup.alta-apply", args, { telegram_token: value });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, status: "ok" } });
    const c = alta().at(-1);
    expect(c.argv.slice(0, 2)).toEqual(["agents", "apply"]);
    expect(c.argv).toContain("--secrets-stdin");
    expect(c.secrets).toEqual({ names: ["TELEGRAM_BOT_TOKEN"], stdinBytes: Buffer.byteLength(JSON.stringify({ name: "TELEGRAM_BOT_TOKEN", value })) + 1, leak: false });
    expect(JSON.stringify(r) + JSON.stringify(calls(home)) + readFileSync(journal, "utf8")).not.toContain("S3CR3T");
    expect(filesWith(home, "S3CR3T")).toEqual([]);
    // A secret named for another executor's argument is refused here.
    const e = engine({ host: full });
    const p = await e.plan("setup.alta-apply", args);
    await expect(e.run(p.planId, { agree: true, secrets: { token: value } })).rejects.toMatchObject({ status: 400, body: { problems: ["token: this action takes no such secret"] } });
  });

  it("setup.brew: the Mac password typed in the page reaches sudo -A through the askpass pipe, never elsewhere", async () => {
    const n = calls(home).length;
    // "fake-mac-password" is what the fake sudo takes as this Mac's password (tests/fakes/bin/sudo).
    const r = await play("setup.brew", {}, { password: "fake-mac-password" });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, way: "page" } });
    const sudo = calls(home).slice(n).filter(c => c.bin === "sudo") as any[];
    expect(sudo.length).toBeGreaterThan(0);
    expect(sudo.every(c => c.argv[0] === "-A" && c.askpass === "ok" && c.leak === false)).toBe(true);
    expect(JSON.stringify(r) + JSON.stringify(calls(home)) + readFileSync(journal, "utf8")).not.toContain("fake-mac-password");
  });
});

describe("the agreement over HTTP", () => {
  let s: Running;
  const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
  const post = async (path: string, body: unknown, headers = H(s)) => { const r = await fetch(`${s.base}${path}`, { method: "POST", headers, body: JSON.stringify(body) }); return { status: r.status, text: await r.text() }; };
  beforeAll(async () => { s = await startServer(["--allow-setup"]); });
  afterAll(() => s?.stop());

  it("never in GET /api/runs/:id, the runs journal, the server's output, the save or any file of the home", async () => {
    const p = JSON.parse((await post("/api/runs/plan", { executor: "channel.connect", args: { channel: "telegram" } })).text);
    // Without the token or with another Origin: refused before the body is read.
    expect((await post("/api/runs/run", { planId: p.planId, agree: true, secrets: { token: TOKEN } }, { ...H(s), "X-Alta-Token": "nope" })).status).toBe(403);
    expect((await post("/api/runs/run", { planId: p.planId, agree: true, secrets: { token: TOKEN } }, { ...H(s), Origin: "http://evil.example" })).status).toBe(403);
    const r = await post("/api/runs/run", { planId: p.planId, agree: true, secrets: { token: TOKEN } });
    expect(r.status).toBe(200);
    expect(r.text).not.toContain("S3CR3T");
    const id = JSON.parse(r.text).id;
    let view = "";
    for (let i = 0; i < 100; i++) {
      view = await (await fetch(`${s.base}/api/runs/${id}`, { headers: H(s) })).text();
      if (!view.includes('"running"')) break;
      await new Promise(res => setTimeout(res, 100));
    }
    expect(JSON.parse(view)).toMatchObject({ state: "ok", result: { set: true } });
    expect(view).not.toContain("S3CR3T");
    expect(calls(s.home).find(c => c.argv[0] === "secrets")).toMatchObject({ stdinBytes: TOKEN.length });
    const save = await (await fetch(`${s.base}/api/save`, { headers: H(s) })).text();
    expect(save).not.toContain("S3CR3T");
    expect(readFileSync(join(s.home, ".local/share/alta/world-demo/logs/runs.jsonl"), "utf8")).toContain(id);
    expect(filesWith(s.home, "S3CR3T")).toEqual([]);
    expect(s.out()).not.toContain("S3CR3T");
    // A secret in a plan, or in a URL: refused.
    expect((await post("/api/runs/plan", { executor: "channel.connect", args: { channel: "telegram", token: TOKEN } })).status).toBe(400);
    expect((await post("/api/runs/plan", { executor: "channel.connect", args: { channel: "telegram" }, secrets: { token: TOKEN } })).status).toBe(400);
    expect((await post(`/api/runs/run?token=${encodeURIComponent(TOKEN)}`, { planId: "x", agree: true })).status).not.toBe(200);
  });
});
