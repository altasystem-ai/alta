// An alive proof whose `when` names a need is kept only while the release binds that need to a provider it lists
// (docs/standards/alta-chart-0.1.md §12): alta-os reads `ollama-up` for local embeddings and `ollama-up-mind` for a
// local mind, and neither on a machine that thinks with Claude and indexes with a cloud provider.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { expandChart } from "../core/charts/bindings";
import { chartProblems } from "../core/charts/chart";
import type { Binding } from "../core/charts/needs";

const os = JSON.parse(readFileSync(join(import.meta.dirname, "..", "engine/chart.json"), "utf8"));
const b = (need: string, provider: string): Binding => ({ need, provider, status: "met" } as Binding);
const alive = (binds: Binding[]) => (expandChart(os, Object.fromEntries(binds.map(x => [x.need, x])), { runtime: "openclaw" }).proofs?.alive ?? []).map(a => a.id);

describe("an alive proof under a need's when", () => {
  it("alta-os lints with both Ollama proofs", () => {
    expect(chartProblems(os).filter(p => p.level !== "warning")).toEqual([]);
  });
  it("cloud embeddings and a Claude mind: no Ollama proof is read", () => {
    const ids = alive([b("mind", "claude"), b("embeddings", "openai")]);
    expect(ids).not.toContain("ollama-up");
    expect(ids).not.toContain("ollama-up-mind");
  });
  it("local embeddings: ollama-up only", () => {
    const ids = alive([b("mind", "claude"), b("embeddings", "ollama")]);
    expect(ids).toContain("ollama-up");
    expect(ids).not.toContain("ollama-up-mind");
  });
  it("a local mind and cloud embeddings: ollama-up-mind only", () => {
    const ids = alive([b("mind", "local"), b("embeddings", "voyage")]);
    expect(ids).toContain("ollama-up-mind");
    expect(ids).not.toContain("ollama-up");
  });
  it("Ollama for both needs: one proof, read once, so a failure restarts Ollama once", () => {
    const ids = alive([b("mind", "local"), b("embeddings", "ollama")]);
    expect(ids).toContain("ollama-up");
    expect(ids).not.toContain("ollama-up-mind");
  });
  it("a when without is holds whenever the need is bound", () => {
    const c = { ...os, proofs: { ...os.proofs, alive: [{ id: "x", check: { type: "service", id: "ollama" }, when: { need: "alert" } }] } };
    expect((expandChart(c, { alert: b("alert", "telegram") }, { runtime: "openclaw" }).proofs?.alive ?? []).map(a => a.id)).toContain("x");
    expect((expandChart(c, {}, { runtime: "openclaw" }).proofs?.alive ?? []).map(a => a.id)).not.toContain("x");
  });
});
