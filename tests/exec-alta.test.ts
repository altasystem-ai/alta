// The Alta install played by the game, with the fakes of tests/fakes (alta-step, alta-google, alta-backup, alta-prefs,
// rmapi, gbrain, install-alta-os.sh): the executors setup.alta-*, workflow.install, connector.connect, prefs.set,
// backup.*, tablet.pair, memory.import and the base; the checks account, backup and part; the need → field mapping;
// the answers file (0600, never a secret, gone after); secrets on standard input only.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkGame, type Game } from "../core/quests/standard";
import { phasePercent } from "../core/runs/card";
import { executorPhases } from "../core/runs/executors";
import { ALTA_PART_PHASES, BASE_PHASES } from "../core/runs/phases";
import { explain } from "../packages/sdk/src/explain";
// The game's kinds and rules (World's entry registers them).
import "../packages/sdk/src/world/index";
import { ruleInfo } from "../packages/sdk/src/rules";
import { calls, sandboxEnv } from "./helpers/server";

// In-process modules read their environment when loaded: the sandbox comes first.
const home = mkdtempSync(join(tmpdir(), "world-alta-"));
Object.assign(process.env, sandboxEnv(home), { ALTA_BUSY_POLL_MS: "50", ALTA_BUSY_WAIT_MS: "8000" });
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const account = await import("../server/checks/account.mjs" as any);
const { NO_CLIENT } = await import("../server/exec/connector-connect.mjs" as any);
const backupCheck = await import("../server/checks/backup.mjs" as any);
const { localDiskYaml } = await import("../server/exec/backup.mjs" as any);
const setupAlta = (await import("../server/exec/setup-alta.mjs" as any)).default;
const { view: viewOf } = await import("../server/exec/setup-alta.mjs" as any);
const { mapNeed, NEEDS } = await import("../server/exec/alta.mjs" as any);
const tablet = (await import("../server/exec/tablet-pair.mjs" as any)).default;
const { cleanLine } = await import("../server/exec/proc.mjs" as any);
const baseBrew = (await import("../server/exec/setup-brew.mjs" as any)).default;

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "keychain", "audio", "sudo"] };
const caps = { ask: true, install: true, setup: true, forge: false, pay: false };
const journal = join(home, "runs.jsonl");
const engine = createEngine({ caps, host: mac, journal });
const play = async (id: string, args: Record<string, unknown>) => {
  const p = await engine.plan(id, args);
  const r = await engine.run(p.planId, { agree: true, wait: true });
  return { card: p.card, run: r };
};
const check = (c: Record<string, unknown>) => runCheck(c, { home });
const altaCalls = () => calls(home).filter(c => c.bin === "alta-step") as any[];

