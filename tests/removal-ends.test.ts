// A removal that ran to its last step ends even when its page went away before seeing it proven: the server forgets
// the chart a while after (server/charts/conditions.mjs undoEnded), and a forget asked afterwards says it is done.
import { cpSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "./helpers/server";

const HOME = mkdtempSync(join(tmpdir(), "alta-removal-ends-"));
process.env.ALTA_USER_HOME = HOME;
process.env.ALTA_FORGET_AFTER_MS = "50";
const rel = join(HOME, ".local/state/alta/spaces/default/charts/morning-brief/release.json");

describe("the end of a removal", () => {
  it("is reached by the server when no page forgets the chart", async () => {
    const kept = join(HOME, "kept/morning-brief");
    cpSync(join(ROOT, "examples/chart-agent/morning-brief"), kept, { recursive: true });
    mkdirSync(join(rel, ".."), { recursive: true });
    writeFileSync(rel, JSON.stringify({ chart: "morning-brief", version: "0.4.0", revision: 1, kept, folder: join(HOME, "gone"), values: {}, removing: true }));
    const { undoEnded } = await import("../server/charts/conditions.mjs" as any);
    const { forget } = await import("../server/lib/releases.mjs" as any);
    // One step of two: nothing is forgotten.
    expect(undoEnded({ undo: { chart: "morning-brief", step: "undo-auto-morning-brief" } }, { state: "ok" })).toBeTruthy();
    await new Promise(r => setTimeout(r, 200));
    expect(existsSync(rel)).toBe(true);
    // The last one, and no page: forgotten a moment later.
    expect(undoEnded({ undo: { chart: "morning-brief", step: "undo-agent-brief" } }, { state: "ok" })).toBeTruthy();
    expect(existsSync(rel)).toBe(true);
    await new Promise(r => setTimeout(r, 300));
    expect(existsSync(rel)).toBe(false);
    expect(forget("morning-brief")).toMatchObject({ ok: true, already: true });
  });
});
