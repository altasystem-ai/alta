// desktop/setup/journey.json, the Setup page's guide: validated by `checkOnboarding`, with the
// quests of Alta OS's content and its chart alta-os; every step or selector a beat picks (`only`) shows something of its
// quest as the server serves it (RFC 0003 E4: the steps of a `from` quest are generated from the chart); and the
// journey's reading (ui-core `journey`) on a blank Mac, then step by step.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { checkOnboarding } from "@alta/core/onboarding/onboarding";
import { allQuests, checkKey, upgradeGame, type Game } from "@alta/core/quests/standard";
import { servedGame } from "@alta/packages/ui/harness/wake";
import { journey, type GameAnswer } from "@altasystem/ui-core";
import { SHIPPED } from "../src/journey/session";
import journeyFile from "../setup/journey.json";

const ALTA = join(__dirname, "..", "..");
const game = upgradeGame(JSON.parse(readFileSync(join(ALTA, "content", "branches.json"), "utf8"))) as Game;
const uids = new Set(allQuests(game).map(x => x.q.uid));
const charts = [JSON.parse(readFileSync(join(ALTA, "engine", "chart.json"), "utf8"))];
// The game as a server on a Mac serves it: the quests with `from` rendered from alta-os, each generated step with its
// `selector` (part:<id>, need:<id>, value:<id>, signin:<id>, ready).
const MAC = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"] } as const;
const served = (picked: Record<string, string> = {}) => servedGame(MAC as never, { picked });
const mac: GameAnswer = { game: served(), os: "macos", host: MAC as never, checks: {}, proven: {} };
const isSelector = (x: string) => x === "ready" || /^(part|need|value|signin):/.test(x);
type JourneyFile = { beats: { id: string; quest?: string; only?: string[]; say?: unknown; steps?: Record<string, { title?: { en?: string; fr?: string }; hint?: { en?: string; fr?: string }; say?: { en?: string; fr?: string } }> }[] };
const file = journeyFile as unknown as JourneyFile;