describe("the whole install, part by part, from a virgin machine", () => {
  it("a part needs the ones before it: the card of mind is blocked, and nothing was applied", async () => {
    expect((await check({ type: "part", id: "machine" })).status).toBe("fail");
    const p = await engine.plan("setup.alta-apply", { part: "mind", model: "local" });
    expect(p.card.blocked.en).toContain("machine");
    expect(p.card.missing).toEqual(["machine"]);
    expect(p.card.command).toBe("alta-step mind apply --json --model local");
    // plan only read: no apply ran
    expect(altaCalls().every(c => c.argv[1] !== "apply")).toBe(true);
  });

  it("machine: the card is the part's plan in words, the run streams the engine's report, the proof passes", async () => {
    const lines: string[] = [], seen: [string, number][] = [];
    const p = await engine.plan("setup.alta-apply", { part: "machine" });
    // The bound runtime's name in the phase about it (the sandbox world's runtime: the default one).
    expect(p.card.phases).toEqual(executorPhases("setup.alta-apply", { part: "machine" }, undefined, "openclaw"));
    expect(p.card.phases.find((x: any) => x.id === "runtime").title).toEqual({ en: "OpenClaw", fr: "OpenClaw" });
    expect(p.card.title).toEqual({ en: "Prepare the machine", fr: "Préparer la machine" });
    expect(p.card.status).toBe("diff");
    expect(p.card.counts.todo).toBeGreaterThan(5);
    expect(p.card.steps.find((s: any) => s.where.startsWith("R6"))).toMatchObject({ kind: "DIFF" });
    // The packages, the apps and the OpenClaw app wait for the first agent: they are the part tools.
    expect(p.card.steps.some((s: any) => /^(H[34]|R5)/.test(s.where))).toBe(false);
    expect(p.card.body.fr).toMatch(/chose\(s\) à faire/);
    // the executor itself, to see its progress
    const r = await setupAlta.byId["setup.alta-apply"].run({ part: "machine" }, { log: (l: string) => lines.push(l), progress: (phase: string, within = 0) => seen.push([phase, within]) });
    expect(r).toMatchObject({ ok: true, status: "ok", part: "machine" });
    expect(lines.some(l => /^OK\s+R6/.test(l))).toBe(true);
    // Every phase of the part, in its order, named by the engine's sub-steps; the percent never goes back.
    expect([...new Set(seen.map(([ph]) => ph))]).toEqual(ALTA_PART_PHASES.machine.map(x => x.id));
    const pct = seen.map(([ph, w]) => phasePercent(ALTA_PART_PHASES.machine, ph, w)!);
    expect(pct.every((n, i, a) => i === 0 || n >= a[i - 1])).toBe(true);
    expect((await check({ type: "part", id: "machine" })).status).toBe("pass");
  });

  it("a part that fails: the result carries every FAIL line of the engine (what blocked), in its own words", async () => {
    process.env.FAKE_ALTA_STEP_FAIL = "machine";
    try {
      const { run } = await play("setup.alta-apply", { part: "machine" });
      expect(run.state).toBe("failed");
      expect(run.result.fails).toHaveLength(2);
      expect(run.result.fails[0]).toMatchObject({ kind: "FAIL", where: "R6 openclaw", text: expect.stringMatching(/failed \(FAKE_ALTA_STEP_FAIL\)/) });
      expect(run.log.some((l: any) => /^FAIL\s+R6/.test(l.msg))).toBe(true);
      // Kept once the run is forgotten: the journal has the same lines.
      const end = readFileSync(journal, "utf8").trim().split("\n").map(l => JSON.parse(l)).at(-1);
      expect(end).toMatchObject({ event: "end", state: "failed", executor: "setup.alta-apply", fails: run.result.fails.map((f: any) => `${f.where}: ${f.text}`.slice(0, 300)) });
    } finally { delete process.env.FAKE_ALTA_STEP_FAIL; }
  });

  it("an engine that could not work: the card and the result say why, never only that it did not answer", () => {
    const why = "alta-bootstrap exited 2 without its JSON report: FAIL alta-bootstrap needs Python 3.11+ (tomllib)";
    const v = viewOf({ schema: "alta.step/1", status: "engine", exit: 2, steps: [{ kind: "FAIL", where: "mind", text: why }] }, { part: "mind" });
    expect(v.error).toBe(why);
    expect(viewOf({ schema: "alta.step/1", status: "diff", exit: 0, steps: [{ kind: "FAIL", where: "R5", text: "x" }] }, { part: "machine" }).error).toBeUndefined();
  });

  it("a plan that already holds FAIL lines: the card says how many would fail and which, in both languages", async () => {
    const { failLead } = await import("../server/exec/setup-alta.mjs");
    expect(failLead({ status: "diff", fails: [] })).toBeUndefined();
    expect(failLead({ status: "fail", fails: [] })).toBeUndefined();
    const one = failLead({ status: "fail", fails: [{ kind: "FAIL", where: "operator 3 entry", text: "live entry differs from the chart" }] });
    expect(one.en).toBe("As this machine stands, one line of this step would fail: operator 3 entry: live entry differs from the chart.");
    expect(one.fr).toBe("Dans l'état actuel de cette machine, une ligne de cette étape échouerait : operator 3 entry: live entry differs from the chart.");
    const six = failLead({ status: "fail", fails: [1, 2, 3, 4, 5, 6].map(i => ({ kind: "FAIL", where: `a ${i}`, text: "x" })) });
    expect(six.en).toBe("As this machine stands, 6 lines of this step would fail: a 1: x; a 2: x; a 3: x; a 4: x; and 2 more.");
    expect(six.fr).toBe("Dans l'état actuel de cette machine, 6 lignes de cette étape échoueraient : a 1: x; a 2: x; a 3: x; a 4: x ; et 2 de plus.");
  });

  it("the card's short list: what the part installs, a few words each, what is already there ticked; chips", async () => {
    const p = await engine.plan("setup.alta-apply", { part: "machine" });
    expect(p.card.items.map((i: any) => i.name.en ?? i.name)).toEqual(["OpenClaw", "Power settings", "Alta's folders and commands"]);
    expect(p.card.items.every((i: any) => i.what.en && i.what.fr)).toBe(true);
    expect(p.card.duration).toEqual({ en: "1 to 5 min", fr: "1 à 5 min" });
    expect(p.card.size.fr).toMatch(/Mo/);
    const tools = await engine.plan("setup.alta-apply", { part: "tools" });
    expect(tools.card.items.map((i: any) => i.name.en ?? i.name)).toEqual(["Command line tools", "Google Chrome, Obsidian, Tailscale", "The OpenClaw app"]);
  });

  it("mind without a model: the need becomes a choice field; with claude not signed in: the sign-in step", async () => {
    const p = await engine.plan("setup.alta-apply", { part: "mind" });
    expect(p.card.status).toBe("need");
    expect(p.card.needs[0]).toMatchObject({ key: "model", arg: "model", input: { id: "model", kind: "choice" } });
    const { run } = await play("setup.alta-apply", { part: "mind", model: "claude" });
    expect(run.state).toBe("failed");
    expect(run.result.needs[0]).toMatchObject({ key: "claude_signin", then: { do: "llm.signin", args: { mind: "claude" } } });
    expect(run.result.words.en).toMatch(/answers are missing/);
  });

  it("mind with a model of this machine too slow: said not suited to it, and what a person can choose", async () => {
    const { stopReason } = await import("../packages/ui-core/src/index");
    const slow = join(home, ".fake-local-slow");
    writeFileSync(slow, "");
    try {
      const { run } = await play("setup.alta-apply", { part: "mind", model: "local" });
      expect(run.state).toBe("failed");
      expect(run.result.needs.map((n: any) => n.key)).toEqual(["local_slow"]);
      expect(stopReason(run, "en")).toEqual({ why: expect.stringContaining("not suited to this AI"), person: true, settle: [
        { need: "mind", label: { en: "Choose another AI", fr: "Choisir une autre IA" } }, { args: { slow: "keep" }, label: { en: "Keep this AI", fr: "Garder cette IA" } }] });
      expect(stopReason(run, "fr").why).toMatch(/ne convient pas à cette IA/);
      expect((await play("setup.alta-apply", { part: "mind", model: "local", slow: "keep" })).run.state).toBe("ok");
      await expect(engine.plan("setup.alta-apply", { part: "mind", model: "claude", slow: "keep" })).rejects.toMatchObject({ status: 400 });
    } finally { rmSync(slow); }
  });

  it("mind with Claude signed in and its account refused: the reason is said, for a person to settle, no sign-in again", async () => {
    const { stopReason } = await import("../packages/ui-core/src/index");
    const files = [".fake-claude-login", ".fake-claude-refused"].map(f => join(home, f)), had = files.map(f => existsSync(f));
    files.forEach(f => writeFileSync(f, ""));
    try {
      const { run } = await play("setup.alta-apply", { part: "mind", model: "claude" });
      expect(run.state).toBe("failed");
      expect(run.result.needs.map((n: any) => n.key)).toEqual(["claude_refused"]);
      expect(run.result.needs[0].then).toBeUndefined();
      expect(stopReason(run, "en")).toEqual({ why: expect.stringContaining("claude.ai/settings/billing"), person: true, signin: "claude" });
      expect(stopReason(run, "fr").why).toMatch(/paiement en retard/);
    } finally { files.forEach((f, i) => { if (!had[i]) rmSync(f); }); }
    expect(stopReason({ result: { needs: [{ key: "new", question: "asked by the engine" }] } } as any, "en")).toEqual({ why: "asked by the engine", person: false });
    expect(stopReason({ result: {} } as any, "en")).toEqual({ person: false });
  });

  it("mind, tools, memory: applied with their choices", async () => {
    expect((await play("setup.alta-apply", { part: "mind", model: "local" })).run.state).toBe("ok");
    expect((await play("setup.alta-apply", { part: "tools" })).run.state).toBe("ok");
    expect((await play("setup.alta-apply", { part: "memory", embeddings: "ollama" })).run.state).toBe("ok");
    expect((await check({ type: "part", id: "memory" })).status).toBe("pass");
  });

  it("agents: the slug is asked, then given as an answer in a 0600 file that is gone after; Telegram skipped", async () => {
    const first = await play("setup.alta-apply", { part: "agents", channel: "none" });
    expect(first.run.state).toBe("failed");
    expect(first.run.result.needs.map((n: any) => n.key)).toEqual(["slug"]);
    expect(first.run.result.needs[0].input).toMatchObject({ id: "slug", kind: "text", pattern: "^[a-z][a-z0-9]{0,31}$" });
    const { run } = await play("setup.alta-apply", { part: "agents", channel: "none", slug: "nova", display_name: "Nova", timezone: "Europe/Paris" });
    expect(run.state).toBe("ok");
    const c = altaCalls().filter(x => x.argv[0] === "agents" && x.argv[1] === "apply" && x.answers).at(-1);
    expect(c.answers).toEqual({ mode: "600", keys: ["display_name", "slug", "timezone"] });
    const file = c.argv[c.argv.indexOf("--answers") + 1];
    expect(existsSync(file)).toBe(false);
    expect(existsSync(join(file, ".."))).toBe(false);
    expect(c.argv).not.toContain("nova");
  });

  it("agents on Telegram with no group yet: nothing waits for one, nothing is asked, and no line of the plan would fail", async () => {
    const p = await engine.plan("setup.alta-apply", { part: "agents", channel: "telegram" });
    const o7 = p.card.steps.find((s: any) => /^O7/.test(s.where));
    expect(o7.kind).toBe("SKIP");
    expect(JSON.stringify(p.card)).not.toMatch(/hello/i);
    expect(p.card.secret).toBeUndefined();
  });

  it("agents with a Telegram group: the bot token is a password field of the card, then reaches the engine on stdin only", async () => {
    const n = mapNeed({ key: "telegram_bot_token", question: "the Telegram bot token for this one run" });
    expect(n).toMatchObject({ known: true, secret: true, arg: "telegram_token", input: { id: "telegram-token", kind: "secret" } });
    expect(n.input.label.fr).toMatch(/jeton/);
    // the card of apply: the need, and the secret field (the plan itself never gets the value)
    const p = await engine.plan("setup.alta-apply", { part: "agents", telegram: "-1001234567890" });
    expect(p.card.needs).toEqual([]);   // the engine asks it only at apply; its plan shows the topics to create
    expect(p.card.secret).toEqual({ input: "telegram_token", inputs: ["telegram_token"], via: "stdin" });
    expect(altaCalls().at(-1).argv).not.toContain("--secrets-stdin");
    // without the token: a need, nothing applied
    const none = await setupAlta.byId["setup.alta-apply"].run({ part: "agents", telegram: "-1001234567890" }, {});
    expect(none).toMatchObject({ ok: false, status: "need" });
    // with it: on standard input, as one JSON line, zeroed after; in no argv, env, journal, answers file or result
    const token = Buffer.from("  123456789:AAgame-test-" + "q".repeat(24) + "\n");
    const logs: string[] = [];
    const r = await setupAlta.byId["setup.alta-apply"].run({ part: "agents", telegram: "-1001234567890" },
      { log: (l: string) => logs.push(l), secret: (id: string) => (id === "telegram_token" ? token : null) });
    expect(r).toMatchObject({ ok: true, status: "ok" });
    expect(token.every(b => b === 0)).toBe(true);
    const c = altaCalls().at(-1);
    expect(c.argv).toContain("--secrets-stdin");
    expect(c.secrets).toEqual({ names: ["TELEGRAM_BOT_TOKEN"], stdinBytes: Buffer.byteLength(JSON.stringify({ name: "TELEGRAM_BOT_TOKEN", value: "123456789:AAgame-test-" + "q".repeat(24) })) + 1, leak: false });
    expect(JSON.stringify(calls(home)) + logs.join("\n") + JSON.stringify(r)).not.toContain("AAgame-test-");
  });

  it("memory with a cloud embeddings provider: no secret on its card; without the key, the need is the provider's sign-in", async () => {
    const p = await engine.plan("setup.alta-apply", { part: "memory", embeddings: "voyage" });
    expect(p.card.needs).toEqual([expect.objectContaining({ key: "voyage_key", then: { do: "signin.cli", args: { tool: "voyage", flow: "secret" } } })]);
    expect(p.card.secret).toBeUndefined();
    // the card says the memory is indexed again, and with a cloud provider that it costs money
    expect(p.card.body.en).toMatch(/the whole memory is indexed again\. With Voyage AI, the text of its pages goes to Voyage AI and the indexing costs money/);
    expect(p.card.body.fr).toMatch(/toute la mémoire est indexée à nouveau\. Avec Voyage AI, .* coûte de l'argent/);
    expect(altaCalls().at(-1).argv).toEqual(expect.arrayContaining(["--embeddings", "voyage"]));
    // the key set by the sign-in tool (the fake alta-memory-key's file): the part runs, and its marker keeps the provider
    mkdirSync(join(home, ".gbrain"), { recursive: true });
    writeFileSync(join(home, ".gbrain", "config.json"), JSON.stringify({ voyage_api_key: "pa-voyage-test-" + "k".repeat(20) }), { mode: 0o600 });
    const r = await setupAlta.byId["setup.alta-apply"].run({ part: "memory", embeddings: "voyage" }, {});
    expect(r).toMatchObject({ ok: true, status: "ok" });
    expect(altaCalls().at(-1).argv).not.toContain("--secrets-stdin");
    expect((await check({ type: "part", id: "memory", inputs: { embeddings: "voyage" } } as any)).status).toBe("pass");
    // local: the card says it is indexed again, nothing about money
    const local = await engine.plan("setup.alta-apply", { part: "memory", embeddings: "ollama" });
    expect(local.card.body.en).toMatch(/indexed again\.$/);
    // a token meant for another part is zeroed, never sent
    const stray = Buffer.from("123456789:AAstray-" + "s".repeat(24));
    const r2 = await setupAlta.byId["setup.alta-apply"].run({ part: "memory", embeddings: "ollama" }, { secret: (id: string) => (id === "telegram_token" ? stray : null) });
    expect(r2.ok).toBe(true);
    expect(stray.every(b => b === 0)).toBe(true);
    expect(altaCalls().at(-1).argv).not.toContain("--secrets-stdin");
    // the old words are gone: the executor takes ollama, openai or voyage; no key argument
    expect(await setupAlta.byId["setup.alta-apply"].validate({ part: "memory", embeddings: "cloud" })).not.toEqual([]);
    expect(await setupAlta.byId["setup.alta-apply"].validate({ part: "memory", embeddings_key: "x" })).not.toEqual([]);
    expect(await setupAlta.byId["setup.alta-apply"].validate({ part: "agents", embeddings: "openai" })).toEqual(["embeddings belongs to the memory part"]);
  });

  it("upkeep: the memory's model downloads as a job, its percentage moving, and the machine is free meanwhile", async () => {
    const sw = join(home, ".fake-alta-step.json");
    writeFileSync(sw, JSON.stringify({ lineMs: 1200 }));
    try {
      const { run } = await play("setup.alta-apply", { part: "upkeep" });
      expect(run).toMatchObject({ state: "ok", result: { ok: true, running: true } });
      rmSync(sw);   // only the download is slow (its program has read the switch already)
      expect((await check({ type: "part", id: "upkeep" })).status).toBe("fail");
      // Another action of the machine is agreed to while the download goes: it is not refused as busy.
      expect((await play("setup.alta-check", { part: "memory" })).run.state).toBe("ok");
      const seen = new Set<number>();
      let v: any;
      for (let i = 0; i < 200; i++) { v = await engine.get(run.id); seen.add(v.progress?.percent); if (!v.result.running) break; await new Promise(r => setTimeout(r, 50)); }
      expect(v.result).toMatchObject({ running: false });
      expect([...seen].filter(n => n > 0 && n < 100).length).toBeGreaterThan(1);
      expect((await check({ type: "part", id: "upkeep" })).status).toBe("pass");
    } finally { rmSync(sw, { force: true }); }
  });

  it("map, then modules: every module of the index, and the list says every part is applied", async () => {
    expect((await play("setup.alta-apply", { part: "map" })).run.state).toBe("ok");
    const all = "ipad,remarkable,briefing,external-drive-ingest,people-digest,google,rhythms,local-voice";
    const { run } = await play("setup.alta-apply", { part: "modules", with: all });
    expect(run.state).toBe("ok");
    expect((await play("setup.alta-apply", { part: "upkeep" })).run.state).toBe("ok");
    for (const id of ["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"]) expect((await check({ type: "part", id })).status, id).toBe("pass");
    const chk = await play("setup.alta-check", { part: "modules" });
    expect(chk.run.result).toMatchObject({ ok: true, status: "ok" });
    expect(chk.card.writes).toEqual([]);
  });

  it("workflow.install: the modules part for one module", async () => {
    const { card, run } = await play("workflow.install", { id: "google" });
    expect(card.title).toEqual({ en: "Install: Google mail and calendar", fr: "Installer : Mail et agenda Google" });
    expect(card.undo.command).toMatch(/cron disable/);
    expect(card.body.en).toMatch(/Gmail/);
    expect(run.state).toBe("ok");
    expect(altaCalls().at(-1).argv).toEqual(["modules", "apply", "--json", "--with", "google"]);
    // What the page says while it goes: this module, never the boards or the automations of the others.
    expect(card.phases.map((p: any) => p.id)).toEqual(["module", "finish"]);
    expect(run.progress).toMatchObject({ phase: "finish", percent: 100 });
    const { default: install } = await import("../server/exec/workflow-install.mjs" as any), told: [string, number][] = [];
    await install.run({ id: "google" }, { progress: (p: string, w: number) => told.push([p, w]) });
    expect(new Set(told.map(x => x[0]))).toEqual(new Set(["module", "finish"]));
  });
});

describe("arguments the server refuses", () => {
  const bad = async (id: string, a: any) => { try { await engine.plan(id, a); return null; } catch (e: any) { return e.body?.problems ?? e.message; } };
  it("parts, sub-steps, modules, answers, anything that looks like a secret", async () => {
    expect(await bad("setup.alta-apply", { part: "kernel" })).toEqual(["part must be one of machine, mind, tools, memory, agents, map, modules, upkeep"]);
    expect(await bad("setup.alta-apply", { part: "mind", with: "google" })).toEqual(["with belongs to the modules part (module ids) or the memory part (supabase)"]);
    expect(await bad("setup.alta-apply", { part: "modules", with: "google,bitcoin" })).toEqual(["with: bitcoin is not a module of the index"]);
    expect(await bad("setup.alta-apply", { part: "agents", steps: "O1" })).toEqual(["steps: the agents part runs as a whole"]);
    expect(await bad("setup.alta-apply", { part: "mind", steps: "H3" })).toEqual(["steps: H3 is not a sub-step of mind"]);
    expect(await bad("setup.alta-apply", { part: "agents", slug: "Nova!" })).toEqual(["slug does not have the expected form"]);
    expect(await bad("setup.alta-apply", { part: "agents", telegram: "12345" })).toEqual(["telegram does not have the expected form"]);
    expect(await bad("setup.alta-apply", { part: "agents", display_name: "sk-abc123456789" })).toEqual([expect.stringMatching(/^display_name.*secret/)]);
    expect(await bad("setup.alta-apply", { part: "agents", token: "x" })).toEqual(["unknown argument token"]);
    expect(await bad("workflow.install", { id: "x" })).toEqual(["id must be one of ipad, remarkable, briefing, external-drive-ingest, people-digest, google, rhythms, local-voice, local-transcription, owner-voice, remarkable-channel, flows-inngest, library, email"]);
    expect(await bad("memory.import", { source: "obsidian", path: "/etc" })).toEqual(["path must start with ~/ or /Volumes/"]);
    expect(await bad("tablet.pair", { device: "remarkable", code: "abcdefgh" })).toEqual([expect.stringMatching(/^code.*secret/)]);
  });
});

describe("needs in the game's terms", () => {
  it("every known key is a field, another executor, words for the player, or a retry", () => {
    for (const [k, v] of Object.entries(NEEDS) as any) {
      expect(!!(v.input || v.then || v.human || v.retry), k).toBe(true);
      if (v.input) expect(v.input.label.fr, k).toBeTruthy();
      if (v.text) expect((mapNeed({ key: k, question: "q" }) as any).text.fr, k).toBeTruthy();
    }
    expect(mapNeed({ key: "openclaw_onboard", question: "q" }, { model: "codex" }).then).toEqual({ do: "runtime.bind", args: { kind: "mind", provider: "codex" } });
    expect(mapNeed({ key: "openclaw_onboard", question: "q" }, { model: "claude" }).then).toEqual({ do: "runtime.bind", args: { kind: "mind", provider: "claude" } });
    expect(mapNeed({ key: "something_new", question: "a new question" })).toEqual({ key: "something_new", question: "a new question", known: false });
  });
  it("a line of the engine is cleaned: control characters out, a credential-like line dropped, the secret hidden", () => {
    expect(cleanLine("\u001b[32mOK\u001b[0m  H3 done")).toBe("OK  H3 done");
    expect(cleanLine("export OPENAI_API_KEY=sk-abcdef")).toBeNull();
    expect(cleanLine("code abcdefgh refused", ["abcdefgh"])).toBe("code ••• refused");
  });
});

describe("Google: connector.connect and the account check", () => {
  it("before: no account; the run connects without ever returning the address; the check passes with gmail", async () => {
    expect((await check({ type: "account", service: "google" })).status).toBe("fail");
    const email = "nova.player@example.invalid";
    const { card, run } = await play("connector.connect", { id: "google", email });
    expect(card.command).not.toContain(email);
    expect(run.state).toBe("ok");
    expect(run.result.services).toMatchObject({ gmail: true, calendar: true });
    expect(JSON.stringify(run)).not.toContain(email);
    const g = await check({ type: "account", service: "google", scope: "gmail" });
    expect(g).toMatchObject({ status: "pass" });
    expect(JSON.stringify(g)).not.toContain(email);
    expect((await check({ type: "account", service: "google", scope: "calendar" })).status).toBe("pass");
  });
  it("no OAuth client for Google's sign-in, here or at Alta's address: the card is blocked in words, read only", async () => {
    writeFileSync(join(home, ".fake-google-no-client"), "");
    try {
      const before = calls(home).length;
      const args = { id: "google", email: "nova.player@example.invalid" };
      expect((await engine.plan("connector.connect", args)).card.blocked).toEqual(NO_CLIENT);
      const seen = calls(home).slice(before).filter(c => c.bin === "alta-google").map(c => c.argv.join(" "));
      expect(seen).toContain("client --json");
      expect(seen.some(c => c.startsWith("connect"))).toBe(false);
      // Once the address gives one, the card opens.
      rmSync(join(home, ".fake-google-no-client"));
      expect((await engine.plan("connector.connect", args)).card.blocked).toBeUndefined();
    } finally {
      rmSync(join(home, ".fake-google-no-client"), { force: true });
    }
  });
  it("services: Search Console (and Analytics) added to the connection, the address left out, a constant argv", async () => {
    const p = await engine.plan("connector.connect", { id: "google", services: "search-console-analytics" });
    expect(p.card.title).toEqual({ en: "Allow Search Console and Analytics", fr: "Autoriser la Search Console et Analytics" });
    expect(p.card.command).toBe("alta-google connect --search-console --analytics --json");
    const { argsProblems } = await import("../server/exec/args.mjs");
    expect(argsProblems("connector.connect", { id: "google", services: "sitemaps" })).toEqual(["services must be one of search-console, search-console-analytics, send"]);
    const send = await engine.plan("connector.connect", { id: "google", services: "send" });
    expect(send.card.title).toEqual({ en: "Allow sending mail", fr: "Autoriser l'envoi de mails" });
    expect(send.card.command).toBe("alta-google connect --send --json");
  });
  it("services: sending mail is allowed apart: the check fails before it, passes after", async () => {
    const sends = { type: "account", service: "google", scope: "gmail_send" };
    expect(await check(sends)).toEqual({ status: "fail", detail: "Google is connected, without gmail_send" });
    const { run } = await play("connector.connect", { id: "google", services: "send" });
    expect(run.state).toBe("ok");
    expect((await check(sends)).status).toBe("pass");
    expect((await check({ type: "account", service: "google", scope: "gmail" })).status).toBe("pass");
  });
  it("the verdict, from the package's JSON", () => {
    expect(account.verdict({ service: "google" }, null).status).toBe("unverifiable");
    expect(account.verdict({ service: "google" }, { connected: false, state: "revoked" })).toEqual({ status: "fail", detail: "no Google account connected (revoked)" });
    expect(account.verdict({ service: "google", scope: "calendar" }, { connected: true, services: { gmail: true, calendar: false } }).status).toBe("fail");
    expect(account.verdict({ service: "google" }, { connected: true, email: "a@b.c", services: {} }).detail).not.toContain("a@b.c");
    // live: a service that did not answer is not allowed (the package says false); Google out of reach proves nothing.
    expect(account.verdict({ service: "google", scope: "gmail", live: true }, { connected: true, state: "ok", services: { gmail: true } })).toEqual({ status: "pass", detail: "Google is connected, gmail answers", grants: ["read"] });
    // What the account allowed: drafts alone are not sending.
    expect(account.verdict({ service: "google" }, { connected: true, services: { gmail: true, gmail_drafts: true, gmail_send: true } }).grants).toEqual(["read", "send"]);
    expect(account.verdict({ service: "google" }, { connected: true, services: { calendar: true, gmail_drafts: true, gmail_send: false } }).grants).toEqual(["read"]);
    expect(account.verdict({ service: "google", scope: "gmail", live: true }, { connected: true, state: "ok", services: { gmail: false } }).status).toBe("fail");
    expect(account.verdict({ service: "google", scope: "gmail", live: true }, { connected: true, state: "offline", services: { gmail: true } }).status).toBe("unverifiable");
  });
});

describe("backups: backup.init, backup.run, backup.restore-test and the backup check", () => {
  // A disk by its /Volumes name. In the sandbox /Volumes/<name> is a folder of the test home (server/exec/args.mjs), and
  // the fake alta-backup keeps its repository there too: no real disk is needed, and the test runs where there is no
  // /Volumes (Linux).
  const volume = "AltaTestDisk";
  mkdirSync(join(home, "Volumes", volume), { recursive: true });
  it("r2 without its bucket and keys is blocked; nothing ran", async () => {
    const p = await engine.plan("backup.init", { connector: "r2" });
    expect(p.card.blocked.en).toMatch(/R2/);
  });
  it("r2 with its endpoint and bucket: two password fields; the keys reach alta-backup r2-init on stdin, zeroed after", async () => {
    const backup = (await import("../server/exec/backup.mjs" as any)).default;
    const a = { connector: "r2", endpoint: "https://acc123.r2.cloudflarestorage.com", bucket: "alta-backup-test" };
    expect(backup.byId["backup.init"].validate({ connector: "r2", endpoint: a.endpoint })).toEqual([expect.stringMatching(/go together/)]);
    expect((backup.byId["backup.init"].validate({ ...a, endpoint: "http://plain.example.com" })).length).toBeGreaterThan(0);
    const p = await engine.plan("backup.init", a);
    expect(p.card.blocked).toBeUndefined();
    expect(p.card.ways).toEqual(["page"]);
    expect(p.card.secret).toEqual({ input: "key_id", inputs: ["key_id", "key"], via: "stdin" });
    const kid = Buffer.from("AKIDtest0123456789"), key = Buffer.from("SECRETtest+abc/def=0123456789");
    const logs: string[] = [];
    // a bad key: refused before anything runs, both buffers zeroed
    const badKid = Buffer.from("not a key!"), badKey = Buffer.from("SECRETtest0123456789");
    const bad = await backup.byId["backup.init"].run(a, { log: (l: string) => logs.push(l), secret: (id: string) => (id === "key_id" ? badKid : id === "key" ? badKey : null) });
    expect(bad.ok).toBe(false);
    expect(badKid.every(b => b === 0)).toBe(true);
    const r = await backup.byId["backup.init"].run(a, { log: (l: string) => logs.push(l), secret: (id: string) => (id === "key_id" ? kid : id === "key" ? key : null) });
    expect(r).toMatchObject({ ok: true });
    expect(kid.every(b => b === 0) && key.every(b => b === 0)).toBe(true);
    const yaml = join(home, ".config", "alta", "backup", "r2.yaml");
    expect(statSync(yaml).mode & 0o777).toBe(0o600);
    const ab = calls(home).filter(c => c.bin === "alta-backup");
    expect(ab.map(c => c.argv.join(" "))).toEqual(expect.arrayContaining([`r2-init --endpoint ${a.endpoint} --bucket ${a.bucket}`, "password-init", "init r2"]));
    expect(ab.find(c => c.argv[0] === "r2-init:stdin")?.secrets).toEqual({ names: ["access_key_id", "secret_access_key"], sizes: [18, 29], leak: false });
    const seen = JSON.stringify([r, logs, calls(home), readFileSync(yaml, "utf8")]);
    expect(seen).not.toMatch(/AKIDtest|SECRETtest/);
    // r2.yaml now there: the next card needs no key and asks none
    expect((await engine.plan("backup.init", a)).card.secret).toBeUndefined();
  });
  it("a disk: password, the disk recorded, the repository; a backup; a restore test; the proofs", async () => {
    expect((await check({ type: "backup", maxAgeHours: 26 })).status).toBe("fail");
    const init = await play("backup.init", { connector: "local-disk", target: `/Volumes/${volume}` });
    expect(init.run.state).toBe("ok");
    const yaml = join(home, ".config", "alta", "backup", "local-disk.yaml");
    expect(statSync(yaml).mode & 0o777).toBe(0o600);
    expect((await play("backup.run", { connector: "local-disk" })).run.state).toBe("ok");
    const b = await check({ type: "backup", maxAgeHours: 26 });
    expect(b.status).toBe("pass");
    expect(b.detail).not.toMatch(/Volumes|restic/);
    const asked = calls(home).filter(c => c.bin === "alta-backup" && c.argv[0] === "status");
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.every(c => c.argv.includes("--recorded"))).toBe(true);   // a check never opens the backup disk
    expect((await check({ type: "backup", restoreTested: true })).status).toBe("fail");
    const rt = await play("backup.restore-test", { connector: "local-disk" });
    expect(rt.run.state).toBe("ok");
    expect(JSON.stringify(rt.run.result)).not.toMatch(/Volumes/);
    expect((await check({ type: "backup", restoreTested: true })).status).toBe("pass");
    expect(calls(home).filter(c => c.bin === "alta-backup").map(c => c.argv.join(" "))).toEqual(expect.arrayContaining(["password-init", "init local-disk", "dump", "backup local-disk", "restore-test local-disk"]));
    // Prepared, it is written every night; turned off, then on again.
    expect(calls(home).some(c => c.bin === "alta-backup" && c.argv.join(" ") === "schedule on")).toBe(true);
    const night = async () => (await engine.plan("backup.schedule", { state: "on" })).card.already === true;
    expect(await night()).toBe(true);
    expect((await play("backup.schedule", { state: "off" })).run).toMatchObject({ state: "ok", result: { on: false } });
    expect(await night()).toBe(false);
    expect((await play("backup.schedule", { state: "on" })).run.state).toBe("ok");
  });
  it("another disk chosen: the backups go there, and the card says it; an override written by hand is kept, and said", async () => {
    const yaml = join(home, ".config", "alta", "backup", "local-disk.yaml"), a = { connector: "local-disk", target: `/Volumes/${volume}` };
    writeFileSync(yaml, localDiskYaml("Old Disk"));
    const card = (await engine.plan("backup.init", a)).card;
    expect(card.body.en).toContain(volume);
    expect(card.lead.en).toContain(volume);
    expect(card.note.en).toContain("Old Disk");
    expect((await play("backup.init", a)).run.state).toBe("ok");
    expect(readFileSync(yaml, "utf8")).toBe(localDiskYaml(volume));
    expect((await engine.plan("backup.init", a)).card.note).toBeUndefined();
    const own = "target:\n  volume_uuid: 1234\n";
    writeFileSync(yaml, own);
    const hand = (await engine.plan("backup.init", a)).card;
    expect(hand.body.en).not.toContain(volume);
    expect(hand.lead.en).not.toContain(volume);
    expect(hand.note.en).toContain("by hand");
    await play("backup.init", a);
    expect(readFileSync(yaml, "utf8")).toBe(own);
  });
  it("the verdict, from the module's JSON (one target, or several)", () => {
    const row = (age: number | null, rt: [string | null, boolean | null] = [null, null]) => ({ ok: true, connector: "local-disk", verb: "status", details: { last_snapshot_age_h: age, last_restore_test: rt } });
    expect(backupCheck.verdict({}, { ok: false, verb: "status", details: { reason: "usage" } }).detail).toBe("no backup target is set up yet");
    expect(backupCheck.verdict({ maxAgeHours: 26 }, row(30)).status).toBe("fail");
    const mute = row(30);
    expect(backupCheck.verdict({}, { ...mute, details: { ...mute.details, reason: "no_answer" } }).detail).toMatch(/did not answer/);
    expect(backupCheck.verdict({ maxAgeHours: 26 }, { connector: "--all", details: { results: [row(30), row(2)] } }).status).toBe("pass");
    expect(backupCheck.verdict({ restoreTested: true }, row(2, ["2026-12-05", true])).status).toBe("pass");
    expect(backupCheck.verdict({ restoreTested: true }, row(2, ["2026-12-05", false])).status).toBe("fail");
  });
});

