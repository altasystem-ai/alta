// What the page says of a Slack token as soon as it is pasted, from the server's answer (POST /api/runs/secrets/check):
// accepted, or what it is instead and what to do. It never sees the token.
import type { SecretChecked } from "@altasystem/ui-core";
import type { SlackKey } from "./words";

export type TokenId = "app_token" | "token";
/** A field's token: not looked at yet, being checked, or the answer. */
export type Check = { state: "empty" } | { state: "going" } | { state: "unreachable" } | { state: "ok"; said: SecretChecked } | { state: "bad"; said: SecretChecked };
export interface Said { key: SlackKey; vars?: Record<string, string>; tone: "ok" | "bad" | "going" }

const PREFIX: Record<TokenId, string> = { app_token: "xapp-", token: "xoxb-" };

/** The answer as the field's state. A server that does not ask (a sandbox: `unchecked`) lets the agreement decide. */
export const checkOf = (a: SecretChecked | undefined): Check =>
  !a || a.answer === "unreachable" ? { state: "unreachable" } : a.answer === "refused" ? { state: "bad", said: a } : { state: "ok", said: a };

/** Two accepted tokens of two different apps: Slack takes each, and no message would arrive. */
export const twoApps = (app: Check, bot: Check): boolean =>
  app.state === "ok" && bot.state === "ok" && !!app.said.app && !!bot.said.app && app.said.app !== bot.said.app;

export function saidOf(id: TokenId, c: Check, other = false): Said | null {
  const p = id === "app_token" ? "app" : "bot";
  if (c.state === "empty") return null;
  if (c.state === "going") return { key: "check.going", tone: "going" };
  if (c.state === "unreachable") return { key: "check.unreachable", tone: "bad" };
  if (other) return { key: "check.otherApp", tone: "bad" };
  const a = c.said;
  if (c.state === "ok") return id === "token" && a.team ? { key: "check.bot.okTeam", vars: { team: a.team.name }, tone: "ok" } : { key: `check.${p}.ok`, tone: "ok" };
  if (a.why === "scope" && id === "app_token") return { key: "check.app.scope", tone: "bad" };
  if (a.why !== "shape") return { key: `check.${p}.refused`, tone: "bad" };
  if (a.looks === "token") return { key: "check.app.isBot", tone: "bad" };
  if (a.looks === "app_token") return { key: "check.bot.isApp", tone: "bad" };
  if (a.looks) return { key: a.looks === "app-credential" ? "check.credential" : "check.otherToken", vars: { prefix: PREFIX[id] }, tone: "bad" };
  return { key: `check.${p}.shape`, tone: "bad" };
}
