// Executor alert.connect { channel }: the owner's alert channel (alta-chart §13, "Telling"; RFC 0004 §5h), written
// from the provider a need is bound to (the chart alta-os, its need `alert`, part `alert`). The guard tells the owner
// through it with no runtime: the engine's sender `pulse.py tell`, direct HTTPS (server/charts/tell.mjs).
//
// `channel: "telegram"` writes ~/.config/alta/alert.json (mode 600, atomically):
//
//   { "channel": "telegram-bot",
//     "telegram-bot": { "chat_id": "<the owner's Telegram group>", "token_source": "keychain:ai.altasystem.telegram-bot/default" } }
//
// - the destination is the group the engine recorded when it found the owner's hello (`telegram_group` in
//   ~/.config/alta/system.toml, the agents part, O7); without it the card is blocked;
// - the bot token is never in the file, never read here: `token_source` names the item where Alta keeps it (the login
//   keychain on macOS, the Secret Service on Linux; written by channel.connect and the engine's agents part when the
//   owner gave the token). The probe asks only whether the item exists (its attributes, never its value); without it
//   the card is blocked. pulse.py resolves the reference at send time only.
//
// Nothing is sent, nothing typed. Undo (auto): the file before is put back as it was, or the file is removed when there
// was none. Proof: the check `alert { provider: "telegram" }`.

import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { HOME } from "../lib/paths.mjs";
import { alertPath, readAlert, writeAlert } from "../lib/alert.mjs";
import { parseTopString, systemTomlPath } from "../lib/target.mjs";
import { argsProblems } from "./args.mjs";

const t = (en, fr) => ({ en, fr });

/** Where Alta keeps the Telegram bot token (the same item as channel.connect's and the engine's TG_KEYCHAIN). */
export const TELEGRAM_TOKEN = { service: "ai.altasystem.telegram-bot", account: "default" };
const GROUP = /^-100[0-9]{5,}$/;

/**
 * Does Alta keep this secret? Its attributes only, never its value: `security find-generic-password` without -w on
 * macOS, `secret-tool lookup` with its output thrown away on Linux. ALTA_PLATFORM_SECURITY names a fake (tests); with
 * WORLD_SANDBOX=1 and no fake, nothing is asked and the answer is no.
 */
export function secretKept({ service, account }, platform = process.platform) {
  const fake = process.env.ALTA_PLATFORM_SECURITY;
  if (!fake && process.env.WORLD_SANDBOX === "1") return false;
  const [bin, args] = platform === "darwin"
    ? [fake ?? "/usr/bin/security", ["find-generic-password", "-s", service, "-a", account]]
    : platform === "linux" ? [fake ?? "secret-tool", ["lookup", "service", service, "account", account]] : [null, []];
  if (!bin) return false;
  const r = spawnSync(bin, args, { stdio: "ignore", timeout: 10_000 });
  return r.status === 0;
}

/** The owner's Telegram group the engine recorded (system.toml `telegram_group`), or null. */
export function telegramGroup(home = HOME) {
  try {
    const g = parseTopString(readFileSync(systemTomlPath(home), "utf8"), "telegram_group");
    return typeof g === "string" && GROUP.test(g) ? g : null;
  } catch { return null; }
}

/** The alert.json of a provider (no token: a reference to where it is kept). */
export function alertConf(channel, dest) {
  if (channel === "telegram") return { channel: "telegram-bot", "telegram-bot": { chat_id: dest.group, token_source: `keychain:${TELEGRAM_TOKEN.service}/${TELEGRAM_TOKEN.account}` } };
  return null;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const readText = p => { try { return readFileSync(p, "utf8"); } catch { return null; } };

export default {
  id: "alert.connect",
  validate(a) { return argsProblems("alert.connect", a); },
  async probe(a) {
    const group = telegramGroup();
    const now = readAlert();
    let current = null;
    try { current = JSON.parse(readText(alertPath()) ?? "null"); } catch {}
    const want = group ? alertConf(a.channel, { group }) : null;
    // What the file holds is compared, never returned: the card says only its channel.
    return { group: !!group, token: secretKept(TELEGRAM_TOKEN), had: now.channel ?? (existsSync(alertPath()) ? "unusable" : null), same: !!want && same(current, want) };
  },
  plan(a, probe) {
    const had = probe?.had;
    const card = {
      summary: "Set the owner's alert channel to Telegram",
      title: t("Alerts on Telegram, even when your agents are down", "Les alertes sur Telegram, même quand tes agents sont arrêtés"),
      body: t(
        "When something needs you (a repair to allow, a repair that gave up), the guard writes in your Telegram group by itself, without your agents' runtime. Your bot's token stays where Alta keeps it: the file only says where to find it.",
        "Quand quelque chose a besoin de toi (une réparation à autoriser, une réparation abandonnée), le gardien écrit dans ton groupe Telegram tout seul, sans le moteur de tes agents. Le jeton de ton bot reste là où Alta le garde : le fichier dit seulement où le trouver."),
      items: [
        { name: t("Your alert channel", "Ton canal d'alerte"), what: t("Telegram, your group", "Telegram, ton groupe"), ...(probe?.same ? { done: true } : {}) },
      ],
      duration: t("a second", "une seconde"),
      writes: ["~/.config/alta/alert.json (mode 600): the channel and your group, a reference to the bot token, never the token"],
      reversible: true,
      undo: { how: "auto", text: had
        ? t("Puts back the alert channel you had.", "Remet le canal d'alerte que tu avais.")
        : t("Removes the alert channel: the guard's messages stay in the game.", "Retire le canal d'alerte : les messages du gardien restent dans le jeu.") },
      ...(probe?.same ? { already: true } : {}),
    };
    if (had && had !== "telegram-bot") card.body = t(`${card.body.en} It replaces the alert channel you had (${had}).`, `${card.body.fr} Il remplace le canal d'alerte que tu avais (${had}).`);
    if (probe && !probe.group) card.blocked = t("Your Telegram group is not known yet: bring in the agents with Telegram first.", "Ton groupe Telegram n'est pas encore connu : fais d'abord venir les agents avec Telegram.");
    else if (probe && !probe.token) card.blocked = t("Alta does not keep your bot's token yet: connect your Telegram bot by pasting its token in the game first.", "Alta ne garde pas encore le jeton de ton bot : branche d'abord ton bot Telegram en collant son jeton dans le jeu.");
    return card;
  },
  async run(a, { log, keep } = {}) {
    const group = telegramGroup();
    if (!group) return { ok: false, error: "the owner's Telegram group is not recorded yet (the agents part with Telegram)" };
    if (!secretKept(TELEGRAM_TOKEN)) return { ok: false, error: "Alta does not keep the bot token: connect the Telegram bot in the game first" };
    const conf = alertConf(a.channel, { group });
    if (!conf) return { ok: false, error: `no alert channel for ${a.channel}` };
    keep?.({ before: readText(alertPath()) });
    writeAlert(conf);
    log?.("alert channel set", { channel: conf.channel });
    return { ok: true };
  },
  async verify(a) { return { ok: readAlert().channel === "telegram-bot" && !readAlert().problem }; },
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