describe("journey.json", () => {
  it("passes checkOnboarding", () => {
    expect(checkOnboarding(file, uids, undefined, { game, charts })).toEqual([]);
  });

  it("picks only steps and selectors that show something, in quests that exist", () => {
    // Every provider of the mind picked in turn: a line for a generated step is for a step one of them serves.
    // And a Mac where a Postgres already runs, the owner picking it: its sign-in (the password) is served there only.
    const games = [...["claude", "codex", "local"].map(mind => served({ mind })),
      servedGame({ ...MAC, found: ["postgres"] } as never, { picked: { mind: "claude", database: "postgres-existing" } }),
      // Each online search of the memory, for its key; Telegram, for its bot and its phone.
      ...["openai", "voyage"].map(embeddings => served({ embeddings })), served({ channel: "telegram" }),
      servedGame(MAC as never, { values: { agent: "hermes" } })];
    for (const b of file.beats) {
      const qs = games.map(g => allQuests(g).find(x => x.q.uid === b.quest)?.q);
      expect(qs[0], `${b.id}: ${b.quest}`).toBeTruthy();
      const steps = qs.flatMap(q => q!.steps) as { id: string; selector?: string }[];
      for (const x of b.only ?? []) {
        const shown = isSelector(x) ? steps.some(s => s.selector === x) : steps.some(s => s.id === x);
        expect(shown, `${b.id}: ${x} shows a step of ${b.quest}`).toBe(true);
      }
      const shows = (id: string) => (b.only ?? []).some(x => x === id || (isSelector(x) && steps.some(s => s.id === id && s.selector === x)));
      for (const id of Object.keys(b.steps ?? {})) expect(shows(id), `${b.id}: a line for ${id}, which the beat does not play`).toBe(true);
    }
  });

  it("follows the plan's table, in order (Claude picked)", () => {
    // The channel is the machine's local inbox (provider `inbox`, `world` before alta#141): nothing to connect, so
    // need:channel brings no sign-in. A provider id Alta OS does not know is no pick: Telegram's steps would show.
    const g = served({ mind: "claude", channel: "inbox" });
    const channel = allQuests(g).find(x => x.q.uid === "core.team")?.q.steps.find(s => s.id === "need-channel") as { choices?: { id: string }[] } | undefined;
    expect(channel?.choices?.map(c => c.id)).toContain("inbox");
    const v = journey(file, { ...mac, game: g }, {}, { shipped: SHIPPED });
    const played = v.steps.map(s => `${s.beat}/${s.step}`);
    const wanted = [
      "assistant/value-agent", "assistant/part-base", "assistant/part-machine", "assistant/need-mind", "assistant/signin-need-claude",
      "assistant/part-bind-need-mind", "assistant/part-mind", "assistant/value-name", "assistant/part-main",
      // The first agent answers: what it does without comes after.
      "team/value-apps", "team/value-remote", "team/part-tools",
      // No Postgres on this Mac: Alta's own is bound with no question, the step shows it done; one found: it asks.
      "team/need-embeddings", "team/need-rerank", "team/need-database", "team/value-memory", "team/part-memory", "team/value-display-name", "team/part-agents", "team/part-map", "team/part-modules",
      // The flows engine (chart flows-inngest), after the memory: it keeps its runs in the memory's Postgres.
      "flows/part-install",
      // The four agents' own chart (core-agents): its release, written at its first step, lists it in System.
      "agents/need-mind", "agents/signin-need-claude", "agents/part-bind-need-mind", "agents/need-channel",
      "agents/ready-1", "agents/ready-2", "agents/ready-3", "agents/ready-4",
      "voice/part-model", "voice/part-connect",
      // The largest download, which nothing waits for.
      "upkeep/part-upkeep",
    ];
    expect(played).toEqual(wanted);
  });

  it("has every line in English and French", () => {
    for (const b of file.beats) {
      const lines = [b.say, ...Object.values(b.steps ?? {}).flatMap(s => [s.title, s.hint, s.say])].filter(Boolean) as { en?: string; fr?: string }[];
      for (const l of lines) { expect(l.en).toBeTruthy(); expect(l.fr).toBeTruthy(); expect(l.fr).not.toMatch(/\b(tu|ton|ta|tes|toi)\b/i); }
    }
  });
});

describe("the journey, as the library reads it (ui-core `journey`)", () => {

  it("on a blank Mac: the first step is current, in its own words", () => {
    const v = journey(file, mac, {}, { shipped: SHIPPED });
    expect(v.done).toBe(0);
    // Alta OS's own charts: no list of what they ask for first, the Setup opens on its first step.
    expect(v.steps.map(s => s.step)).not.toContain("consent");
    expect(v.current?.step).toBe("value-agent");
    expect(v.steps.find(s => s.step === "value-name")?.title).toEqual({ en: "The agent is called", fr: "L'agent s'appelle" });
    expect(v.steps.find(s => s.step === "part-base")?.title).toEqual({ en: "Prepare this Mac", fr: "Préparer ce Mac" });
    expect(v.complete).toBe(false);
  });

  it("once Claude is chosen, the other minds are not needed", () => {
    // The pick goes to the chart's release; the need step is done when its chart check passes.
    const checks = { [checkKey({ type: "chart", id: "alta-os", need: "mind" } as never)]: { status: "pass" as const, detail: "ok" } };
    const v = journey(file, { ...mac, game: served({ mind: "claude" }), checks }, {}, { shipped: SHIPPED });
    const st = Object.fromEntries(v.steps.filter(s => s.beat === "assistant").map(s => [s.step, s.state]));
    expect(st["need-mind"]).toBe("done");
    expect(st["signin-need-claude"]).toBeDefined();
    expect(st["signin-need-claude"]).not.toBe("skipped");
    expect(st["signin-need-codex"]).toBeUndefined();
    expect(v.steps.find(s => s.step === "signin-need-claude")?.title).toEqual({ en: "Sign in to Claude", fr: "Se connecter à Claude" });
  });

  it("never says Daemon", () => {
    const v = journey(file, mac, {}, { shipped: SHIPPED });
    for (const s of v.steps) expect(JSON.stringify(s.title)).not.toMatch(/daemon/i);
  });
});
