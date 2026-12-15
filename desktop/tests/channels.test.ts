// System › Channels › Telegram: its words (the same keys in English and French, nobody addressed), its address, and the agents of a
// workspace the Telegram flow offers (the instances of the catalog that talk on a channel).
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import type { SpaceChart } from "@altasystem/ui-core";
import { t } from "../src/system/channels/strings";
import { AltaError, type AltaClient } from "@altasystem/ui-core";
import { TelegramPage, moveNeed, talkersOf, telegramHash } from "../src/system/channels/TelegramPage";
import { connectionPageOf } from "../src/system/connection-pages";
import { systemRouteOf } from "../src/chrome/pages";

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

describe("the address of the Telegram page", () => {
  it("is the page of the connection provider/telegram, a workspace after it", () => {
    expect(telegramHash()).toBe("#system/channels/provider/telegram");
    expect(telegramHash("altacross")).toBe("#system/channels/provider/telegram/altacross");
    expect(systemRouteOf(telegramHash("altacross"))).toEqual({ view: "channels", connection: "provider/telegram", tail: ["altacross"] });
    expect(connectionPageOf("provider/telegram")?.Page).toBe(TelegramPage);
    expect(connectionPageOf("provider/inbox")).toBeUndefined();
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

describe("the pages of WhatsApp, Slack and Discord", () => {
  it("are the page of provider/<id>, a workspace after it; never another provider's", async () => {
    const { ChannelPage, CHANNEL_PAGES, channelHash, channelOf } = await import("../src/system/channels/ChannelPage");
    for (const id of ["whatsapp", "slack", "discord"]) {
      expect(channelOf(`provider/${id}`)).toBe(id);
      expect(connectionPageOf(`provider/${id}`)?.Page).toBe(ChannelPage);
      expect(channelHash(id, "atelier")).toBe(`#system/channels/provider/${id}/atelier`);
      // Every how-to step has its words and their more, in both languages.
      const ch = CHANNEL_PAGES[id];
      for (const s of ch.steps) for (const k of [`${ch.words}.how.${s}`, `${ch.words}.how.${s}.more`]) expect(t.tables.en as Record<string, string>).toHaveProperty(k);
      for (const k of ["title", "lead", "how.title", "run.lead"]) expect(t.tables.fr as Record<string, string>).toHaveProperty(`${ch.words}.${k}`);
    }
    expect(channelOf("provider/telegram")).toBeUndefined();
    expect(channelOf("provider/toString")).toBeUndefined();
    expect(connectionPageOf("provider/telegram")?.Page).toBe(TelegramPage);
    // Slack's manifest: Socket Mode, the direct messages, nothing inbound.
    expect(JSON.parse(CHANNEL_PAGES.slack.copy!)).toMatchObject({ settings: { socket_mode_enabled: true }, oauth_config: { scopes: { bot: expect.arrayContaining(["im:history", "chat:write"]) } } });
  });
});

describe("moving an agent's channel need to Telegram", () => {
  const a = { id: "core-agents", need: "channel", provider: "telegram" };
  /** A client whose release is Ready or not as each request reads it (`ready`: one answer per call of change/plan, change, answer). */
  function client(ready: boolean[]) {
    const calls: string[] = [];
    const now = () => ready.shift() ?? false;
    const c = {
      chartChangePlan: async () => { calls.push("plan"); return now() ? { chart: a.id, need: a.need, provider: a.provider, from: { revision: 2 } } : { chart: a.id, need: a.need, provider: a.provider, from: { revision: 2 }, inPlace: true }; },
      chartChange: async () => { calls.push("change"); if (!now()) throw new AltaError(409, "not ready", undefined, "NotReady"); return { ok: true }; },
      chartAnswer: async () => { calls.push("answer"); if (now()) throw new AltaError(409, "ready", undefined, "Ready"); return { ok: true }; },
    } as unknown as AltaClient;
    return { c, calls };
  }
  it("a new revision once Ready", async () => {
    const { c, calls } = client([true, true]);
    await moveNeed(c, a);
    expect(calls).toEqual(["plan", "change"]);
  });
  it("answered in place when the change finds it no longer Ready", async () => {
    const { c, calls } = client([true, false, false]);
    await moveNeed(c, a);
    expect(calls).toEqual(["plan", "change", "answer"]);
  });
  it("through a new revision when the answer finds it Ready", async () => {
    const { c, calls } = client([false, true, true, true]);
    await moveNeed(c, a);
    expect(calls).toEqual(["plan", "answer", "plan", "change"]);
  });
  it("other refusals are said", async () => {
    const c = { chartChangePlan: async () => { throw new AltaError(400, "bad"); } } as unknown as AltaClient;
    await expect(moveNeed(c, a)).rejects.toMatchObject({ status: 400 });
  });
});
