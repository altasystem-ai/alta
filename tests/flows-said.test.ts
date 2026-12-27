// What a step says to people, in English and in French (alta-flow-0.1 §5.3, RFC 0096): its note, its refusal, why it failed.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cutSaid, mapSaid, readSaid, saidIn } from "../core/flows/said";
import { begin, parseAnswer, runError, settle, startRun, type Outcome } from "../core/flows/run";
import { runEvents } from "../core/events/run-events";
import type { Flow } from "../core/flows/flow";
import { doScript } from "../server/flows/doers.mjs";

const T = "2026-12-27T10:00:00Z";
const both = { en: "14 pages read", fr: "14 pages lues" };

describe("what is said", () => {
  it("is both languages, or one string for words that are the same in both; anything else is nothing", () => {
    expect(readSaid(both)).toEqual(both);
    expect(readSaid("mm/writer")).toBe("mm/writer");
    for (const v of [{ en: "only English" }, { en: "x", fr: " " }, "", 3, null, ["a"]]) expect(readSaid(v)).toBeUndefined();
  });
  it("is read in the reader's language, and changed or cut in each", () => {
    expect([saidIn(both, "fr"), saidIn(both, "fr-CA"), saidIn(both, "en"), saidIn(both, "de"), saidIn("x", "fr")]).toEqual(["14 pages lues", "14 pages lues", "14 pages read", "14 pages read", "x"]);
    expect(cutSaid(both, 8)).toBe("14 pages");
    expect(mapSaid("down", (w, l) => (l === "fr" ? `a : ${w}` : `a: ${w}`))).toEqual({ en: "a: down", fr: "a : down" });
  });
});

describe("an answer", () => {
  it("gives its note and its refusal in both languages; one language alone is no note", () => {
    expect(parseAnswer(JSON.stringify({ note: both }), false)).toEqual({ ok: true, note: both });
    expect(parseAnswer('{"note":{"en":"only English"}}', false)).toEqual({ ok: true });
    expect(parseAnswer('{"refused":{"en":"not mine","fr":"pas à moi"}}', false)).toEqual({ ok: false, refused: true, error: { en: "not mine", fr: "pas à moi" } });
  });
});

const flow = { format: "alta.flow/0.1", id: "one", version: "1.0.0", title: { en: "One", fr: "Un" }, inputs: {}, steps: [{ id: "read", by: "agent", agent: "a", title: { en: "Read", fr: "Lire" }, brief: "b.md" }] } as unknown as Flow;
const ended = (o: Outcome) => { const r = begin(flow, startRun(flow, "20261227-said01", {}, T), "read", T); return { before: r, after: settle(flow, r, "read", o, T) }; };

describe("a run", () => {
  it("keeps why it failed and the step that comes from apart; a log says them together, an event in English", () => {
    const { before, after } = ended({ ok: false, error: { en: "no network", fr: "pas de réseau" }, final: true });
    expect(after).toMatchObject({ state: "failed", failedStep: "read", error: { en: "no network", fr: "pas de réseau" } });
    expect(runError(after)).toEqual({ en: "read: no network", fr: "read : pas de réseau" });
    expect(runEvents(flow, before, after).find(e => e.name === "flow.run.failed")!.data).toMatchObject({ error: "read: no network" });
    expect(runError(ended({ ok: false, refused: true, error: "x" }).after)).toEqual({ en: "read refused: x", fr: "read refusée : x" });
  });
});

describe("a script that fails", () => {
  const why = async (body: string) => {
    const dir = mkdtempSync(join(tmpdir(), "alta-said-"));
    mkdirSync(join(dir, "scripts"));
    writeFileSync(join(dir, "scripts/s.mjs"), body);
    return (await doScript({ flowDir: dir, step: { run: "scripts/s.mjs" }, input: { run: "r", step: "s", round: 1, dir }, timeoutMs: 20_000, parse: () => ({ ok: true }) } as any) as any).error;
  };
  it("says why in both languages on its last line, before anything on its standard error", async () => {
    expect(await why(`console.error("trace"); console.log(JSON.stringify({ error: { en: "no town", fr: "aucune ville" } })); process.exit(1);`)).toEqual({ en: "no town", fr: "aucune ville" });
    expect(await why(`console.error("no network"); console.log('{"error":{"en":"half"}}'); process.exit(1);`)).toBe("no network");
    expect(await why(`process.exit(3);`)).toEqual({ en: "scripts/s.mjs exited with 3", fr: "scripts/s.mjs s'est arrêté avec le code 3" });
  });
});
