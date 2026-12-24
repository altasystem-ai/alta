// Executor alert.connect { provider }: the owner's alert channel (alta-chart §13, "Telling"; RFC 0004 §5h), written
// from the provider a need is bound to (the chart alta-os, its need `alert`, part `alert`: `provider: "need:alert"`).
// The guard tells the owner through it with no runtime: the engine's sender `pulse.py tell`, direct HTTPS
// (server/charts/tell.mjs).
//
// `provider` is any provider id (an open list). The executor knows how to write for the providers that have an alert
// form (FORMS below, the provider table's `alert` word: ALERT_PROVIDERS); for any other, its card says so in
// `unsupported` and the engine refuses the run: the part is Unsupported there, never a failure.
//
// Telegram writes ~/.config/alta/alert.json (mode 600, atomically):
//
//   { "channel": "telegram-bot",
//     "telegram-bot": { "chat_id": "<the owner's group, or conversation>", "token_source": "keychain:ai.altasystem.telegram-bot/default" } }
//
// - the destination is the owner's group with its topics (channel.topics, lib/paired.mjs `groupOn`: its General), else the
//   group given to the installer in a terminal (`telegram_group` in ~/.config/alta/system.toml), else the owner's own
//   conversation with the bot (who is paired); without any the card is blocked;
// - the bot token is never in the file, never read here: `token_source` names the item where Alta keeps it (the login
//   keychain on macOS, the Secret Service on Linux; written by channel.connect and the engine's agents part when the
//   owner gave the token). The probe asks only whether the item exists (its attributes, never its value); without it
//   the card is blocked. pulse.py resolves the reference at send time only.
//
// Nothing is sent, nothing typed. Undo (auto): the file before is put back as it was, or the file is removed when there
// was none. Proof: the check `alert` (the file is usable; with `provider`, it goes with that provider).

import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { HOME } from "../lib/paths.mjs";
import { alertPath, readAlert, writeAlert } from "../lib/alert.mjs";
import { parseTopString, systemTomlPath } from "../lib/target.mjs";
import { argsProblems } from "./args.mjs";
import { groupOn, whoOn } from "../lib/paired.mjs";
import { core } from "../lib/core.mjs";

const N = await core("charts/needs.ts");

const t = (en, fr) => ({ en, fr });

/** Where Alta keeps the Telegram bot token (the same item as channel.connect's and the engine's TG_KEYCHAIN). */
export const TELEGRAM_TOKEN = { service: "ai.altasystem.telegram-bot", account: "default" };
const GROUP = /^-100[0-9]{5,}$/;

/**
 * Does Alta keep this secret? Its attributes only, never its value: `security find-generic-password` without -w on
 * macOS, `secret-tool lookup` with its output thrown away on Linux. ALTA_PLATFORM_SECURITY names a fake (tests); with
 * ALTA_SANDBOX=1 and no fake, nothing is asked and the answer is no.
 */
export function secretKept({ service, account }, platform = process.platform) {
  const fake = process.env.ALTA_PLATFORM_SECURITY;
  if (!fake && process.env.ALTA_SANDBOX === "1") return false;
  const [bin, args] = platform === "darwin"
    ? [fake ?? "/usr/bin/security", ["find-generic-password", "-s", service, "-a", account]]
    : platform === "linux" ? [fake ?? "secret-tool", ["lookup", "service", service, "account", account]] : [null, []];
  if (!bin) return false;
  const r = spawnSync(bin, args, { stdio: "ignore", timeout: 10_000 });
  return r.status === 0;
}

/** Where the owner reads the bot: their group, else their own conversation with it; null when nobody is paired. */
export function telegramChat(home = HOME) {
  return groupOn("telegram", home) ?? typedGroup(home) ?? whoOn("telegram", home) ?? null;
}
/** The group given to the installer in a terminal (system.toml `telegram_group`), or null. */
function typedGroup(home) {
  try {
    const g = parseTopString(readFileSync(systemTomlPath(home), "utf8"), "telegram_group");
    return typeof g === "string" && GROUP.test(g) ? g : null;
  } catch { return null; }
}

const tokenRef = k => `keychain:${k.service}/${k.account}`;

/**
 * The alert forms, by provider id: how to write alert.json for that provider (its `channel` is the provider table's
 * `alert` word, ALERT_PROVIDERS in core/charts/needs.ts: tests/alert-need.test.ts keeps both lists the same).
 *   read()          what the card needs, read only: never a token, never the destination itself
 *   blocked(r)      why it cannot run yet (English and French), or null
 *   conf(r)         the file (no token: a reference to where it is kept), or null when it cannot be written
 *   what, title, body   the card's words
 */