describe("preferences: prefs.set", () => {
  it("a key no tool declares (today's engine: no module has [prefs]) is blocked, in words", async () => {
    const p = await engine.plan("prefs.set", { tool: "briefing", key: "weather", value: "true" });
    expect(p.card.blocked.en).toBe("This version of Alta has no preference briefing.weather.");
  });
  it("a declared key: set (0600), then undone", async () => {
    process.env.FAKE_ALTA_PREFS_DEFAULTS = JSON.stringify({ briefing: { weather: false, sections: ["day"] } });
    try {
      const { run } = await play("prefs.set", { tool: "briefing", key: "weather", value: "true" });
      expect(run.state).toBe("ok");
      const f = join(home, ".config", "alta", "prefs", "briefing.json");
      expect(statSync(f).mode & 0o777).toBe(0o600);
      const prefs = (await import("../server/exec/prefs-set.mjs" as any)).default;
      expect(await prefs.undo({ tool: "briefing", key: "weather" })).toEqual({ ok: true });
      expect((await play("prefs.set", { tool: "briefing", key: "sections", value: "day" })).run.state).toBe("failed");
    } finally { delete process.env.FAKE_ALTA_PREFS_DEFAULTS; }
  });
});

describe("tablet.pair: the reMarkable code on standard input only", () => {
  it("the code reaches rmapi by stdin, is zeroed after, and is in no argv, journal or result", async () => {
    const code = Buffer.from("qwertyui");
    const logs: string[] = [];
    const r = await tablet.run({ device: "remarkable" }, { log: (l: string) => logs.push(l), secret: (id: string) => (id === "code" ? code : null) });
    expect(r).toEqual({ ok: true, paired: true });
    expect(code.every(b => b === 0)).toBe(true);
    const c = calls(home).filter(x => x.bin === "rmapi").at(-1)!;
    expect(c).toMatchObject({ argv: ["ls", "/"], stdinBytes: 9 });
    expect(JSON.stringify(calls(home)) + logs.join("\n") + JSON.stringify(r)).not.toContain("qwertyui");
    // paired: the card says so, a second run changes nothing
    const p = await engine.plan("tablet.pair", { device: "remarkable" });
    expect(p.card.already.en).toMatch(/already paired/);
  });
  it("iPad: the workflow ipad, through the modules part", async () => {
    const { card, run } = await play("tablet.pair", { device: "ipad" });
    expect(card.title.en).toBe("Link the iPad");
    expect(run.state).toBe("ok");
    expect(altaCalls().at(-1).argv).toEqual(["modules", "apply", "--json", "--with", "ipad"]);
  });
});

