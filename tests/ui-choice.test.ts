// The choice flow of the UI library (packages/ui-core/src/flows/choice.ts), on the real "Choose its mind" step of the
// Wake quest: the recommended first, the local model greyed on an 8 GB machine with the sentence that names what is
// short, never refused when the machine was not measured, hidden where its host does not hold, locked when kept.
import { describe, expect, it } from "vitest";
import branches from "../content/branches.json";
import type { Host } from "../core/platform/platform";
import type { Choice } from "../core/quests/standard";
import { choiceRows, gate, groupState, pickable } from "../packages/ui-core/src/index";

function wake(o: unknown): { steps: { id: string; choices?: Choice[] }[] } {
  if (Array.isArray(o)) { for (const x of o) { const r = wake(x); if (r) return r; } return undefined as never; }
  if (o && typeof o === "object") {
    const r = o as Record<string, unknown>;
    if (r.uid === "core.wake") return r as never;
    for (const v of Object.values(r)) { const x = wake(v); if (x) return x; }
  }
  return undefined as never;
}
const MIND = wake(branches).steps.find(s => s.id === "mind")!.choices!;
const GiB = 2 ** 30;
const mac = (memory?: number, extra: Partial<Host> = {}): Host => ({ os: "macos", arch: "arm64", mode: "local", has: [], ...(memory ? { machine: { memory: memory * GiB, disk: 200 * GiB, cpu: 8 } } : {}), ...extra });

describe("choices", () => {
  it("the recommended one comes first; all three on a big machine", () => {
    const rows = choiceRows(MIND, mac(64), undefined);
    expect(rows.map(r => r.choice.id)).toEqual(["claude", "codex", "local"]);
    expect(rows.map(r => r.state)).toEqual(["recommended", "available", "available"]);
  });
  it("greyed on an 8 GB machine, with what is short, in words", () => {
    const local = choiceRows(MIND, mac(8), undefined).find(r => r.choice.id === "local")!;
    expect(local).toMatchObject({ state: "off", off: "resources", short: ["memory"] });
    expect(local.why).toEqual({ en: "Needs 16 GB of memory (this machine: 8 GB).", fr: "Il faut 16 Go de mémoire (cette machine : 8 Go)." });
    expect(pickable(choiceRows(MIND, mac(8), undefined), "local")).toBe(false);
    expect(pickable(choiceRows(MIND, mac(8), undefined), "claude")).toBe(true);
  });
  it("a machine that was not measured refuses nothing", () => {
    expect(choiceRows(MIND, mac(), undefined).every(r => r.state !== "off")).toBe(true);
    expect(gate({ memory: "16Gi" }, mac()).state).toBe("unmeasured");
  });
  it("off by host: the trial says its own reason", () => {
    const local = choiceRows(MIND, mac(64, { mode: "hosted", tier: "free" }), undefined).find(r => r.choice.id === "local")!;
    expect(local).toMatchObject({ state: "off", off: "hosted" });
    expect((local.why as { en: string }).en).toMatch(/bigger machine than this trial/);
  });
  it("picked, dimmed, locked", () => {
    const rows = choiceRows(MIND, mac(64), "codex");
    expect(rows.map(r => r.state)).toEqual(["dimmed", "picked", "dimmed"]);
    expect(groupState("codex", {})).toBe("picked");
    expect(groupState("codex", { locked: true })).toBe("locked");
    expect(groupState(undefined, { picking: true })).toBe("picking");
    expect(pickable(rows, "claude", true)).toBe(false);
  });
  it("a gate: ok, short", () => {
    expect(gate({ memory: "16Gi", disk: "10Gi" }, mac(64)).state).toBe("ok");
    expect(gate({ memory: "16Gi", disk: "10Gi" }, mac(8)).short.map(s => s.key)).toEqual(["memory"]);
  });
});
