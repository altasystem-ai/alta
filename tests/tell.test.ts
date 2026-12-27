// Telling (RFC 0004 §5h, D12; server/charts/tell.mjs), in a temporary home with the fakes: the guard's lines in the
// local inbox, in words; on the external channel a message at once only when a person must act (a todo) or the guard
// stops (gives up, flaps, pauses), never twice for the same incident, and one daily summary of the repairs that
// succeeded, nothing when there were none; the `told` lines; `lastRepair` in the document. No message leaves this
// machine: every round's `send` is a fake, and under ALTA_SANDBOX=1 the default channel is off. No repair runs.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const TARGET = "m-tell01";
const M = 60_000, H = 60 * M;
const T = Date.parse("2026-12-08T03:00:00Z");
const ledger = () => { try { return readFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)); } catch { return []; } };
const systemDoc = () => JSON.parse(readFileSync(join(HOME, ".local/state/alta/system.json"), "utf8"));
const proofObject = (proof: string) => `${TARGET}/machine/alta-os/proof/alive/${proof}`;

function setup(language: string) {
  const d = join(HOME, ".local/state/alta/charts/alta-os");
  mkdirSync(d, { recursive: true });
  const c = chartAt(join(ROOT, "engine/chart.json"));
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {} }));
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "${TARGET}"\n`);
  writeFileSync(join(HOME, ".config/alta/onboarding.json"), JSON.stringify({ language, timezone: "UTC" }));
}

describe("telling", () => {
  const fail = async (c: any) => ({ status: ["database", "instructions", "automations", "disk"].includes(c?.type) || ["openclaw", "memory"].includes(c?.id) ? "pass" : "fail" });
  const pass = async () => ({ status: "pass" });
  const ollamaOnly = (ok: boolean) => async (c: any) => (c?.type === "service" || JSON.stringify(c).includes("ollama") ? { status: ok ? "pass" : "fail" } : { status: "pass" });
  const ran: string[] = [];
  const run = async (r: { id: string }) => { ran.push(r.id); return { ok: true }; };
  const sent: string[] = [];
  let down = false;
  const send = async (text: string) => { if (down) return { ok: false }; sent.push(text); return { ok: true, where: "telegram-bot" }; };
  let guard: any, tell: any, G: any;
  const round = (at: number, check = fail) => guard.guardOnce({ caps: { repair: true }, now: at, check, run, send });

  beforeAll(async () => {
    setup("English");
    guard = await import("../server/charts/guard.mjs" as any);
    tell = await import("../server/charts/tell.mjs" as any);
    G = await import("../server/charts/grants.mjs" as any);
  });

  it("under ALTA_SANDBOX=1 the default channel is off: nothing can leave the machine", () => {
    expect(process.env.ALTA_SANDBOX).toBe("1");
    expect(tell.channelSender()).toBeNull();
  });

  it("a todo opens: one message at once, in words, addressed to nobody; one told line; never twice", async () => {
    await round(T);
    expect(sent).toEqual([]);
    await round(T + 5 * M);
    const asked = ledger().filter(l => l.result === "asked" && l.reason === "not-safe");
    expect(asked.length).toBeGreaterThan(0);
    expect(sent).toHaveLength(asked.length);
    const claude = sent.find(s => /a person must act/.test(s));
    expect(claude).toBeDefined();
    for (const s of sent) {
      expect(s).not.toMatch(/\b(you|your)\b/i);
      expect(s).not.toMatch(/need-claude|alta-os\b|m-tell01/);
    }
    const told = ledger().filter(l => l.result === "told");
    expect(told).toHaveLength(asked.length);
    expect(told[0]).toMatchObject({ marker: "TOLD", where: "telegram-bot", about: "todo", chart: "alta-os", target: TARGET });
    expect(told.every(t => !("text" in t))).toBe(true);
    const n = sent.length;
    await round(T + 10 * M);
    await round(T + 15 * M);
    expect(sent.filter(s => /a person must act/.test(s))).toHaveLength(asked.length);
    expect(sent.length).toBe(n + sent.slice(n).filter(s => !/a person must act/.test(s)).length);
  });

  it("a repair that runs is not sent at once: it is in the local inbox, new", async () => {
    expect(ran).toContain("restart-ollama");
    expect(sent.some(s => /restarted at/.test(s) && /checking/.test(s))).toBe(false);
    const R = await import("../server/routes/repairs.mjs" as any);
    const box = R.view().inbox;
    const r = box.find((x: any) => x.result === "ran" && x.proof === "ollama-up");
    expect(r).toMatchObject({ kind: "repair", chart: "alta-os", new: true, object: proofObject("ollama-up") });
    expect(r.text.en).toMatch(/restarted at \d\d:\d\d, checking\./);
    expect(r.text.fr).toMatch(/redémarré à \d\d:\d\d, vérification en cours\./);
    expect(box.find((x: any) => x.kind === "todo")).toMatchObject({ new: false });
  });

  it("the guard gives up: one stop message at once, never twice", async () => {
    await round(T + 20 * M);
    await round(T + 25 * M);
    const gave = ledger().filter(l => l.result === "gave-up" && l.proof === "ollama-up");
    expect(gave).toHaveLength(1);
    const allGave = ledger().filter(l => l.result === "gave-up").length;
    const stops = sent.filter(s => /after the repairs tried/.test(s));
    expect(stops).toHaveLength(allGave);
    expect(stops[0]).toMatch(/tried again every 6 hours; a person should look\./);
    expect(ledger().filter(l => l.result === "told" && l.about === "stop" && l.proof === "ollama-up")).toHaveLength(1);
    await round(T + 30 * M);
    expect(sent.filter(s => /after the repairs tried/.test(s))).toHaveLength(allGave);
  });

  it("a success is not sent at once; lastRepair is the object's last repair line", async () => {
    const n = sent.length;
    await round(T + 35 * M, pass);
    expect(sent).toHaveLength(n);
    const fixed = ledger().filter(l => l.result === "fixed" && l.proof === "ollama-up");
    expect(fixed).toHaveLength(1);
    const obj = systemDoc().releases.find((r: any) => r.chart === "alta-os").objects.find((x: any) => x.id === proofObject("ollama-up"));
    expect(obj.lastRepair).toEqual({ at: fixed[0].at, repair: "restart-ollama", kind: "service.restart", result: "fixed" });
  });

  it("the daily summary: from 08:00, once, the repairs that succeeded; a told line with the count", async () => {
    const n = sent.length;
    await round(T + 4 * H, pass);                       // 07:00 UTC: not yet
    expect(sent).toHaveLength(n);
    await round(T + 5 * H, pass);                       // 08:00 UTC
    expect(sent).toHaveLength(n + 1);
    const fixed = ledger().filter(l => l.result === "fixed");
    expect(sent.at(-1)).toMatch(new RegExp(`^Automatic repairs since the last summary: ${fixed.length} succeeded\\.\\n- `));
    expect(sent.at(-1)).toMatch(/restarted at \d\d:\d\d, works again\./);
    expect(ledger().filter(l => l.result === "told" && l.about === "summary").at(-1)).toMatchObject({ where: "telegram-bot", count: fixed.length, upTo: fixed.at(-1).at });
    await round(T + 6 * H, pass);
    expect(sent).toHaveLength(n + 1);
  });

  it("a day with no repair that succeeded: no summary", async () => {
    const n = sent.length;
    await round(T + 29 * H, pass);                      // the next day, 08:00 UTC
    await round(T + 30 * H, pass);
    expect(sent).toHaveLength(n);
  });

  it("the circuit breaker's pause is told once; the owner's own pause is not sent", async () => {
    const n = sent.length;
    G.setPaused(true);
    await round(T + 31 * H, ollamaOnly(false));
    await round(T + 31 * H + 5 * M, ollamaOnly(false));
    expect(sent).toHaveLength(n);
    expect(ledger().filter(l => l.result === "asked" && l.reason === "paused").length).toBeGreaterThan(0);
    G.setPaused(false);
    const now = T + 32 * H;
    const line = { verb: "repair", at: new Date(now).toISOString(), chart: "alta-os", proof: "ollama-up", result: "paused", reason: "circuit-breaker" };
    writeFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), JSON.stringify(line) + "\n", { flag: "a" });
    await tell.tellRound({ now: now + 1000, send });
    await tell.tellRound({ now: now + 2000, send });
    const paused = sent.slice(n).filter(s => /^Automatic repairs paused/.test(s));
    expect(paused).toHaveLength(1);
    expect(paused[0]).toMatch(/alta repairs resume/);
  });

  it("a channel that fails: the message waits and leaves once, at the next round that can send", async () => {
    const now = T + 33 * H;
    const line = { verb: "repair", at: new Date(now).toISOString(), chart: "alta-os", proof: "mind-up", result: "gave-up", reason: "RepairGaveUp" };
    writeFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), JSON.stringify(line) + "\n", { flag: "a" });
    const n = sent.length;
    down = true;
    expect(await tell.tellRound({ now: now + 1000, send })).toMatchObject({ sent: [], pending: 1 });
    down = false;
    expect(await tell.tellRound({ now: now + 2000, send })).toMatchObject({ sent: [{ about: "stop", where: "telegram-bot" }], pending: 0 });
    await tell.tellRound({ now: now + 3000, send });
    expect(sent).toHaveLength(n + 1);
  });

  it("no channel: nothing leaves, nothing is told, the inbox still has the line", async () => {
    const now = T + 34 * H;
    const line = { verb: "repair", at: new Date(now).toISOString(), chart: "alta-os", proof: "gateway-up", result: "gave-up", reason: "RepairGaveUp" };
    writeFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), JSON.stringify(line) + "\n", { flag: "a" });
    const told = ledger().filter(l => l.result === "told").length;
    expect(await tell.tellRound({ now: now + 1000, send: null })).toMatchObject({ sent: [], pending: 0 });
    expect(ledger().filter(l => l.result === "told")).toHaveLength(told);
    const R = await import("../server/routes/repairs.mjs" as any);
    expect(R.view().inbox[0]).toMatchObject({ at: line.at, kind: "stop", new: true });
  });

  it("the owner saw the inbox: one told line where inbox, and nothing is new any more", async () => {
    expect(await tell.markSeen(T + 35 * H)).toMatchObject({ ok: true });
    expect(ledger().at(-1)).toMatchObject({ result: "told", where: "inbox", about: "seen" });
    const R = await import("../server/routes/repairs.mjs" as any);
    expect(R.view().inbox.every((x: any) => x.new === false)).toBe(true);
    await tell.markSeen(T + 36 * H);
    expect(ledger().filter(l => l.where === "inbox")).toHaveLength(1);
  });
});

describe("the words", () => {
  let tell: any;
  beforeAll(async () => { tell = await import("../server/charts/tell.mjs" as any); });
  const words = { chart: { en: "Morning brief", fr: "Point du matin" }, proof: () => ({ en: "Ollama answers", fr: "Ollama répond" }), repair: () => null };
  const at = "2026-12-07T14:02:00Z";

  it("each kind of line, in English and French, impersonal, with the owner's time", () => {
    const ran = tell.lineText({ at, chart: "c", proof: "p", repair: "r", kind: "service.restart", result: "fixed" }, words, "UTC");
    expect(ran).toEqual({ en: "Morning brief · Ollama answers: restarted at 14:02, works again.", fr: "Point du matin · Ollama répond : redémarré à 14:02, fonctionne à nouveau." });
    const todo = tell.lineText({ at, chart: "c", proof: "p", result: "asked", reason: "not-safe", class: "money" }, words, "UTC");
    expect(todo.en).toBe("Morning brief · Ollama answers fails (14:02): the repair may cost money: it waits for a yes.");
    const flap = tell.lineText({ at, chart: "c", proof: "p", result: "asked", reason: "flapping" }, words, "Europe/Paris");
    expect(flap.fr).toMatch(/à 15:02/);
    for (const x of [ran, todo, flap]) for (const s of [x.en, x.fr]) expect(s).not.toMatch(/\b(you|your|tu|ton|ta|tes|vous|votre)\b/i);
  });

  it("the summary in French", () => {
    const fixed = [{ at, chart: "c", proof: "p", repair: "r", kind: "model.pull", result: "fixed" }, { at, chart: "c", proof: "p", repair: "r", kind: "service.restart", result: "fixed" }];
    expect(tell.summaryText(fixed, "fr", { words: () => words, zone: "UTC" })).toBe(
      "Réparations automatiques depuis le dernier résumé : 2 réussies.\n- Point du matin · Ollama répond : modèle téléchargé à nouveau à 14:02, fonctionne à nouveau.\n- Point du matin · Ollama répond : redémarré à 14:02, fonctionne à nouveau.");
  });

  it("a line of another space takes the words of that space's instance, in the inbox and in a message", async () => {
    const asked: unknown[] = [];
    const lookup = (id: string, space?: string) => (asked.push([id, space]), space === "lune" ? { chart: { title: { en: "Morning brief", fr: "Point du matin" } } } : null);
    expect(tell.chartWords("c", "lune", lookup).chart.en).toBe("Morning brief");
    expect(tell.chartWords("c", undefined, lookup).chart).toBeNull();
    const line = { verb: "repair", at, chart: "c", result: "fixed", kind: "service.restart" };
    const per = (c: string, space?: string) => ({ ...words, proof: () => null, chart: { en: `${c} of ${space ?? "default"}`, fr: c } });
    expect(tell.inbox([line, { ...line, space: "lune" }], { words: per, zone: "UTC" }).map((x: any) => x.text.en)).toEqual(["c of lune: restarted at 14:02, works again.", "c of default: restarted at 14:02, works again."]);
    expect(tell.summaryText([{ ...line, space: "lune" }], "en", { words: per, zone: "UTC" })).toContain("c of lune");
  });

  it("lastRepair: the last line naming a repair of each object, a known kind only", () => {
    const m = tell.lastRepairs([
      { object: "o1", at, repair: "r", kind: "service.restart", result: "ran" },
      { object: "o1", at: "2026-12-07T14:03:00Z", repair: "r", kind: "service.restart", result: "fixed" },
      { object: "o1", at: "2026-12-07T14:04:00Z", result: "told" },
      { object: "o2", at, repair: "r", kind: "not.a-kind", result: "ran" },
    ]);
    expect(m.get("o1")).toEqual({ at: "2026-12-07T14:03:00Z", repair: "r", kind: "service.restart", result: "fixed" });
    expect(m.has("o2")).toBe(false);
  });

  it("the owner's language: French from the answers file", () => {
    writeFileSync(join(HOME, ".config/alta/onboarding.json"), JSON.stringify({ language: "French", timezone: "UTC" }));
    expect(tell.ownerLang()).toBe("fr");
    rmSync(join(HOME, ".config/alta/onboarding.json"));
    expect(tell.ownerLang()).toBe("en");
  });
});