describe("memory.import and the base", () => {
  it("imports a folder of notes, counts only", async () => {
    const vault = join(home, "Notes");
    mkdirSync(join(vault, ".obsidian"), { recursive: true });
    writeFileSync(join(vault, "a.md"), "# A\n");
    writeFileSync(join(vault, "b.md"), "# B\n");
    const { card, run } = await play("memory.import", { source: "obsidian", path: "~/Notes" });
    expect(card.note).toBeUndefined();
    expect(run.result).toEqual({ ok: true, counts: { imported: 2, skipped: 0, held: 0 } });
    expect(calls(home).filter(c => c.bin === "gbrain").at(-1)!.argv).toEqual(["import", vault, "--allow-noncanonical-root", "--json"]);
  });
  it("setup.brew: a Terminal window runs the base install script; the game sees no password", async () => {
    const { card, run } = await play("setup.brew", {});
    expect(card.body.fr).toMatch(/mot de passe du Mac/);
    expect(run.result).toMatchObject({ ok: true, opened: true });

    for (let i = 0; i < 20 && !calls(home).some(c => c.bin === "install-alta-os.sh"); i++) await new Promise(r => setTimeout(r, 100));
    expect(calls(home).some(c => c.bin === "install-alta-os.sh")).toBe(true);
    expect(calls(home).filter(c => c.bin === "open").at(-1)!.argv.slice(0, 2)).toEqual(["-a", "Terminal"]);
  });
  it("setup.brew: the card offers the password field first, and the Terminal as the other way", async () => {
    const p = await engine.plan("setup.brew", {});
    expect(p.card.ways).toEqual(["page", "terminal"]);
    expect(p.card.secret).toEqual({ input: "password", via: "askpass" });
    expect(p.card.phases).toEqual(BASE_PHASES);
    expect(p.card.body.fr).toMatch(/tuyau privé/);
    await expect(engine.plan("setup.brew", { password: "x" })).rejects.toMatchObject({ status: 400 });
    // no Terminal here (a Mac server without a screen): the page only
    const headless = createEngine({ caps, host: { ...mac, has: ["sudo", "keychain"] } });
    expect((await headless.plan("setup.machine", {})).card.ways).toEqual(["page"]);
  });
  it("setup.brew, page way: sudo -A gets the password from the askpass pipe; it is zeroed and in no argv, env, journal or result", async () => {
    const password = Buffer.from("fake-mac-password");
    const logs: string[] = [], seen: [string, number][] = [];
    const before = calls(home).length;
    const r = await baseBrew.run({}, {
      log: (l: string) => logs.push(l), progress: (phase: string, within = 0) => seen.push([phase, within]),
      secret: (id: string) => (id === "password" ? password : null), env: { host: mac },
    });
    expect(r).toEqual({ ok: true, way: "page" });
    expect(password.every(b => b === 0)).toBe(true);
    const mine = calls(home).slice(before) as any[];
    expect(mine.find(c => c.bin === "open")).toBeUndefined();   // no Terminal window
    const sudo = mine.filter(c => c.bin === "sudo");
    expect(sudo.map(c => c.argv[0])).toEqual(["-A", "-A", "-A"]);
    expect(sudo.every(c => c.askpass === "ok" && c.leak === false)).toBe(true);
    expect(sudo[1].argv).toEqual(["-A", "/usr/sbin/softwareupdate", "-i", "Command Line Tools for Xcode-26.1"]);
    expect(logs.some(l => /==> \[02\] Packages/.test(l))).toBe(true);
    expect([...new Set(seen.map(([ph]) => ph))]).toEqual(["preflight", "packages", "engine"]);
    const pct = seen.map(([ph, w]) => phasePercent(BASE_PHASES, ph, w)!);
    expect(pct).toEqual([...pct].sort((a, b) => a - b));
    expect(JSON.stringify(mine) + logs.join("\n") + JSON.stringify(r)).not.toContain("fake-mac-password");
    // this run's pipe and its folder are gone (only this run's: other test files serve their own pipes in the same
    // temporary folder at the same time, so a listing of every alta-askpass-* there would see theirs)
    const fifos = [...new Set(sudo.map(c => c.fifo))];
    expect(fifos).toHaveLength(1);
    expect(dirname(fifos[0])).toBe(join(tmpdir(), basename(dirname(fifos[0]))));
    expect(basename(dirname(fifos[0]))).toMatch(/^alta-askpass-/);
    expect(existsSync(fifos[0])).toBe(false);
    expect(existsSync(dirname(fifos[0]))).toBe(false);
  });
  it("setup.brew, page way: a wrong password stops at the preflight, in words", async () => {
    process.env.FAKE_SUDO_PASSWORD = "the-real-one";
    try {
      const password = Buffer.from("not-the-one");
      const r = await baseBrew.run({}, { secret: () => password, env: { host: mac } });
      expect(r).toMatchObject({ ok: false, way: "page", error: "the Mac refused this password" });
      expect(password.every(b => b === 0)).toBe(true);
      expect(calls(home).filter(c => c.bin === "sudo").at(-1)).toMatchObject({ askpass: "wrong" });
    } finally { delete process.env.FAKE_SUDO_PASSWORD; }
  });
});

