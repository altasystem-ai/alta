// The Alta tool `memory.use` on OpenClaw (docs/standards/alta-runtime-0.1.md §3.7, §6): the tool `alta_memory` of the
// plugin alta-link. An agent that may remember has a tool that really writes, in its own folder only, without
// `fs.write`. Played on a temporary folder and a fake of OpenClaw's plugin API.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { nativeLists, translateTools } from "../core/runtimes/tools";
import { readJson } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const M = await import("../runtimes/openclaw/plugin/memory.mjs" as any);
const plugin = (await import("../runtimes/openclaw/plugin/index.mjs" as any)).default;
const json = (p: string) => readJson(join(ROOT, p));
const folder = () => mkdtempSync(join(tmpdir(), "alta-memory-"));
const at = new Date("2026-12-24T08:00:00Z");

describe("the memory of an agent on OpenClaw", () => {
  it("keeps a note, reads it in the next conversation, forgets it", () => {
    const ws = folder(), file = join(ws, "MEMORY.md");
    expect(M.useMemory(ws, { action: "read" })).toEqual({ ok: true, text: "Nothing kept yet." });
    expect(M.useMemory(ws, { action: "keep", note: "  Left knee\n hurts " }, at)).toEqual({ ok: true, text: "Kept: Left knee hurts" });
    expect(readFileSync(file, "utf8")).toMatch(/^# Memory\n\n.+\n\n- 2026-12-24: Left knee hurts\n$/);
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(M.useMemory(ws, { action: "keep", note: "Left knee hurts" }).text).toBe("Already kept: Left knee hurts");
    expect(M.useMemory(ws, { action: "read" }).text).toContain("Left knee hurts");
    expect(M.useMemory(ws, { action: "forget", note: "knee" }).ok).toBe(false);
    expect(M.useMemory(ws, { action: "forget", note: "Left knee hurts" }).ok).toBe(true);
    expect(M.useMemory(ws, { action: "read" }).text).not.toContain("knee");
    expect(readdirSync(ws)).toEqual(["MEMORY.md"]);
  });

  it("leaves what was already in the file, and never says a note is kept when it is not", () => {
    const ws = folder(), file = join(ws, "MEMORY.md");
    writeFileSync(file, "# Mine\n\nWritten by hand.");
    expect(M.useMemory(ws, { action: "keep", note: "Likes yoga" }, at).ok).toBe(true);
    expect(readFileSync(file, "utf8")).toBe("# Mine\n\nWritten by hand.\n- 2026-12-24: Likes yoga\n");
    for (const p of [undefined, {}, { action: "keep" }, { action: "keep", note: "x".repeat(501) }, { action: "drop", note: "x" }]) expect(M.useMemory(ws, p).ok).toBe(false);
    writeFileSync(file, "x".repeat(M.FILE_MAX));
    expect(M.useMemory(ws, { action: "keep", note: "one more" })).toMatchObject({ ok: false, text: expect.stringMatching(/^Not kept/) });
    expect(M.useMemory(undefined, { action: "read" }).ok).toBe(false);
  });

  it("never follows a link or a folder put in place of the file", () => {
    const ws = folder(), out = join(folder(), "other.md"), ws2 = folder();
    writeFileSync(out, "someone else's"); symlinkSync(out, join(ws, "MEMORY.md")); mkdirSync(join(ws2, "MEMORY.md"));
    for (const w of [ws, ws2]) for (const action of ["read", "keep"]) expect(M.useMemory(w, { action, note: "x" }).ok).toBe(false);
    expect(readFileSync(out, "utf8")).toBe("someone else's");
  });

  it("is one optional tool, declared in the plugin's manifest, that works in the agent's own folder", async () => {
    const got: any[] = [], state = folder(), ws = folder();
    plugin.register({ registrationMode: "full", on: () => {}, registerGatewayMethod: () => {}, registerInteractiveHandler: () => {}, registerTool: (f: any, o: any) => { if (o.name === "alta_memory") got.push([f, o]); },
      runtime: { config: { current: () => ({}) }, state: { resolveStateDir: () => state }, events: { onAgentEvent: () => () => {} } } });
    expect(got).toHaveLength(1);
    const [factory, opts] = got[0], declared = json("runtimes/openclaw/plugin/openclaw.plugin.json");
    expect(opts).toMatchObject({ name: "alta_memory", optional: true, promptGuidance: expect.stringContaining("before you answer") });
    expect(declared.contracts.tools).toContain("alta_memory");
    expect(declared.toolMetadata.alta_memory.optional).toBe(true);
    const tool = factory({ agentId: "guide", workspaceDir: ws });
    expect(tool.catalogMode).toBe("direct-only");
    expect(await tool.execute("1", { action: "keep", note: "Left knee hurts" })).toMatchObject({ details: { ok: true } });
    expect(existsSync(join(ws, "MEMORY.md"))).toBe(true);
    expect(await tool.execute("2", { action: "keep" })).toMatchObject({ isError: true });
  });

  it("goes to the agents that allow memory.use, without the right to write files, and to no other", () => {
    const manifest = json("runtimes/openclaw/runtime.json"), tools = json("modules/spirit-guide/chart.json").agents[0].permissions.tools;
    const lists = nativeLists(tools, manifest);
    expect(lists.allow).toContain("alta_memory");
    expect(lists.deny).toEqual(expect.arrayContaining(["write", "edit"]));
    expect(translateTools(tools, manifest).narrowed).not.toContain("memory.use");
    expect(nativeLists({ allow: ["fs.read"] }, manifest).allow).not.toContain("alta_memory");
  });
});
