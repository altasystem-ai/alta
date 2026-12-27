// The consent of a chart's threads (RFC 0023 §9): per agent, whom it may ask, who may ask it, the work it takes and its
// limits, with the agents of the space it reaches now, in English and French; and the block `alta template` suggests.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { planConsent } from "../core/charts/plan";
import { threadsConsentLines, threadsTemplate } from "../core/charts/threads";
import { chartAt } from "./helpers/charts";

const ROOT = join(__dirname, "..");
const chartOf = (p: string) => chartAt(join(ROOT, p, "chart.json"));
const LEAD = chartOf("examples/threads/lead");
const WRITER = chartOf("examples/threads/writer");

describe("the consent of threads", () => {
  it("names whom each agent may ask and who may ask it, with the agents of the space now", () => {
    const lines = threadsConsentLines(WRITER, { peers: [{ chart: "lead", agent: "director", role: "lead", name: { en: "Director", fr: "Directeur" } }] });
    expect(lines.en).toEqual([
      "Writer:",
      "- Can ask for work from: the lead agent of the space (Director).",
      "- Can be asked by: the lead agent of the space (Director).",
      "- Takes this work: Draft a post.",
      "- Can open up to 20 threads a day, 6 turns each.",
    ]);
    expect(lines.fr).toEqual([
      "Rédacteur :",
      "- Peut demander du travail à : l'agent responsable de l'espace (Directeur).",
      "- Peut recevoir des demandes de : l'agent responsable de l'espace (Directeur).",
      "- Accepte ce travail : Rédiger un post.",
      "- Peut ouvrir jusqu'à 20 échanges par jour, 6 tours chacun.",
    ]);
  });

  it("a chart peer is named by its title; a runtime without MCP opens no thread", () => {
    const c = { id: "x", agents: [{ id: "a", name: { en: "A", fr: "A" }, threads: { open: [{ chart: "video" }], limits: { perDay: 5, turns: 4 } } }] };
    const l = threadsConsentLines(c, { chartTitles: { video: { en: "Video editing", fr: "Montage vidéo" } }, noMcp: true });
    expect(l.en).toEqual(["A:", "- Can ask for work from: the agents of Video editing in the space.", "- Can open up to 5 threads a day, 4 turns each.", "- Opens no thread on this runtime: it has no MCP."]);
    expect(l.fr[1]).toBe("- Peut demander du travail à : les agents de Montage vidéo dans l'espace.");
    expect(l.fr[3]).toBe("- N'ouvre aucun échange sur ce runtime : il n'a pas de MCP.");
    expect(threadsConsentLines({ id: "y", agents: [{ id: "b" }] })).toEqual({ en: [], fr: [] });
  });

  it("is part of the consent step's words and data", () => {
    const c = planConsent(LEAD as never);
    expect(c.threads.en[0]).toBe("Director:");
    expect(c.text.en).toContain("- Can ask for work from: the members of the space.");
    expect(c.text.fr).toContain("- Peut demander du travail à : les membres de l'espace.");
  });

  it("alta template suggests a block for an agent that holds a role and declares no threads", () => {
    const lead = chartOf("examples/chart-agent/space-lead");
    const t = threadsTemplate(lead);
    expect(t).toHaveLength(2);
    expect(t[1]).toContain('"threads": { "open": [{ "role": "member" }], "answer": [{ "role": "member" }] }');
    expect(threadsTemplate(LEAD)).toEqual([]);
    expect(threadsTemplate({ space: { roles: { marketing: "m" } }, agents: [{ id: "m" }] })[1]).toContain('"answer": [{ "role": "lead" }]');
  });
});

describe("the conformance of threads (runtimes/conformance/threads)", async () => {
  const { threadsConformance } = await import("../tools/cli/src/runtime");
  const dir = join(ROOT, "runtimes/conformance");
  const expectFile = JSON.parse(readFileSync(join(dir, "expect.json"), "utf8"));
  const run = async (tools: unknown) => {
    const lines: { chart: string; what: string; ok: boolean; detail: string }[] = [];
    await threadsConformance(dir, { id: "x", tools } as never, expectFile, (chart, what, ok, detail) => lines.push({ chart, what, ok, detail }));
    return lines;
  };
  it("the two charts pass lint; a Peer tool is narrowed or mapped to Alta's own server, never elsewhere", async () => {
    const narrowed = await run({ map: {}, mcp: "{server}__{tool}" });
    expect(narrowed.map(l => [l.chart, l.what, l.ok])).toEqual([["threads", "lint threads-lead", true], ["threads", "lint threads-member", true], ["threads", "thread.open", true], ["threads", "thread.read", true]]);
    const mapped = await run({ map: { "thread.open": "alta__thread_open", "thread.read": "other__thread_read" }, mcp: "{server}__{tool}" });
    expect(mapped.slice(2).map(l => l.ok)).toEqual([true, false]);
  });
});
