// Reserved id prefixes (decision D6, docs/oss/MARKETPLACE-MODERATION.md#ids): `alta lint`, the index check (and so
// `alta repo index` and `alta repo update`) and the charts repository's check-pr refuse them, with one list.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { chartProblems, RESERVED_PREFIXES } from "../core/charts/chart";
import { checkIndex } from "../core/charts/index-format";
import { RESERVED_PREFIXES as PR_PREFIXES } from "../registry/tools/check-pr.mjs";

const fixture = () => JSON.parse(readFileSync(new URL("../examples/charts-repo/index.json", import.meta.url), "utf8"));
const minimal = () => JSON.parse(readFileSync(new URL("../examples/minimal/my-chart/chart.json", import.meta.url), "utf8"));

describe("reserved id prefixes", () => {
  it("one list, the decided one, in core and in check-pr", () => {
    expect([...RESERVED_PREFIXES]).toEqual(["alta-", "core-", "openclaw-", "claude-", "official-"]);
    expect(PR_PREFIXES).toEqual([...RESERVED_PREFIXES]);
  });

  it("alta lint refuses a community chart with a reserved prefix, and lets Alta's own charts keep theirs", () => {
    for (const p of RESERVED_PREFIXES) {
      const c = { ...minimal(), origin: "community", id: `${p}notes` };
      expect(chartProblems(c).filter(x => x.rule === "chart.id" && /reserved/.test(x.msg)), p).toHaveLength(1);
    }
    expect(chartProblems({ ...minimal(), origin: "community", id: "my-alta-notes" }).filter(x => x.rule === "chart.id")).toEqual([]);
    const engine = JSON.parse(readFileSync(new URL("../engine/chart.json", import.meta.url), "utf8"));
    expect(engine.origin).toBe("alta");
    expect(chartProblems(engine, { folder: undefined }).filter(x => x.rule === "chart.id")).toEqual([]);
  });

  it("an index lists a reserved id only for an official publisher in an official repository", () => {
    const ix = fixture();
    const [id] = Object.keys(ix.charts);
    const off = `official-${id}`;
    ix.charts[off] = ix.charts[id];
    delete ix.charts[id];
    expect(checkIndex(ix).some(p => /prefix official- is reserved/.test(p))).toBe(true);
    const pub = ix.charts[off].publisher;
    ix.repo.tier = "official"; ix.publishers[pub].tier = "official";
    expect(checkIndex(ix).some(p => /is reserved/.test(p))).toBe(false);
  });
});