export const FORMS = {
  telegram: {
    channel: "telegram-bot",
    read: () => ({ group: telegramChat(), token: secretKept(TELEGRAM_TOKEN) }),
    blocked: r => !r.group
      ? t("Nobody is paired on the Telegram bot yet: Telegram has to be connected first.", "Personne n'est encore appairé sur le bot Telegram : Telegram doit d'abord être connecté.")
      : !r.token
        ? t("Alta does not keep the bot's token yet: the Telegram bot has to be connected first, with its token pasted in Alta.", "Alta ne garde pas encore le jeton du bot : le bot Telegram doit d'abord être branché, avec son jeton collé dans Alta.")
        : null,
    conf: r => r.group ? { channel: "telegram-bot", "telegram-bot": { chat_id: r.group, token_source: tokenRef(TELEGRAM_TOKEN) } } : null,
    title: t("Alerts on Telegram, even when the agents are stopped", "Les alertes sur Telegram, même quand les agents sont arrêtés"),
    body: t(
      "When something needs the owner (a repair to allow, a repair that gave up), the guard writes on Telegram by itself, without the agents' runtime. The bot's token stays where Alta keeps it: the file only says where to find it.",
      "Quand quelque chose demande le propriétaire (une réparation à autoriser, une réparation abandonnée), le gardien écrit sur Telegram tout seul, sans le moteur des agents. Le jeton du bot reste là où Alta le garde : le fichier dit seulement où le trouver."),
    what: t("Telegram, where the owner reads the bot", "Telegram, là où le propriétaire lit le bot"),
    writes: "~/.config/alta/alert.json (mode 600): the channel and where the owner reads the bot, a reference to the bot token, never the token",
  },
};

/** The provider id of the argument: a provider id, or the engine's word a "need:<id>" argument becomes. */
export const providerId = arg => (N.provider(arg) ?? N.PROVIDERS.find(p => p.word === arg))?.id ?? arg;
/** The alert form of a provider, or null when it has none. */
export const formOf = arg => (Object.hasOwn(FORMS, providerId(arg)) ? FORMS[providerId(arg)] : null);
const nameOf = arg => N.provider(providerId(arg))?.label ?? t(String(arg), String(arg));

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const readText = p => { try { return readFileSync(p, "utf8"); } catch { return null; } };

export default {
  id: "alert.connect",
  validate(a) { return argsProblems("alert.connect", a); },
  async probe(a) {
    const form = formOf(a.provider);
    const now = readAlert();
    const had = now.channel ?? (existsSync(alertPath()) ? "unusable" : null);
    if (!form) return { form: false, had };
    const r = form.read();
    let current = null;
    try { current = JSON.parse(readText(alertPath()) ?? "null"); } catch { /* not JSON: compared as no file */ }
    const want = form.conf(r);
    // What the file holds is compared, never returned: the card says only its channel.
    return { form: true, group: !!r.group, token: !!r.token, had, same: !!want && same(current, want) };
  },
  plan(a, probe) {
    const form = formOf(a.provider);
    const name = nameOf(a.provider);
    if (!form) {
      // No alert form for this provider: not an error, the part is Unsupported here (the engine refuses its run).
      return {
        summary: `No alert channel for ${name.en}`,
        title: t("No alert channel for this provider", "Pas de canal d'alerte pour ce fournisseur"),
        body: t(`The guard cannot write to ${name.en} by itself yet: its messages stay in Alta, Company and the journal.`,
          `Le gardien ne sait pas encore écrire sur ${name.fr} tout seul : ses messages restent dans Alta, Company et le journal.`),
        unsupported: t(`${name.en} has no alert form: the guard can alert on ${N.ALERT_PROVIDERS.join(", ")}.`,
          `${name.fr} n'a pas de forme d'alerte : le gardien sait alerter sur ${N.ALERT_PROVIDERS.join(", ")}.`),
        reversible: true,
        undo: { how: "auto" },
      };
    }
    const had = probe?.had;
    /** @type {import("./proc.mjs").PlanCard} */
    const card = {
      summary: `Set the owner's alert channel to ${name.en}`,
      title: form.title,
      body: form.body,
      items: [
        { name: t("The alert channel", "Le canal d'alerte"), what: form.what, ...(probe?.same ? { done: true } : {}) },
      ],
      duration: t("a second", "une seconde"),
      writes: [form.writes],
      reversible: true,
      undo: { how: "auto", text: had
        ? t("Puts back the previous alert channel.", "Remet le canal d'alerte d'avant.")
        : t("Removes the alert channel: the guard's messages stay in Alta.", "Retire le canal d'alerte : les messages du gardien restent dans Alta.") },
      ...(probe?.same ? { already: true } : {}),
    };
    if (had && had !== form.channel) card.body = t(`${card.body.en} It replaces the previous alert channel (${had}).`, `${card.body.fr} Il remplace le canal d'alerte d'avant (${had}).`);
    const blocked = probe ? form.blocked(probe) : null;
    if (blocked) card.blocked = blocked;
    return card;
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { log, keep } = {}) {
    const form = formOf(a.provider);
    if (!form) return { ok: false, error: `${providerId(a.provider)} has no alert form` };
    const r = form.read();
    const blocked = form.blocked(r);
    if (blocked) return { ok: false, error: blocked.en };
    const conf = form.conf(r);
    if (!conf) return { ok: false, error: `no alert channel for ${providerId(a.provider)}` };
    keep?.({ before: readText(alertPath()) });
    writeAlert(conf);
    log?.("alert channel set", { channel: conf.channel });
    return { ok: true };
  },
  async verify(a) {
    const form = formOf(a.provider);
    const now = readAlert();
    return { ok: !!form && now.channel === form.channel && !now.problem };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async undo(a, { state } = {}) {
    const p = alertPath();
    if (typeof state?.before === "string") {
      const tmp = `${p}.undo`;
      writeFileSync(tmp, state.before, { mode: 0o600 });
      renameSync(tmp, p);
    } else if (existsSync(p)) rmSync(p);
    return { ok: true };
  },
};
