// The alert channel is a need (RFC 0004 lot 2h, alta-chart §13 "Telling"): the chart alta-os declares an optional
// channel need `alert` that can write first, bound with no question to the owner's Telegram and left out when the owner
// has only the local inbox; its part `alert` (executor alert.connect) writes ~/.config/alta/alert.json from the
// binding, the token a reference to where Alta keeps it, never the token; the check `alert` proves it; the machine's
// document says where alerts go, "no alert channel" included. A temporary home, the sandbox on, a fake `security`
// program (attributes only): nothing touches the real keychain, nothing is sent.
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { bind, bindingLines, needsOf, ALERT_PROVIDERS, alertProvider, provider } from "../core/charts/needs";
import { localityFloor, localityOf, localityRange } from "../core/charts/external";
import { expandChart, withBindings } from "../core/charts/bindings";
import { partOrder, type Chart } from "../core/charts/chart";
import { checkProblems } from "../core/steps/checks";
import { ALERT_STATUSES, checkSystem, systemProblems } from "../core/system/document";
import { alertWords, checkSentence } from "../core/system/titles";
import { REF_HOSTS } from "../core/platform/platform";
import { sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "world-alert-"));
const fakeSecurity = join(home, "fake-security");
Object.assign(process.env, sandboxEnv(home), { ALTA_PLATFORM_SECURITY: fakeSecurity });
const { default: connect, secretKept, TELEGRAM_TOKEN, FORMS, formOf } = await import("../server/exec/alert-connect.mjs" as any);
const { TG_KEYCHAIN } = await import("../server/exec/setup-alta.mjs" as any);
const { readAlert, alertPath } = await import("../server/lib/alert.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const D = await import("../server/system/document.mjs" as any);

const ROOT = join(import.meta.dirname, "..");
const copy = { en: JSON.parse(readFileSync(join(ROOT, "content/copy/en/system.json"), "utf8")), fr: JSON.parse(readFileSync(join(ROOT, "content/copy/fr/system.json"), "utf8")) };
const OS = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8")) as Chart;
const mac = REF_HOSTS.local;
const GROUP = "-1001234567890";
const TOKEN_LIKE = /\d{6,}:[A-Za-z0-9_-]{20,}/;
const kept = join(home, ".kept");
const toml = join(home, ".config/alta/system.toml");
const check = async () => (await runCheck({ type: "alert", provider: "telegram" }, { home })).status;

/** The fake `security` / `secret-tool`: answers 0 (the item exists) only when the test says Alta keeps the token. */
writeFileSync(fakeSecurity, `#!/bin/sh\n[ -f "${kept}" ] && exit 0\nexit 44\n`);
chmodSync(fakeSecurity, 0o755);

beforeEach(() => {
  rmSync(alertPath(), { force: true });
  rmSync(kept, { force: true });
  rmSync(toml, { force: true });
});
const withGroup = () => { mkdirSync(join(home, ".config/alta"), { recursive: true }); writeFileSync(toml, `target = "m-abc123"\ntelegram_group = "${GROUP}"\n`); };
const withToken = () => writeFileSync(kept, "");
const telegramConf = () => FORMS.telegram.conf({ group: GROUP });

describe("the need alert of alta-os", () => {
  it("is an optional channel that can write first: only providers the guard can alert on fit", () => {
    const n = needsOf(OS).alert;
    expect(n).toMatchObject({ kind: "channel", optional: true, reuse: "owner", features: ["push"] });
    expect(ALERT_PROVIDERS).toEqual(["telegram"]);
    expect(provider("telegram")?.alert).toBe("telegram-bot");
    expect(provider("inbox")?.alert).toBeUndefined();
  });
  it("is bound with no question to the owner's Telegram when it is connected (reuse owner)", () => {
    const b = bind(OS, { owner: { mind: "local", channel: "telegram" } }, mac);
    expect(b.alert).toMatchObject({ status: "bound", provider: "telegram", rule: 3, candidates: ["telegram"] });
    expect(bindingLines(OS.title, b).en.join("\n")).toContain("Alta OS will send its messages on Telegram");
    // Connected by another chart's release.
    expect(bind(OS, { owner: { mind: "local", channel: "inbox" }, connected: ["telegram"] }, mac).alert).toMatchObject({ status: "bound", provider: "telegram" });
  });
  it("follows the same install when it connects Telegram for the need channel", () => {
    const b = bind(OS, { owner: { mind: "local" }, picked: { channel: "telegram" } }, mac);
    expect(b.channel).toMatchObject({ status: "connect", provider: "telegram", rule: 0 });
    expect(b.alert).toMatchObject({ status: "connect", provider: "telegram", rule: 3 });
    // The bindings keep the chart's order.
    expect(Object.keys(b)).toEqual(["mind", "channel", "embeddings", "database", "alert"]);
  });
  it("is left out when the owner has only the local inbox: no alert channel, never a new connection", () => {
    const b = bind(OS, { owner: { mind: "local", channel: "inbox" } }, mac);
    expect(b.channel).toMatchObject({ status: "bound", provider: "inbox" });
    expect(b.alert).toMatchObject({ status: "skip", rule: 2, candidates: ["telegram"] });
    expect((b.alert.reason as { en: string }).en).toBe("Asks for a channel with push not connected yet.");
    const lines = bindingLines(OS.title, b);
    expect(lines.en).toContain("- alert: Asks for a channel with push not connected yet. (optional: left out)");
    expect(lines.fr).toContain("- alert : Demande un canal avec push pas encore connecté. (facultatif : laissé de côté)");
    // Nothing chosen yet (the channel still asked): left out too.
    expect(bind(OS, {}, mac).alert.status).toBe("skip");
    // "100% local": no candidate at all.
    expect(bind(OS, { owner: { provider: "telegram" }, localOnly: true }, mac).alert).toMatchObject({ status: "skip", candidates: [] });
  });
  it("an optional need of any chart never asks for a connection of its own; the owner's pick still does", () => {
    const c = { needs: { mind: { accept: ["claude"], optional: true } } };
    expect(bind(c, {}, mac).mind.status).toBe("skip");
    expect(bind(c, { connected: ["claude"] }, mac).mind).toMatchObject({ status: "bound", provider: "claude" });
    expect(bind(c, { picked: { mind: "claude" } }, mac).mind).toMatchObject({ status: "connect", provider: "claude", rule: 0 });
    // A need that is not optional still asks.
    expect(bind({ needs: { mind: { accept: ["claude"] } } }, {}, mac).mind.status).toBe("connect");
  });
  it("its part alert exists whenever the need is bound (no provider written in the chart), after the agents and the need's connection", () => {
    const on = bind(OS, { owner: { mind: "local", channel: "telegram" } }, mac);
    const ids = (b: ReturnType<typeof bind>) => partOrder(expandChart(OS, b), withBindings({}, b), mac).map(p => p.id);
    expect(ids(on)).toContain("alert");
    expect(ids(on).indexOf("alert")).toBeGreaterThan(ids(on).indexOf("agents"));
    const part = expandChart(OS, on).parts!.find(p => p.id === "alert")!;
    expect(part).toMatchObject({ do: "alert.connect", args: { provider: "need:alert" }, when: { need: "alert" }, undo: "auto", proof: [{ type: "alert" }] });
    expect(JSON.stringify(OS.parts!.find(p => p.id === "alert"))).not.toContain("telegram");
    expect(ids(bind(OS, { owner: { mind: "local", channel: "inbox" } }, mac))).not.toContain("alert");
    // The same install connects Telegram: the part waits for the pairing.
    const same = expandChart(OS, bind(OS, { owner: { mind: "local" }, picked: { channel: "telegram" } }, mac));
    expect(same.parts!.find(p => p.id === "alert")!.requires).toEqual(["agents", "signin:need-telegram-pair"]);
    // The provider's alive proof is carried once, not twice.
    expect(expandChart(OS, on).proofs.alive!.filter(a => a.id === "need-telegram")).toHaveLength(1);
  });
  it("does not lower the declared locality: alta-os stays local, a release bound to Telegram is local-first", () => {
    expect(OS.locality).toBe("local");
    expect(localityFloor(OS as never).level).toBe("local");
    expect(localityOf(OS as never, { "need:mind": "local", "need:channel": "inbox" })).toBe("local");
    expect(localityOf(OS as never, { "need:mind": "local", "need:channel": "inbox", "need:alert": "telegram" })).toBe("local-first");
    expect(localityRange(OS as never).best).toBe("local");
    // Any chart: an optional need unbound counts for nothing, bound it counts as local-first.
    const c = { id: "x", needs: { mind: { accept: ["claude"], optional: true } } };
    expect(localityFloor(c as never).level).toBe("local");
    expect(localityOf(c as never, { "need:mind": "claude" })).toBe("local-first");
    expect(localityFloor({ id: "x", needs: { mind: { accept: ["claude"] } } } as never).level).toBe("cloud");
  });
});

describe("the check alert", () => {
  it("takes a provider the guard can alert on", () => {
    expect(checkProblems("c", { type: "alert", provider: "telegram" })).toEqual([]);
    expect(checkProblems("c", { type: "alert" })).toEqual([]);
    expect(checkProblems("c", { type: "alert", provider: "inbox" })[0]).toMatch(/telegram/);
  });
  it("fails with no file, passes on a usable file that names the provider, fails on a token in it or a loose mode", async () => {
    expect(await check()).toBe("fail");
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(alertPath(), JSON.stringify(telegramConf()), { mode: 0o600 });
    expect(await check()).toBe("pass");
    expect((await runCheck({ type: "alert" }, { home })).status).toBe("pass");
    const r = await runCheck({ type: "alert", provider: "telegram" }, { home });
    expect(JSON.stringify(r)).not.toContain(GROUP);
    writeFileSync(alertPath(), JSON.stringify({ channel: "telegram-bot", "telegram-bot": { chat_id: GROUP, token: "x" } }), { mode: 0o600 });
    expect(await check()).toBe("fail");
    writeFileSync(alertPath(), JSON.stringify({ channel: "ntfy", ntfy: { topic: "t" } }), { mode: 0o600 });
    expect(await check()).toBe("fail");
    // Without a provider: any usable alert channel.
    expect((await runCheck({ type: "alert" }, { home })).status).toBe("pass");
    writeFileSync(alertPath(), JSON.stringify(telegramConf()));
    chmodSync(alertPath(), 0o644);
    expect(await check()).toBe("fail");
    expect(readAlert(home)).toMatchObject({ problem: "mode 644, must be 600" });
  });
});

describe("the executor alert.connect", () => {
  const engine = () => createEngine({ caps: { ask: true, install: true, setup: true }, host: { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "keychain"] } });
  it("uses the item where Alta already keeps the bot token, and asks only whether it exists", () => {
    expect(TELEGRAM_TOKEN).toEqual(TG_KEYCHAIN);
    expect(secretKept(TELEGRAM_TOKEN)).toBe(false);
    withToken();
    expect(secretKept(TELEGRAM_TOKEN, "darwin")).toBe(true);
    expect(secretKept(TELEGRAM_TOKEN, "linux")).toBe(true);
    expect(secretKept(TELEGRAM_TOKEN, "win32")).toBe(false);
  });
  it("is blocked without the owner's group, then without the kept token, and says which", async () => {
    let p = await engine().plan("alert.connect", { provider: "telegram" });
    expect(p.card.blocked.en).toMatch(/Telegram group is not known yet/);
    withGroup();
    p = await engine().plan("alert.connect", { provider: "telegram" });
    expect(p.card.blocked.en).toMatch(/does not keep the bot's token/);
    expect(existsSync(alertPath())).toBe(false);
  });
  it("writes alert.json from the binding (mode 600, the group, a reference to the token, never the token); the check passes; undo removes it", async () => {
    withGroup(); withToken();
    const e = engine();
    const p = await e.plan("alert.connect", { provider: "telegram" });
    expect(p.card.blocked).toBeUndefined();
    expect(p.card.undo).toMatchObject({ how: "auto" });
    expect(existsSync(alertPath())).toBe(false);   // the plan only reads
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r.state).toBe("ok");
    expect(statSync(alertPath()).mode & 0o777).toBe(0o600);
    const text = readFileSync(alertPath(), "utf8");
    expect(JSON.parse(text)).toEqual({ channel: "telegram-bot", "telegram-bot": { chat_id: GROUP, token_source: "keychain:ai.altasystem.telegram-bot/default" } });
    expect(text).not.toMatch(TOKEN_LIKE);
    expect(text).not.toMatch(/"token"/);
    expect(await check()).toBe("pass");
    expect(D.alertState(home)).toEqual({ status: "ready", provider: "telegram" });
    // Again: already there.
    expect((await engine().plan("alert.connect", { provider: "telegram" })).card.already).toBe(true);
    // Undo with what the run kept: no file before, so none after.
    rmSync(alertPath());
    let state: unknown;
    await connect.run({ provider: "telegram" }, { keep: (s: unknown) => { state = s; } });
    expect(await connect.undo({ provider: "telegram" }, { state })).toEqual({ ok: true });
    expect(existsSync(alertPath())).toBe(false);
    expect(await check()).toBe("fail");
  });
  it("replaces an alert channel the owner wrote by hand only after the card says so, and its undo puts it back", async () => {
    withGroup(); withToken();
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    const own = JSON.stringify({ channel: "ntfy", ntfy: { topic: "mine" } });
    writeFileSync(alertPath(), own, { mode: 0o600 });
    const p = await engine().plan("alert.connect", { provider: "telegram" });
    expect(p.card.body.en).toMatch(/replaces the previous alert channel \(ntfy\)/);
    let state: unknown;
    expect(await connect.run({ provider: "telegram" }, { keep: (s: unknown) => { state = s; } })).toEqual({ ok: true });
    expect(readAlert(home).channel).toBe("telegram-bot");
    await connect.undo({ provider: "telegram" }, { state });
    expect(readFileSync(alertPath(), "utf8")).toBe(own);
    expect(statSync(alertPath()).mode & 0o777).toBe(0o600);
  });
  it("takes any provider id; its table of alert forms is the providers of ALERT_PROVIDERS", () => {
    expect(connect.validate({ provider: "telegram" })).toEqual([]);
    expect(connect.validate({ provider: "inbox" })).toEqual([]);
    expect(connect.validate({ provider: "Not a provider!" }).length).toBeGreaterThan(0);
    expect(connect.validate({ channel: "telegram" }).length).toBeGreaterThan(0);
    expect(connect.validate({ provider: "telegram", token: "x" }).length).toBeGreaterThan(0);
    expect(Object.keys(FORMS)).toEqual([...ALERT_PROVIDERS]);
    for (const id of ALERT_PROVIDERS) expect(FORMS[id].channel, id).toBe(provider(id)?.alert);
    // "need:alert" reaches the executor as the provider's engine word: telegram is telegram, inbox is none.
    expect(formOf("telegram")).toBe(FORMS.telegram);
    expect(formOf("inbox")).toBeNull();
    expect(formOf("none")).toBeNull();
  });
  it("a provider with no alert form: the card says so (unsupported), the run is refused, nothing written, no failure", async () => {
    withGroup(); withToken();
    for (const prov of ["inbox", "none", "ntfy-someday"]) {
      const e = engine();
      const p = await e.plan("alert.connect", { provider: prov });
      expect(p.card.unsupported.en, prov).toMatch(/has no alert form/);
      expect(p.card.unsupported.fr, prov).toMatch(/n'a pas de forme d'alerte/);
      expect(p.card.blocked, prov).toBeUndefined();
      await expect(e.run(p.planId, { agree: true, wait: true })).rejects.toMatchObject({ status: 409, message: "unsupported" });
      expect(existsSync(alertPath()), prov).toBe(false);
    }
    expect(await connect.run({ provider: "inbox" })).toEqual({ ok: false, error: "inbox has no alert form" });
  });
});

