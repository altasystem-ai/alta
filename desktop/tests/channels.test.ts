// System › Channels: its words (the same keys in English and French, nobody addressed), its routes, and the agents of a
// workspace the Telegram flow offers (the instances of the catalog that talk on a channel).
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import type { SpaceChart } from "@altasystem/ui-core";
import { t } from "../src/system/channels/strings";
import { channelsHash, channelsRouteOf, talkersOf } from "../src/system/channels/ChannelsPage";

const W = (words: string) => `(?<![\\p{L}])(${words})(?![\\p{L}])`;
const FR_MORE = new RegExp(`-toi${W("")}|(?<![\\p{L}])[Jj]'(?=\\p{L})|${W("[Jj]e|Ouvre|Ouvrez|Crée|Créez|Envoie|Envoyez|Copie|Copiez")}`, "u");

describe("the words of System › Channels", () => {
  it("the same keys in both languages, none empty, nobody addressed", () => {
    const en = t.tables.en as Record<string, string>, fr = t.tables.fr as Record<string, string>;
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim(), k).not.toBe("");
      expect(fr[k].trim(), k).not.toBe("");
      const a = addressWords({ en: en[k], fr: fr[k] });
      expect([...a.en, ...a.fr, ...(fr[k].match(FR_MORE) ?? [])], k).toEqual([]);
    }
  });
  it("say where the token goes: in the app's card, never in a chat", () => {
    expect(t("en", "tg.bot.s3.more")).toContain("never in a chat");
    expect(t("fr", "tg.bot.s3.more")).toContain("jamais dans une discussion");
  });
});

describe("the routes of System › Channels", () => {
  it("reads the list and the Telegram flow, with or without a workspace", () => {
    expect(channelsRouteOf("#system/channels")).toEqual({ view: "list" });
    expect(channelsRouteOf("#system/channels/telegram")).toEqual({ view: "telegram" });
    expect(channelsRouteOf("#system/channels/telegram?space=altacross")).toEqual({ view: "telegram", space: "altacross" });
    expect(channelsRouteOf("#system")).toBeUndefined();
    expect(channelsRouteOf("#system/channels/slack")).toBeUndefined();
  });
  it("writes them back", () => {
    for (const h of ["#system/channels", "#system/channels/telegram", "#system/channels/telegram?space=altacross"]) expect(channelsHash(channelsRouteOf(h)!)).toBe(h);
  });
});

describe("the agents the Telegram flow offers", () => {
  const row = (id: string, x: Partial<SpaceChart>): SpaceChart => ({ id, version: "0.1.0", kind: "agent", ...x }) as SpaceChart;
  it("are the installed instances with a channel need, named by their one agent", () => {
    const charts = [
      row("team-lead", { installed: "0.2.0", agents: [{ id: "director", name: { en: "Ada", fr: "Ada" } }], uses: [{ need: "channel", kind: "channel", provider: "inbox", connected: true }] }),
      row("marketing-machine", { installed: "0.1.4", title: { en: "Marketing", fr: "Marketing" }, agents: [], uses: [{ need: "talk", kind: "channel", provider: "telegram", connected: false }] }),
      row("briefs", { installed: "0.1.0", uses: [{ need: "mind", kind: "mind", connected: true }] }),
      row("not-here", { uses: [{ need: "channel", kind: "channel", connected: false }] }),
      row("alta-os", { installed: "0.9.0", scope: "machine", agents: [{ id: "main", name: { en: "Main agent", fr: "Agent principal" } }], uses: [{ need: "channel", kind: "channel", provider: "telegram", connected: true }] }),
    ];
    expect(talkersOf(charts, "en", "default").map(x => x.chart)).toEqual(["team-lead", "marketing-machine", "alta-os"]);
    expect(talkersOf(charts, "en", "atelier")).toEqual([
      { chart: "team-lead", title: "Ada", need: "channel", provider: "inbox" },
      { chart: "marketing-machine", title: "Marketing", need: "talk", provider: "telegram" },
    ]);
  });
});
