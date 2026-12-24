// A proof that cannot be read for a long time does not stay silent (docs/standards/alta-chart-0.1.md §13, "The
// decision"): after 24 h of `unverifiable` readings in a row, the proof's object in the machine's document stays
// `unknown` with the reason `Unreadable` and a message that says since when; a pass or a fail clears it. It is not a
// failure: no incident, no repair, no journal line, nothing sent to the alert channel. A temporary home with the fakes,
// a simulated clock; `run` and `send` are fakes that only record.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { holds, withDefaults } from "../core/charts/values";
import { sandboxEnv } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const TARGET = "m-test02";
const H = 3600 * 1000;
const T = Date.parse("2026-12-08T03:00:00Z");

function installAltaOs() {
  const d = join(HOME, ".local/state/alta/charts/alta-os");
  mkdirSync(d, { recursive: true });
  const c = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8"));
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {} }));
}
const guardState = () => JSON.parse(readFileSync(join(HOME, ".local/state/alta/guard/state.json"), "utf8"));
const systemDoc = () => JSON.parse(readFileSync(join(HOME, ".local/state/alta/system.json"), "utf8"));
const ledgerText = () => { try { return readFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), "utf8"); } catch { return ""; } };
const object = (proof: string) => systemDoc().releases.find((r: any) => r.chart === "alta-os").objects.find((o: any) => o.id === `${TARGET}/machine/alta-os/proof/alive/${proof}`);

describe("a proof that cannot be read for 24 hours", () => {
  const unverifiable = async () => ({ status: "unverifiable" });
  const pass = async () => ({ status: "pass" });
  const ran: string[] = [];
  const sent: string[] = [];
  const run = async (r: { id: string }) => { ran.push(r.id); return { ok: true }; };
  const send = async (text: string) => { sent.push(text); return { ok: true, where: "channel" }; };
  let guard: any, proofs: string[];
  // Under `auto` with the machine switch on: a failure would run a safe repair; an unreadable proof must not.
  const round = (at: number, check = unverifiable) => guard.guardOnce({ caps: { repair: true }, now: at, check, run, send });

  beforeAll(async () => {
    installAltaOs();
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "${TARGET}"\n`);
    // The chart's own alive proofs this release reads: one whose `when` holds neither for its bindings nor for its
    // answers (the chart's defaults here: another agent's proofs) is left out.
    const chosen = withDefaults(JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8")).values);
    const read = new Set((await import("../server/lib/charts.mjs" as any)).installedChart("alta-os").chart.proofs.alive.filter((p: { when?: { value?: string } }) => !p.when?.value || holds(p.when as never, chosen)).map((p: { id: string }) => p.id));
    proofs = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8")).proofs.alive.map((p: { id: string }) => p.id).filter((id: string) => read.has(id));
    expect(proofs).toContain("ollama-up");
    guard = await import("../server/charts/guard.mjs" as any);
  });

  it("keeps the first unverifiable reading of the series in the guard's state, not in the document", async () => {
    const rows = await round(T);
    for (const p of proofs) {
      expect(rows.find((r: any) => r.proof === p)).toMatchObject({ status: "unverifiable" });
      expect(guardState().proofs[`alta-os/${p}`]).toMatchObject({ unreadableSince: T, failures: 0, incident: null });
      expect(object(p)).toMatchObject({ health: "unknown" });
      expect(object(p).reason).toBeUndefined();
    }
    expect(JSON.stringify(systemDoc())).not.toContain("unreadableSince");
  });

  it("at 23 h: no reason yet", async () => {
    await round(T + 12 * H);
    await round(T + 23 * H);
    for (const p of proofs) {
      expect(guardState().proofs[`alta-os/${p}`].unreadableSince).toBe(T);
      expect(object(p)).toMatchObject({ health: "unknown" });
      expect(object(p).reason).toBeUndefined();
    }
  });

  it("at 25 h: unknown, reason Unreadable, a message that says since when", async () => {
    await round(T + 25 * H);
    for (const p of proofs) {
      const o = object(p);
      expect(o).toMatchObject({ health: "unknown", reason: "Unreadable", message: `unreadable since ${new Date(T).toISOString()}` });
      expect(o.message).not.toMatch(/\b(you|your|tu|vous)\b/i);
    }
  });

  it("a round where the proof is not due keeps the reason", async () => {
    const rows = await round(T + 25 * H + 60_000);
    expect(rows.find((r: any) => r.proof === "need-ollama")).toMatchObject({ status: "not-due" });
    expect(object("need-ollama")).toMatchObject({ health: "unknown", reason: "Unreadable" });
  });

  it("a pass reading clears it", async () => {
    await round(T + 26 * H, pass);
    for (const p of proofs) {
      expect(guardState().proofs[`alta-os/${p}`].unreadableSince).toBeUndefined();
      expect(object(p)).toMatchObject({ health: "healthy" });
      expect(object(p).reason).toBeUndefined();
    }
    // A new series starts again from zero.
    await round(T + 27 * H);
    expect(guardState().proofs["alta-os/ollama-up"].unreadableSince).toBe(T + 27 * H);
    expect(object("ollama-up").reason).toBeUndefined();
  });

  it("a fail reading clears it too", async () => {
    await round(T + 52 * H);
    expect(object("ollama-up")).toMatchObject({ reason: "Unreadable" });
    await round(T + 53 * H, async () => ({ status: "fail" }));
    expect(guardState().proofs["alta-os/ollama-up"].unreadableSince).toBeUndefined();
    expect(object("ollama-up").reason).not.toBe("Unreadable");
  });

  it("all along: no repair ran, nothing was sent, no journal line", () => {
    expect(sent).toEqual([]);
    // The fail reading at 53 h is within the proof's grace: it writes no line either.
    expect(ledgerText()).toBe("");
    expect(ran).toEqual([]);
  });
});

describe("proofHealth, pure", () => {
  it("Unreadable from 24 h of unverifiable readings, also on a round where the proof is not due", async () => {
    const D = await import("../server/system/document.mjs" as any);
    const p = { id: "x" };
    const entry = (since: number) => ({ failures: 0, incident: null, lastAt: T + 25 * H, unreadableSince: since });
    expect(D.proofHealth(p, entry(T), { status: "unverifiable" }, T + 23 * H)).toEqual({ status: "unknown", readAt: new Date(T + 25 * H).toISOString() });
    expect(D.proofHealth(p, entry(T), { status: "unverifiable" }, T + 24 * H)).toMatchObject({ status: "unknown", reason: "Unreadable", message: `unreadable since ${new Date(T).toISOString()}` });
    expect(D.proofHealth(p, entry(T), { status: "not-due" }, T + 25 * H)).toMatchObject({ status: "unknown", reason: "Unreadable" });
    expect(D.proofHealth(p, entry(T), undefined, T + 25 * H)).toMatchObject({ reason: "Unreadable" });
  });
});
