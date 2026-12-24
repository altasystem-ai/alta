// System › Channels › Slack: its words, the link that opens Slack's form already filled, the links to the app's own
// pages, and what is said of a pasted token (accepted, the other field's, another secret, a missing right).
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import { createUrl, generalUrl, installUrl, manifestOf, talkUrl } from "../src/system/channels/slack/app";
import { OWN_AFTER, OWN_STEPS } from "../src/system/channels/own-steps";
import { checkOf, saidOf, twoApps, type Check } from "../src/system/channels/slack/said";
import { SlackSteps, SlackTalk, SLACK_TOKENS } from "../src/system/channels/slack/SlackSteps";
import { s } from "../src/system/channels/slack/words";

describe("the words of Slack", () => {
  it("the same keys in both languages, none empty, nobody addressed", () => {
    const en = s.tables.en as Record<string, string>, fr = s.tables.fr as Record<string, string>;
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim(), k).not.toBe("");
      expect(fr[k].trim(), k).not.toBe("");
      const a = addressWords({ en: en[k], fr: fr[k] });
      expect([...a.en, ...a.fr], k).toEqual([]);
    }
  });
});

describe("the owner's own app", () => {
  it("Slack has its own steps, and says who to write to once connected", () => {
    expect(OWN_STEPS.slack).toBe(SlackSteps);
    expect(OWN_AFTER.slack).toBe(SlackTalk);
    expect(SLACK_TOKENS.map(x => x.id)).toEqual(["app_token", "token"]);
  });
  it("opens Slack's form with everything filled in, in the page's language", () => {
    for (const lang of ["en", "fr"] as const) {
      const u = new URL(createUrl(lang));
      expect(u.origin + u.pathname).toBe("https://api.slack.com/apps");
      expect(u.searchParams.get("new_app")).toBe("1");
      expect(JSON.parse(u.searchParams.get("manifest_json")!)).toEqual(manifestOf(lang));
    }
    expect(manifestOf("fr").display_information).toEqual({ name: "Alta", description: "Les agents de cette machine, dans Slack" });
  });
  it("Socket Mode and direct messages on; every event has the right it needs; nothing that OpenClaw would not answer", () => {
    const m = manifestOf("en"), bot = m.oauth_config.scopes.bot;
    expect(m.settings.socket_mode_enabled).toBe(true);
    expect(m.features.app_home).toMatchObject({ messages_tab_enabled: true, messages_tab_read_only_enabled: false });
    const needs: Record<string, string | null> = { app_home_opened: null, app_mention: "app_mentions:read", "message.channels": "channels:history", "message.groups": "groups:history", "message.im": "im:history" };
    for (const e of m.settings.event_subscriptions.bot_events) {
      expect(needs, e).toHaveProperty([e]);
      if (needs[e]) expect(bot, e).toContain(needs[e]);
    }
    // users:read: bots.info, which tells two apps apart. groups:write: the private channel of each agent.
    expect(bot).toEqual(expect.arrayContaining(["chat:write", "groups:write", "im:write", "users:read"]));
    expect(m.features).not.toHaveProperty("slash_commands");
  });
  it("links to the app's own pages once it is known; an odd id never enters an address", () => {
    expect(generalUrl("A0ALTATEST1")).toBe("https://api.slack.com/apps/A0ALTATEST1/general");
    expect(installUrl("A0ALTATEST1")).toBe("https://api.slack.com/apps/A0ALTATEST1/install-on-team");
    expect(installUrl()).toBe("https://api.slack.com/apps");
    expect(installUrl("../x")).toBe("https://api.slack.com/apps");
    expect(talkUrl("A0ALTATEST1", "T0ALTATEST1")).toBe("https://slack.com/app_redirect?app=A0ALTATEST1&team=T0ALTATEST1");
    expect(talkUrl("A0ALTATEST1", "x&y")).toBe("https://slack.com/app_redirect?app=A0ALTATEST1");
    expect(talkUrl()).toBeUndefined();
  });
});

describe("what is said of a pasted token", () => {
  const key = (id: "app_token" | "token", a: Parameters<typeof checkOf>[0]) => saidOf(id, checkOf(a))?.key;
  it("accepted, with its workspace", () => {
    expect(key("app_token", { answer: "accepted", app: "A0ALTATEST1" })).toBe("check.app.ok");
    expect(saidOf("token", checkOf({ answer: "accepted", team: { id: "T0ALTATEST1", name: "Atelier" } }))).toMatchObject({ key: "check.bot.okTeam", vars: { team: "Atelier" }, tone: "ok" });
    expect(checkOf({ answer: "unchecked" }).state).toBe("ok");
  });
  it("the other field's token, another secret of Slack, a cut one", () => {
    expect(key("app_token", { answer: "refused", why: "shape", looks: "token" })).toBe("check.app.isBot");
    expect(key("token", { answer: "refused", why: "shape", looks: "app_token" })).toBe("check.bot.isApp");
    expect(saidOf("token", checkOf({ answer: "refused", why: "shape", looks: "app-credential" }))).toMatchObject({ key: "check.credential", vars: { prefix: "xoxb-" } });
    expect(key("app_token", { answer: "refused", why: "shape", looks: "other-token" })).toBe("check.otherToken");
    expect(key("app_token", { answer: "refused", why: "shape" })).toBe("check.app.shape");
  });
  it("refused by Slack, a missing right, Slack not reached", () => {
    expect(key("app_token", { answer: "refused", why: "scope" })).toBe("check.app.scope");
    expect(key("token", { answer: "refused" })).toBe("check.bot.refused");
    expect(key("token", { answer: "unreachable" })).toBe("check.unreachable");
    expect(key("token", undefined)).toBe("check.unreachable");
  });
  it("two tokens of two apps", () => {
    const ok = (app?: string): Check => checkOf({ answer: "accepted", ...(app ? { app } : {}) });
    expect(twoApps(ok("A0ALTATEST1"), ok("A0OTHERAPP1"))).toBe(true);
    expect(twoApps(ok("A0ALTATEST1"), ok("A0ALTATEST1"))).toBe(false);
    expect(twoApps(ok("A0ALTATEST1"), ok())).toBe(false);
  });
});
