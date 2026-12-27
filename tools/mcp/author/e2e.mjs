#!/usr/bin/env node
// End-to-end proof of lot K2: drives the author MCP server over stdio exactly like a client (Claude Code) does, and
// creates a valid quest pack and a valid onboarding variant (axis "agent") through the tools alone, then checks and
// packs them (dry run). The server runs under Node's permission model: no network, no child process, writes only in
// a fresh temporary root. Prints a short transcript; exits 1 on any failure.
//
//   node tools/mcp/author/e2e.mjs [--keep] [--modern]
//     --keep     leave the temporary root (its path is printed)
//     --modern   speak protocol 2026-07-28 (per-request _meta) instead of the initialize handshake
import { spawn } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "..", "..", "..");
const BIN = join(HERE, "bin", "alta-mcp-author.mjs");

/** A minimal MCP client over a child's stdio (newline-delimited JSON-RPC). */
export class StdioClient {
  constructor(child, { modern = false } = {}) {
    this.child = child; this.modern = modern; this.next = 1; this.waiting = new Map(); this.buf = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", chunk => {
      this.buf += chunk;
      let i;
      while ((i = this.buf.indexOf("\n")) >= 0) {
        const line = this.buf.slice(0, i); this.buf = this.buf.slice(i + 1);
        if (!line.trim()) continue;
        const msg = JSON.parse(line); // anything that is not JSON on stdout breaks the transport: let it throw
        const w = this.waiting.get(msg.id);
        if (w) { this.waiting.delete(msg.id); w(msg); }
      }
    });
  }
  request(method, params = {}) {
    const id = this.next++;
    const p = { ...params };
    if (this.modern) p._meta = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {}, "io.modelcontextprotocol/clientInfo": { name: "alta-e2e", version: "1" } };
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`timeout on ${method}`)), 30000);
      this.waiting.set(id, msg => { clearTimeout(t); resolve(msg); });
      this.child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params: p }) + "\n");
    });
  }
  notify(method, params = {}) { this.child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n"); }
  async open() {
    if (this.modern) {
      const d = await this.request("server/discover");
      if (d.error) throw new Error(`discover: ${d.error.message}`);
      return d.result;
    }
    const r = await this.request("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "alta-e2e", version: "1" } });
    if (r.error) throw new Error(`initialize: ${r.error.message}`);
    this.notify("notifications/initialized");
    return r.result;
  }
  async call(name, args = {}) {
    const r = await this.request("tools/call", { name, arguments: args });
    if (r.error) throw new Error(`${name}: protocol error ${r.error.code} ${r.error.message}`);
    return r.result;
  }
  close() { this.child.stdin.end(); }
}

/** Starts the server on a root, hardened by Node's permission model when this Node has it. */
export async function startServer(root, { env = {}, hardened = true } = {}) {
  // Build first, outside the sandbox (the build writes tools/mcp/author/dist).
  const { buildAuthor } = await import(join(HERE, "build.mjs"));
  await buildAuthor();
  const flags = hardened && process.allowedNodeEnvironmentFlags.has("--permission")
    ? ["--permission", `--allow-fs-read=${REPO}`, `--allow-fs-read=${root}`, `--allow-fs-write=${root}`]
    : [];
  const child = spawn(process.execPath, [...flags, BIN, "--root", root], {
    cwd: root, stdio: ["pipe", "pipe", "pipe"],
    env: { PATH: process.env.PATH, ALTA_ROOT: REPO, ...env },
  });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", s => { stderr += s; });
  return { child, flags, stderr: () => stderr };
}

async function main() {
  const keep = process.argv.includes("--keep");
  const modern = process.argv.includes("--modern");
  const root = realpathSync(mkdtempSync(join(tmpdir(), "alta-mcp-e2e-")));
  const log = s => process.stdout.write(s + "\n");
  const { child, flags, stderr } = await startServer(root);
  const c = new StdioClient(child, { modern });
  let failed = false;
  const expect = (ok, what) => { log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) failed = true; };
  try {
    const hello = await c.open();
    log(`server: ${modern ? `discover, versions ${hello.supportedVersions.join(", ")}` : `initialize, protocol ${hello.protocolVersion}, ${hello.serverInfo.name} ${hello.serverInfo.version}`}`);
    log(`sandbox: ${flags.length ? "node --permission (no network, no child process, writes in the root only)" : "none (this Node has no permission model)"}`);
    log(`root: ${root}`);
    const tools = (await c.request("tools/list")).result.tools.map(t => t.name);
    log(`tools: ${tools.join(", ")}`);

    const genres = await c.call("world_genres");
    expect(genres.structuredContent.genres.some(g => g.genre === "quest-pack") && genres.structuredContent.genres.some(g => g.genre === "onboarding"), "world_genres lists quest-pack and onboarding");
    const guide = await c.call("docs", { name: "site/guides/onboarding/variant" });
    expect(!guide.isError && guide.structuredContent.text.includes("alta.onboarding"), "docs reads the onboarding guide");

    // 1. The quest pack: skeleton, then the author's own texts, then check.
    const qp = await c.call("world_scaffold", { genre: "quest-pack", id: "night-watch", dir: "night-watch" });
    expect(!qp.isError && qp.structuredContent.check.ok, `world_scaffold quest-pack -> ${qp.structuredContent.files?.join(", ")}`);
    const quests = JSON.parse((await c.call("read", { path: "night-watch/quests.json" })).structuredContent.text);
    const q = quests.quests[0];
    q.title = { en: "Night watch: keep the lights low", fr: "Veille de nuit : garder les lumières basses" };
    q.summary = { en: "Set a quiet evening for your machine.", fr: "Prépare une soirée calme pour ta machine." };
    const w1 = await c.call("write", { path: "night-watch/quests.json", content: JSON.stringify(quests, null, 2) + "\n", overwrite: true });
    expect(!w1.isError, "write quests.json with new texts (checked on write)");

    // 2. The onboarding variant for the axis "agent", which hands over to the new pack's first quest.
    const ob = await c.call("world_scaffold", { genre: "onboarding", id: "night-watch", dir: "night-watch", axis: "agent" });
    expect(!ob.isError && ob.structuredContent.files?.[0] === "night-watch/onboarding.agent.json", `world_scaffold onboarding (axis agent) -> ${ob.structuredContent.files?.join(", ")}`);
    const guideDoc = JSON.parse((await c.call("read", { path: "night-watch/onboarding.agent.json" })).structuredContent.text);
    guideDoc.beats[0].say = [
      { en: "Hi. I'm your agent, and I already run.", fr: "Salut. Je suis ton agent, et je tourne déjà." },
      { en: "Tonight we keep watch together.", fr: "Ce soir, on veille ensemble." },
    ];
    const last = guideDoc.beats[guideDoc.beats.length - 1];
    last.track = q.uid;
    const w2 = await c.call("write", { path: "night-watch/onboarding.agent.json", content: JSON.stringify(guideDoc, null, 2) + "\n", overwrite: true });
    expect(!w2.isError, `write onboarding.agent.json (tracks ${q.uid})`);

    // 3. A mistake on purpose: the check names the field, the rule and the guide.
    const bad = structuredClone(guideDoc);
    bad.beats[bad.beats.length - 1].track = "core.no-such-quest";
    const w3 = await c.call("write", { path: "night-watch/onboarding.agent.json", content: JSON.stringify(bad, null, 2) + "\n", overwrite: true });
    const p = w3.structuredContent.check?.files?.find(f => f.path.endsWith("onboarding.agent.json"))?.problems?.[0];
    expect(w3.isError && p && p.field && p.guide, `a wrong quest reference is explained: ${p ? `${p.field}: ${p.message} [${p.rule}] (${p.guide})` : "no problem reported"}`);
    await c.call("write", { path: "night-watch/onboarding.agent.json", content: JSON.stringify(guideDoc, null, 2) + "\n", overwrite: true });

    // 4. Check the folder, then pack it (dry run).
    const chk = await c.call("check", { path: "night-watch", strict: true });
    for (const f of chk.structuredContent.files) log(`     ${f.ok ? "ok  " : "FAIL"} ${f.path} (${f.kind})`);
    expect(chk.structuredContent.ok && chk.structuredContent.files.length === 2, "check night-watch (strict): quest pack and onboarding variant valid");
    const pk = await c.call("pack", { dir: "night-watch" });
    expect(!pk.isError && /^sha256:|^[0-9a-f]{64}$/.test(pk.structuredContent.tree), `pack (dry run): ${pk.structuredContent.files?.length} files, tree ${pk.structuredContent.tree}`);

    // 5. The root holds: nothing leaves it.
    const out1 = await c.call("write", { path: "../escape.json", content: "{}" });
    const out2 = await c.call("write", { path: "/tmp/escape.json", content: "{}" });
    expect(out1.isError && out2.isError, `writing outside the root is refused ("${out1.content[0].text}")`);
  } catch (e) {
    failed = true;
    log(`FAIL ${e.message}`);
    log(stderr());
  } finally {
    c.close();
    await new Promise(r => child.on("close", r));
    if (keep) log(`kept: ${root}`); else rmSync(root, { recursive: true, force: true });
  }
  log(failed ? "e2e: FAILED" : "e2e: quest pack and onboarding variant created and valid, through the MCP only");
  process.exitCode = failed ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
