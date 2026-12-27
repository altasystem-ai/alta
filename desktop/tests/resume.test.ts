// Every todo's Resume opens what is left to do, never a list to look through (desktop/src/system/resume.ts). For every
// chart of the catalog, with its needs bound as on a fresh machine and as on a machine where everything is connected
// already (the system chart after its setup), every step a todo can name (core/system/todo.ts: a part, a need, a value,
// a provider's sign-in) opens either the page of its connection or Setup over that one step, played alone from the
// install quest the server serves for the chart (chartToQuests, journey/session.ts stepGuide). A todo whose step the
// served quest does not have and that no page takes fails here, before it reaches an owner as the whole install.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { bind, needsOf, providerConnection, PROVIDERS } from "@alta/core/charts/needs";
import { expandChart, withMainPart } from "@alta/core/charts/bindings";
import { withDefaults } from "@alta/core/charts/values";
import { chartToQuests } from "@alta/core/quests/from-chart";
import { chartAt } from "../../tests/helpers/charts";
import { hasStep, proofStep } from "@alta/core/system/todo";
import { todoConnection, providerConnectionId } from "@alta/core/system/connections";
import { leftToInstall, missingRequires, resumeGuide, stepGuide } from "../src/journey/session";
import { resumeConnection, resumeHash } from "../src/system/resume";
import { connectionPageOf } from "../src/system/connection-pages";
import { pageOf, chartOf as chartOfHash, stepOf, setupSpaceOf, systemRouteOf } from "../src/chrome/pages";

const ROOT = join(import.meta.dirname, "../..");
const folders = ["engine", "agents", ...readdirSync(join(ROOT, "modules")).map(d => `modules/${d}`)].filter(d => existsSync(join(ROOT, d, "chart.json")));
const charts = folders.map(d => chartAt(join(ROOT, d, "chart.json"))).filter(c => c.kind !== "bundle");
const rows = PROVIDERS.map(p => ({ id: providerConnectionId(p.id), kind: providerConnection(p.id) ?? "account" }));
/**
 * The machine's two states a chart is installed on: nothing connected yet, and installed (its release keeps the
 * providers it was bound to, `picked`) on a machine where every provider is connected already.
 */
const machines = (chart: unknown) => {
  const picked = Object.fromEntries(Object.entries(bind(chart as never)).flatMap(([n, b]) => (b.provider ? [[n, b.provider]] : [])));
  return { fresh: {}, connected: { connected: PROVIDERS.map(p => p.id), picked } };
};

/** Every step a todo of this release can name (core/system/todo.ts `releaseTodos`, its three causes). */
function todoSteps(chart: any, bindings: Record<string, any>): string[] {
  const expanded = expandChart(chart, bindings);
  const record = { bindings: Object.fromEntries(Object.entries(bindings).filter(([, b]) => b.provider).map(([n, b]) => [n, b.provider])) };
  const steps = [
    ...withMainPart(expanded).map(p => `part-${p.id}`),
    ...Object.keys(needsOf(chart)).map(n => `need-${n}`),
    ...Object.keys(withDefaults(chart.values, {})).map(v => `value-${v}`),
    // A need's provider proof that fails: its first sign-in, or the need's step.
    ...Object.values(bindings).flatMap((b: any) => (b.provider ? [proofStep({ chart: expanded, record }, `need-${b.provider}`)] : [])),
    ...(expanded.proofs?.alive ?? []).map(a => proofStep({ chart: expanded, record }, a.id)),
  ].filter((s): s is string => !!s);
  return [...new Set(steps)].filter(s => hasStep({ chart: expanded, raw: chart, record: { values: {} } }, s));
}

