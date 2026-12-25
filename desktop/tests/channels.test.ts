// System › Channels (RFC 0040): its words (the same keys in English and French, nobody addressed), the address of each
// channel's page, and what the page says of the machine's default channel.
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import { t } from "../src/system/channels/strings";
import { t as discord } from "../src/system/channels/discord/words";
import { wa } from "../src/system/channels/whatsapp/strings";
import { OWN_AFTER, OWN_STEPS } from "../src/system/channels/own-steps";
import { ChannelPage, channelHash, channelOf } from "../src/system/channels/ChannelPage";
import { CHANNEL_PAGES } from "../src/system/channels/channels";
import { defaultChannelIn, holdsIn } from "../src/system/channels/ConnectedChannel";
import { connectionPageOf } from "../src/system/connection-pages";
import { systemRouteOf } from "../src/chrome/pages";

const W = (words: string) => `(?<![\\p{L}])(${words})(?![\\p{L}])`;
const FR_MORE = new RegExp(`-toi${W("")}|(?<![\\p{L}])[Jj]'(?=\\p{L})|${W("[Jj]e|Ouvre|Ouvrez|Crée|Créez|Envoie|Envoyez|Copie|Copiez")}`, "u");

describe("the words of System › Channels", () => {
  it("the same keys in both languages, none empty, nobody addressed", () => {
    for (const words of [t, wa, discord]) {
      const en = words.tables.en as Record<string, string>, fr = words.tables.fr as Record<string, string>;
      expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim(), k).not.toBe("");
      expect(fr[k].trim(), k).not.toBe("");
      const a = addressWords({ en: en[k], fr: fr[k] });
      expect([...a.en, ...a.fr, ...(fr[k].match(FR_MORE) ?? [])], k).toEqual([]);
    }
    }
  });
  it("say where the token goes: in the card, never in a chat", () => {
    expect(t("en", "tg.how.s3.more")).toContain("never in a chat");
    expect(t("fr", "tg.how.s3.more")).toContain("jamais dans une discussion");
  });
  it("never say that an agent leaves a channel for another", () => {
    const all = [...Object.values(t.tables.en as Record<string, string>), ...Object.values(t.tables.fr as Record<string, string>)].join("\n");
    expect(all).not.toMatch(/talks on one channel|leaves the channel|parle sur un seul canal|quitte le canal/);
  });
});

describe("the page of each channel", () => {
  it("is the page of provider/<id>, for Telegram, WhatsApp, Slack and Discord alike; never another provider's", () => {
    for (const id of ["telegram", "whatsapp", "slack", "discord"]) {
      expect(channelOf(`provider/${id}`)).toBe(id);
      expect(connectionPageOf(`provider/${id}`)?.Page).toBe(ChannelPage);
      expect(channelHash(id)).toBe(`#system/channels/provider/${id}`);
      expect(systemRouteOf(channelHash(id))).toEqual({ view: "channels", connection: `provider/${id}` });
      // Every how-to step has its words and their more, in both languages.
      const ch = CHANNEL_PAGES[id];
      for (const s of OWN_STEPS[id] ? [] : ch.steps) for (const k of [`${ch.words}.how.${s}`, `${ch.words}.how.${s}.more`]) expect(t.tables.en as Record<string, string>).toHaveProperty(k);
      // A channel with its own steps keeps their words in its own file: the page needs its title and its lead.
      for (const k of OWN_STEPS[id] ? ["title", "lead"] : ["title", "lead", "how.title", "have", "card.title"]) expect(t.tables.fr as Record<string, string>).toHaveProperty(`${ch.words}.${k}`);
    }
    expect(channelOf("provider/inbox")).toBeUndefined();
    expect(channelOf("provider/toString")).toBeUndefined();
    expect(connectionPageOf("provider/inbox")).toBeUndefined();
  });
  it("pairs after the card on the channels that pair, and WhatsApp links by its QR code alone, with steps of its own", () => {
    expect(OWN_STEPS.whatsapp).toBeDefined();
    expect(OWN_AFTER.whatsapp).toBeDefined();
    // Said before the QR code, and again once linked: nobody else reaches the agents.
    expect(wa("en", "private")).toContain("The contacts and the groups get no answer and no code");
    expect(wa("en", "next.2.more")).toContain("Nobody else can write to it");
    expect(Object.entries(CHANNEL_PAGES).filter(([, c]) => c.pairs).map(([id]) => id).sort()).toEqual(["telegram"]);
    for (const [, c] of Object.entries(CHANNEL_PAGES)) if (c.pairs) expect(c.steps.length).toBeGreaterThan(c.before);
  });
});

describe("what the page reads of the document", () => {
  const doc = (x: object) => ({ connections: [], defaults: [], ...x }) as never;
  it("the default channel is the document's default of the kind channel", () => {
    expect(defaultChannelIn(doc({ defaults: [{ kind: "mind", provider: "claude", follow: [], own: [] }, { kind: "channel", provider: "whatsapp", follow: [], own: [] }] }))).toBe("whatsapp");
    expect(defaultChannelIn(doc({}))).toBeUndefined();
  });
  it("a connection holds while nothing is left to sign in to: a channel that stopped is not connected again by hand", () => {
    const holds = (c: object) => holdsIn(doc({ connections: [{ id: "provider/slack", status: "connected", ...c }] }), "provider/slack");
    expect(holds({ health: "healthy" })).toBe(true);
    expect(holds({ health: "unknown" }), "not read, the network is down").toBe(true);
    expect(holds({ health: "degraded", signins: [{ state: "ok" }] }), "it stopped, still signed in").toBe(true);
    expect(holds({ health: "degraded", signins: [{ state: "expired" }] }), "its token is refused").toBe(false);
    expect(holds({ health: "missing" })).toBe(false);
    expect(holds({ health: "progressing" })).toBe(false);
    expect(holds({ waits: "pairing" })).toBe(false);
  });
  it("a channel connected that nothing uses yet holds too: it carries no health, its sign-ins all pass", () => {
    expect(holdsIn(doc({ connections: [{ id: "provider/slack", status: "connected", usedBy: [] }] }), "provider/slack")).toBe(true);
    expect(holdsIn(doc({ connections: [{ id: "provider/slack", status: "available", usedBy: [] }] }), "provider/slack")).toBe(false);
  });
});