describe("the document says where alerts go", () => {
  const doc = (alert?: { status: string; provider?: string }) => D.buildDocument({ target: "m-abc123", at: "2026-12-08T00:00:00.000Z", releases: [], guard: { proofs: {} }, ...(alert ? { alert } : {}) });
  it("no alert channel: alert none, with its words", () => {
    expect(D.alertState(home)).toEqual({ status: "none" });
    expect(doc().alert).toEqual({ status: "none" });
    expect(checkSystem(doc())).toEqual([]);
    expect(alertWords({ status: "none" }, copy).en).toBe("No alert channel: what the guard tells stays in the game, Company and the journal.");
    expect(alertWords({ status: "none" }, copy).fr).toMatch(/^Pas de canal d'alerte/);
    expect(alertWords({ status: "ready", provider: "telegram" }, copy)).toEqual({ en: "Alerts go to Telegram, even when the agents are down.", fr: "Les alertes partent sur Telegram, même quand les agents sont arrêtés." });
    // An open list: a provider the table does not know is said by its id.
    expect(alertWords({ status: "ready", provider: "ntfy" }, copy).en).toBe("Alerts go to ntfy, even when the agents are down.");
    for (const s of ALERT_STATUSES) expect(alertWords({ status: s, provider: "telegram" }, copy).en, s).not.toMatch(/^system\.|\{/);
    for (const s of ALERT_STATUSES) expect(alertWords({ status: s, provider: "telegram" }, copy).fr, s).not.toMatch(/^system\.|\{/);
    expect(checkSentence({ type: "alert", provider: "telegram" }, copy)).toEqual({ en: "The alert channel goes to telegram", fr: "Le canal d'alerte part sur telegram" });
    expect(checkSentence({ type: "alert" }, copy)).toEqual({ en: "The alert channel is set", fr: "Le canal d'alerte est réglé" });
  });
  it("ready with its provider, or unusable, from the file; a provider is an open list, a status a closed one", () => {
    expect(checkSystem(doc({ status: "ready", provider: "telegram" }))).toEqual([]);
    expect(checkSystem(doc({ status: "ready", provider: "some-new-channel" }))).toEqual([]);
    expect(alertProvider("telegram-bot")).toBe("telegram");
    expect(alertProvider("ntfy")).toBe("ntfy");
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(alertPath(), JSON.stringify({ channel: "ntfy", ntfy: { topic: "t" } }), { mode: 0o600 });
    expect(D.alertState(home)).toEqual({ status: "ready", provider: "ntfy" });
    writeFileSync(alertPath(), JSON.stringify({ channel: "telegram-bot", "telegram-bot": { chat_id: GROUP, token: "x" } }), { mode: 0o600 });
    expect(D.alertState(home)).toEqual({ status: "unusable", provider: "telegram" });
    writeFileSync(alertPath(), "{ not json", { mode: 0o600 });
    expect(D.alertState(home)).toEqual({ status: "unusable" });
    const rules = (alert: unknown) => systemProblems({ ...doc(), alert }).map(p => p.rule);
    expect(rules({ status: "email" })).toContain("system.status");
    expect(rules("telegram-bot")).toContain("system.format");
    expect(rules({ status: "ready" })).toContain("system.format");
    expect(rules({ status: "none", provider: "telegram" })).toContain("system.format");
    expect(rules({ status: "ready", provider: "Telegram Bot" })).toContain("system.id");
    expect(rules({ status: "ready", provider: "telegram", channel: "x" })).toContain("system.key");
    const { alert: _, ...without } = doc();
    expect(checkSystem(without).length).toBeGreaterThan(0);
  });
});