describe("a todo's Resume opens its step", () => {
  for (const chart of charts) for (const [machine, setup] of Object.entries(machines(chart))) {
    it(`${chart.id}, ${machine} machine`, () => {
      const bindings = bind(chart, setup as never);
      const record = { bindings: Object.fromEntries(Object.entries(bindings).filter(([, b]) => b.provider).map(([n, b]) => [n, b.provider as string])) };
      const game = { game: { branches: [{ quests: chartToQuests(chart, { bindings }).quests }] } };
      const steps = todoSteps(chart, bindings);
      for (const step of steps) {
        const todo = { chart: chart.id, space: "machine", step, connection: todoConnection({ chart: chart.id, space: "machine", step }, record, rows) };
        const hash = resumeHash(todo, rows as never);
        const page = resumeConnection(todo, rows as never);
        if (page) {
          // The connection's own page, registered, at the address System routes.
          expect(connectionPageOf(page.connection), `${step}: a page of ${page.connection}`).toBeDefined();
          expect(systemRouteOf(hash)?.connection, step).toBe(page.connection);
          continue;
        }
        // Setup over that step alone, from the quest the server serves.
        expect(pageOf(hash), step).toBe("setup");
        expect([chartOfHash(hash), stepOf(hash), setupSpaceOf(hash)], step).toEqual([chart.id, step, undefined]);
        const guide = stepGuide(game, chart.id, step) as { beats: { only?: string[] }[] } | undefined;
        expect(guide, `${step}: in the install quest of ${chart.id}`).toBeDefined();
        expect(guide!.beats).toHaveLength(1);
        expect(guide!.beats[0].only, step).toContain(step);
      }
    });
  }

  it("the Telegram bot's sign-in of the system chart opens the Telegram page, a part opens Setup over it", () => {
    const tg = { chart: "alta-os", space: "machine", step: "signin-need-telegram", connection: "provider/telegram" };
    expect(resumeHash(tg, rows as never)).toBe("#system/channels/provider/telegram");
    expect(resumeHash({ ...tg, space: "bakery" }, rows as never)).toBe("#system/channels/provider/telegram");
    expect(resumeHash({ chart: "alta-os", space: "machine", step: "part-agents" })).toBe("#setup/alta-os/part-agents");
    expect(resumeHash({ chart: "sales", space: "altacross", step: "part-agent" })).toBe("#setup/sales/part-agent?space=altacross");
  });
});

describe("a part done again after an add left on the way", () => {
  const briefing = charts.find(c => c.id === "briefing"), remarkable = charts.find(c => c.id === "remarkable");
  const served = (values: Record<string, unknown>, installed: Record<string, string>) => ({
    charts: { "alta-os": "9.0.0", "local-voice": "9.0.0", ...installed },
    game: { branches: [{ quests: [briefing, remarkable].flatMap(c => chartToQuests(c, { bindings: bind(c), ...(c === briefing ? { values } : {}) } as never).quests) }] },
  });
  const played = (g: unknown) => (resumeGuide(stepGuide(g, "briefing", "part-install"), missingRequires(g, "briefing")) as { beats: { quest: string; only?: string[] }[] }).beats.map(b => [b.quest, b.only]);

  it("Briefs for the reMarkable: the reMarkable is installed first, then the part", () => {
    expect(played(served({ "delivery-target": "remarkable" }, {}))).toEqual([["core.remarkable.install", undefined], ["core.briefing.install", ["part-install"]]]);
  });
  it("the reMarkable agreed to, its install never ended: still installed first", () => {
    const g = served({ "delivery-target": "remarkable" }, { remarkable: "9.0.0" });
    const todo = (why: string, step = "part-install") => ({ todo: [{ chart: "remarkable", space: "machine", step, why }] }) as never;
    expect(missingRequires(g, "briefing", undefined, leftToInstall(todo("ObjectMissing")))).toEqual(["remarkable"]);
    for (const doc of [todo("PartDrift"), todo("ObjectMissing", "signin-remarkable"), null]) expect(missingRequires(g, "briefing", undefined, leftToInstall(doc))).toEqual([]);
  });
  it("the reMarkable already there, or not asked for: the part alone", () => {
    expect(played(served({ "delivery-target": "remarkable" }, { remarkable: "9.0.0" }))).toEqual([["core.briefing.install", ["part-install"]]]);
    expect(played(served({ "delivery-target": "ipad" }, { ipad: "9.0.0" }))).toEqual([["core.briefing.install", ["part-install"]]]);
  });
});

describe("an install plan says each step once", () => {
  for (const chart of charts) it(`${chart.id}: no two steps with the same words`, () => {
    for (const setup of Object.values(machines(chart))) {
      const steps = chartToQuests(chart, { bindings: bind(chart, setup as never) }).quests[0].steps as { id: string; title?: { en?: string } }[];
      const seen = new Map<string, string>();
      for (const s of steps) {
        const en = s.title?.en;
        if (!en) continue;
        expect(seen.get(en), `"${en}" is the title of ${seen.get(en)} and ${s.id}`).toBeUndefined();
        seen.set(en, s.id);
      }
    }
  });
});
