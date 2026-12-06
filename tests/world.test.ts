import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { layout } from "../core/layout/layout";
import { normalize } from "../core/worldmodel/normalize";

const demo = JSON.parse(readFileSync(join(__dirname, "../content/demo/system-map.demo.json"), "utf8"));

describe("world model", () => {
  const w = normalize(demo, { demo: true });
  it("reads every module, agent and automation of the map", () => {
    expect(w.entities.filter(e => e.kind === "agent").map(e => e.role).sort()).toEqual(["architect", "guardian", "operator", "reviewer"]);
    expect(w.entities.find(e => e.kind === "core")?.state).toBe("running");
    expect(w.entities.filter(e => e.kind.startsWith("automation"))).toHaveLength(8);
    expect(w.entities.find(e => e.id === "module:google")?.kind).toBe("account");
    expect(w.entities.find(e => e.id === "module:remarkable")?.state).toBe("available");
    expect(w.entities.find(e => e.id === "module:briefing")?.notes).toContain("check: no tablet linked");
  });
  // P0b (PLAN-V2 §1.2 point 4): the invented shop is gone; the shop entity comes from the real catalog (extra).
  it("invents nothing: no shop without a source, every element counted", () => {
    expect(w.entities.find(e => e.kind === "market")).toBeUndefined();
    expect(w.counts.mock).toBe(0);
    expect(w.counts.total).toBe(w.entities.length);
  });
  it("adds entities from another real source, the map winning on a shared id", () => {
    const shop = { id: "market:store", kind: "market" as const, name: "store", state: "available" as const, prov: "declared" as const, src: { file: "content/catalog/index.json" } };
    const dup = { ...shop, id: "module:google", kind: "module" as const };
    const x = normalize(demo, { demo: true, extra: [shop, dup] });
    expect(x.entities.find(e => e.id === "market:store")?.prov).toBe("declared");
    expect(x.entities.filter(e => e.id === "module:google")).toHaveLength(1);
    expect(x.counts.declared).toBe(w.counts.declared + 1);
  });
  it("marks a missing core agent as having no source instead of hiding it", () => {
    const m = { ...demo, core_agents: demo.core_agents.filter((a: any) => a.id !== "guardian") };
    const g = normalize(m).entities.find(e => e.role === "guardian" && e.kind === "agent")!;
    expect(g.prov).toBe("mock");
    expect(g.state).toBe("unknown");
  });
  it("reads the Daemon from the map's daemon row (fresh install: its workspace, no automation of its own yet)", () => {
    const fresh = { ...demo, automations: [], daemon: {
      id: "main", name: "nova", name_src: { file: "~/.openclaw/openclaw.json", key: "agents.entries.main.identity.name" },
      workspace: { path: "~/.openclaw/workspace", present: true, measured_at: "2026-12-05T10:00:00Z", src: { probe: "workspace folder" } },
      src: { probe: "workspace folder" }, measured_at: "2026-12-05T10:00:00Z", prov: "measured" } };
    const d = normalize(fresh).entities.find(e => e.id === "agent:daemon")!;
    expect(d).toMatchObject({ prov: "measured", name: "nova", state: "running", src: { probe: "workspace folder" } });
    expect(normalize(fresh).counts.mock).toBe(0);
    // No workspace and no config: no source, said so. An older map without the row: from the automations only.
    const none = normalize({ ...fresh, daemon: { ...fresh.daemon, name: null, workspace: { ...fresh.daemon.workspace, present: false }, src: null, prov: "mock" } });
    expect(none.entities.find(e => e.id === "agent:daemon")).toMatchObject({ prov: "mock", name: "daemon", state: "unknown" });
    const old = normalize({ ...demo, automations: [] });
    expect(old.entities.find(e => e.id === "agent:daemon")?.prov).toBe("mock");
  });
  it("refuses another schema", () => {
    expect(() => normalize({ schema: "other/2" })).toThrow(/schema/);
  });
  it("computes the balance from the measured control pairs", () => {
    expect(w.balance.value).toBe(0.5);
  });
});

describe("layout", () => {
  const w = normalize(demo, { demo: true });
  it("is deterministic", () => {
    expect(JSON.stringify(layout(w))).toBe(JSON.stringify(layout(normalize(demo, { demo: true }))));
  });
  it("places every entity once, inside the bounds", () => {
    const l = layout(w);
    expect(l.placed).toHaveLength(w.entities.length);
    for (const p of l.placed) {
      expect(p.x).toBeGreaterThanOrEqual(l.bounds.minX - 1);
      expect(p.x).toBeLessThanOrEqual(l.bounds.maxX + 1);
      expect(p.y).toBeGreaterThanOrEqual(l.bounds.minY - 1);
      expect(p.y).toBeLessThanOrEqual(l.bounds.maxY + 1);
    }
  });
  it("links every outside element to the centre", () => {
    const l = layout(w);
    expect(l.links.filter(k => k.kind === "flow").map(k => k.from)).toContain("module:google");
  });
});

describe("a thing with no source, in the player's language", () => {
  const copy = (l: string) => JSON.parse(readFileSync(join(__dirname, `../content/copy/${l}.json`), "utf8"));
  it("its badge and its provenance come from the copy, in English and French (no word written in the client)", () => {
    for (const l of ["en", "fr"]) for (const k of ["ui.mockTag", "ui.mockLong", ...["measured", "stale", "declared", "example", "mock"].map(p => `ui.prov.${p}`)])
      expect(copy(l)[k], `${l} ${k}`).toBeTruthy();
    expect(copy("en")["ui.mockTag"]).toBe("NO SOURCE");
    expect(copy("fr")["ui.mockTag"]).toBe("SANS SOURCE");
    for (const f of ["client/world/view.ts", "client/ui/panel.ts"]) expect(readFileSync(join(__dirname, "..", f), "utf8")).not.toMatch(/MAQUETTE/);
  });
});