describe("another install is going", () => {
  const lock = join(home, "other-install");
  const apply = (log: (l: string) => void, signal?: AbortSignal) => setupAlta.byId["setup.alta-apply"].run({ part: "machine" }, { log, signal });
  it("the part waits for its end, then goes on by itself; stopped, it starts nothing", async () => {
    process.env.FAKE_ALTA_STEP_BUSY = lock;
    try {
      writeFileSync(lock, "");
      const lines: string[] = [];
      const going = apply(l => { lines.push(l); if (/another install is running/.test(l)) setTimeout(() => rmSync(lock), 300); });
      expect(await going).toMatchObject({ ok: true, status: "ok" });
      expect(lines.filter(l => /another install is running/.test(l))).toHaveLength(1);

      writeFileSync(lock, "");
      const stop = new AbortController();
      expect(await apply(l => { if (/another install is running/.test(l)) stop.abort(); }, stop.signal)).toMatchObject({ ok: false, status: "busy" });
    } finally { delete process.env.FAKE_ALTA_STEP_BUSY; rmSync(lock, { force: true }); }
  }, 30_000);
});

describe("the standard: the part check", () => {
  const quest = (steps: any[]): Game => ({ schema: "alta.game/0.3", langs: ["en", "fr"], branches: [{ id: "pack", version: "0.1.0", title: { en: "P" }, acts: [{ id: 0, title: { en: "A" } }], skills: [], quests: [
    { id: "q", uid: "pack.q", act: 0, giver: "daemon", title: { en: "Q" }, reward: { xp: 20 }, steps }] }] } as any);
  it("accepts a part, refuses an unknown one with the rule check.part", () => {
    const ok = quest([{ id: "s", kind: "action", title: { en: "S", fr: "S" }, run: { do: "setup.alta-apply", args: { part: "memory", embeddings: "ollama" } }, check: { type: "part", id: "memory" } }]);
    expect(checkGame(ok)).toEqual([]);
    const bad = quest([{ id: "s", kind: "check", title: { en: "S", fr: "S" }, check: { type: "part", id: "kernel" } }]);
    expect(checkGame(bad)).toEqual(["pack.q/s: part check needs id machine, mind, tools, memory, agents, map, modules, upkeep"]);
    expect(explain("game", checkGame(bad), bad).map((x: any) => x.rule)).toEqual(["check.part"]);
    expect(ruleInfo("check.part")).toBeTruthy();
  });
  it("an answer field feeds the slug of the agents part", () => {
    const g = quest([{ id: "s", kind: "action", title: { en: "S", fr: "S" },
      inputs: [{ id: "slug", kind: "text", pattern: "^[a-z][a-z0-9]{0,31}$", label: { en: "Short name", fr: "Nom court" } }],
      run: { do: "setup.alta-apply", args: { part: "agents", channel: "none", slug: { input: "slug" } } }, check: { type: "part", id: "agents" } }]);
    expect(checkGame(g)).toEqual([]);
  });
});
