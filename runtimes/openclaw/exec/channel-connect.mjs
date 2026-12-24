// Executor channel.connect: connects a chat channel to OpenClaw, so the owner can talk to the agents from their phone.
// Constant argv only, each command seen in the docs of OpenClaw 2026.12.12 (docs/channels/*, docs/cli/*):
//
// Telegram, way `page` (the owner pasted the bot token in the card; it reaches this executor through the run context,
// `ctx.secret("token")`, a Buffer given once):
//   1. openclaw secrets store set TELEGRAM_BOT_TOKEN --kind secret --value-file -
//        the token on standard input only; the command's output is dropped; the Buffer is zeroed after
//   2. openclaw config set --batch-json '[{ path: channels.telegram.botToken, ref: { source: store, … } },
//        { path: channels.telegram.enabled, value: true }]'
//        the config holds a reference to the store entry, never the token, and the switch, in ONE write: two writes a
//        second apart leave the Gateway stuck in its reload. A write that ends badly is read back (`config get`).
// Telegram, way `terminal` (no token given, a local Mac): a Terminal window runs `openclaw channels add --channel
//   telegram`, OpenClaw's guided setup, where the owner pastes the token themselves (server/exec/terminal.mjs).
// Slack (Socket Mode, docs/channels/slack/setup.md) and Discord (docs/channels/discord/setup.md), way `page`: their
//   plugin first when OpenClaw does not have it yet (`openclaw plugins install @openclaw/<id>`, from OpenClaw's own
//   catalog), then each token into the secret store on standard input and a reference to it in the config, as for
//   Telegram: Slack's bot token (xoxb-…) and app-level token (xapp-…, `ctx.secret("app_token")`), `mode` socket;
//   Discord's bot token (`channels.discord.token`). Discord's application is set up by the run with that token
//   (lib/discord.mjs prepareApp): the Message Content intent on, its id and its owner read. The owner is the person
//   allowed to talk with the agents (`channels.discord.allowFrom`), so no pairing code is asked; an application a team
//   owns names no person: pairing stays. The token is also kept in the login keychain, for the bot's channels
//   (channel.rooms).
// WhatsApp, way `page`: its plugin first when OpenClaw does not have it yet, then the account closed to everyone but its
//   owner, then the QR code to scan (../lib/whatsapp.mjs). Nothing secret passes through Alta.
//
// Why not `channels add --token-file`: OpenClaw keeps the PATH of that file in its config (`channels.telegram.tokenFile`,
// read at every start; the setup adapter's patch is `{ tokenFile }`), so a temporary file deleted after the run would
// break the channel, and `/dev/stdin` is refused (a token file must be a regular file). `--token <token>` would put the
// token in argv (seen by `ps`): never. `--use-env` would put it in the program's environment: never. OpenClaw's own
// secret store, fed on standard input, is the documented safe input (docs/cli/secrets.md "Set values safely").
//
// Undo (shown on the card), for the page way: `openclaw config unset channels.<id>`, then
// `openclaw secrets store rm <NAME> --yes` for each token; WhatsApp: `openclaw channels remove --channel whatsapp --delete`. Proof: the `channel { id }` check.

import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { openInTerminal } from "../../../server/exec/terminal.mjs";
import { oc, ocJson, say, shown } from "../lib/oc.mjs";
import { STATUS, linkedOf, whyNot } from "../lib/linked.mjs";
import { tokenAccepted } from "../lib/token-check.mjs";
import { DISCORD_KEYCHAIN, prepareApp } from "../lib/discord.mjs";
import { LOCK } from "./link.mjs";
import { QR, closedWrites, link, openNow } from "../lib/whatsapp.mjs";
import { SLACK_KEYCHAIN, USER, people, person } from "../lib/slack.mjs";

/** How long a bot's service is asked again before its refusal of the token is believed. */
export const ACCEPT = { ms: 20000 };
export const CHANNELS = ["telegram", "whatsapp", "slack", "discord"];
export const STORE_NAME = "TELEGRAM_BOT_TOKEN";
const LABEL = { telegram: "Telegram", whatsapp: "WhatsApp", slack: "Slack", discord: "Discord" };

/** The tokens of a channel typed in the card: the run's secret, its store entry, the config path that refers to it. */
export const TOKENS = {
  telegram: [{ secret: "token", store: STORE_NAME, path: "channels.telegram.botToken" }],
  slack: [
    { secret: "token", store: "SLACK_BOT_TOKEN", path: "channels.slack.botToken" },
    { secret: "app_token", store: "SLACK_APP_TOKEN", path: "channels.slack.appToken" },
  ],
  discord: [{ secret: "token", store: "DISCORD_BOT_TOKEN", path: "channels.discord.token" }],
};
/** The OpenClaw plugin of a channel that does not ship with it (docs/channels/<id>.md "Install"). */
export const PLUGINS = { whatsapp: "@openclaw/whatsapp", slack: "@openclaw/slack", discord: "@openclaw/discord" };
const storeSet = name => ["secrets", "store", "set", name, "--kind", "secret", "--value-file", "-"];
/** The settings that turn a channel on, beside its tokens' references: [path, value]. */
const SETTINGS = {
  telegram: [["channels.telegram.enabled", true]],
  // Closed to everybody but the owner (`owner`, below): a person not on the list gets no answer at all, never a
  // pairing code (docs/channels/slack/access-control.md), and only the channels Alta makes are read. No introduction
  // posted in them.
  slack: [["channels.slack.mode", "socket"], ["channels.slack.dmPolicy", "allowlist"], ["channels.slack.groupPolicy", "allowlist"], ["channels.slack.joinIntro", false], ["channels.slack.enabled", true]],
  discord: [["channels.discord.enabled", true]],
};
/** What a channel's connection writes in the config: its tokens' references, then its settings. */
const writes = (channel, more = []) => [
  ...(TOKENS[channel] ?? []).map(x => ({ path: x.path, ref: { source: "store", provider: "default", id: x.store } })),
  ...[...(SETTINGS[channel] ?? []), ...more].map(([path, value]) => ({ path, value })),
];
/**
 * The channel's whole config in ONE write (`config set --batch-json`). Two writes a second apart do not work: the
 * second reaches the Gateway while it reloads the first, the reload is given up ("superseded"), the command is
 * aborted after its wait though the value is written, and the Gateway then refuses every setup call (a WhatsApp QR
 * included) until it restarts.
 */
const batchSet = (channel, more) => ["config", "set", "--batch-json", JSON.stringify(writes(channel, more))];

/**
 * The batched write, trusted by what the config then says and not by how the command ended: OpenClaw writes, then
 * reloads the channel and may answer late. A command that did not end well is read back (`config get` of each path):
 * it holds when every value is the one asked for (a reference reads back with its id hidden: its source and provider
 * say it).
 */
/** @param {string} channel @param {{ signal?: AbortSignal, more?: [string, any][] }} [opts] `more`: settings of this run, beside the channel's own */
async function configWrite(channel, { signal, more } = {}) {
  const r = await oc(batchSet(channel, more), { signal, timeout: 90000, quiet: true });
  if (r.ok || r.aborted) return r;
  for (const w of writes(channel, more)) {
    const back = await ocJson(["config", "get", w.path, "--json"], { signal, timeout: 20000 });
    const held = back.ok && (w.ref ? back.json?.source === w.ref.source && back.json?.provider === w.ref.provider : JSON.stringify(back.json) === JSON.stringify(w.value));
    if (!held) return r;
  }
  return { ...r, ok: true, readBack: true };
}

/** The commands of each way, in order. `page[channel]`: each token stored then referred to, then the settings. */
export const COMMANDS = {
  page: Object.fromEntries(Object.entries(TOKENS).map(([c, ts]) => [c, [...ts.map(x => storeSet(x.store)), batchSet(c, c === "slack" ? [["channels.slack.allowFrom", ["<the person chosen>"]]] : undefined)]])),
  plugin: Object.fromEntries(Object.entries(PLUGINS).map(([c, p]) => [c, ["plugins", "install", p]])),
  terminal: { telegram: ["channels", "add", "--channel", "telegram"] },
};
/**
 * The undo shown on the card. A channel connected from the page holds references to the secret store: `channels remove`
 * cannot read them and ends badly, and removing the store entries first leaves OpenClaw unable to list its channels
 * (OpenClaw 2026.12.13, played on a real one: scripts/ci/live-channels.mjs). So the channel's config goes first, whole,
 * then each store entry. WhatsApp holds no reference: `channels remove`.
 */
export const undoCommands = (channel, page) => (page
  ? [["config", "unset", `channels.${channel}`], ...(TOKENS[channel] ?? []).map(x => ["secrets", "store", "rm", x.store, "--yes"])]
  : [["channels", "remove", "--channel", channel, "--delete"]]);

/** Can a Terminal window open here? A local Mac or Linux desktop with a terminal and a screen. */
const terminalHere = env => env?.host?.mode !== "hosted" && ["terminal", "gui"].every(n => (env?.host?.has ?? []).includes(n));

/** Alta's own copy of the token, for the later Telegram steps (the group found from the owner's hello, the topics):
 *  OpenClaw's store is write-only. The login keychain through `security -i` on standard input (never an argv); on a
 *  test machine only the fake ALTA_PLATFORM_SECURITY. Same item as the engine's (alta-bootstrap TG_KEYCHAIN). */
export const KEYCHAIN = { service: "ai.altasystem.telegram-bot", account: "default" };
export function keepInKeychain(token, item = KEYCHAIN) {
  const bin = process.env.ALTA_PLATFORM_SECURITY ?? (process.platform === "darwin" && process.env.ALTA_SANDBOX !== "1" ? "/usr/bin/security" : null);
  if (!bin) return Promise.resolve(false);
  const cmd = Buffer.concat([Buffer.from(`add-generic-password -U -s "${item.service}" -a "${item.account}" -w "`), token, Buffer.from('"\n')]);
  return new Promise(res => {
    const p = spawn(bin, ["-i"], { stdio: ["pipe", "ignore", "ignore"] });
    p.on("error", () => res(false));
    p.on("close", code => res(code === 0));
    p.stdin.on("error", () => {}); // a program that ended before reading it: `close` says how
    p.stdin.end(cmd, () => cmd.fill(0));
  });
}

/** A secret of the run, once: a Buffer, or null. */
function takeSecret(ctx, name = "token") {
  const s = typeof ctx?.secret === "function" ? ctx.secret(name) : null;
  if (s === null || s === undefined) return null;
  return Buffer.isBuffer(s) ? s : Buffer.from(String(s), "utf8");
}

const isSpace = b => b === 0x20 || b === 0x09 || b === 0x0a || b === 0x0d;
const isDigit = b => b >= 0x30 && b <= 0x39;
const isTail = b => isDigit(b) || (b >= 0x41 && b <= 0x5a) || (b >= 0x61 && b <= 0x7a) || b === 0x5f || b === 0x2d;
/**
 * The token without surrounding spaces, as a view of the same Buffer (no copy, no string), or null when it is not
 * the shape of a Telegram bot token (digits, ":", 30 to 64 of A-Z a-z 0-9 _ -). The value is never put in a message.
 */
export function botToken(buf) {
  let s = 0, e = buf.length;
  while (s < e && isSpace(buf[s])) s++;
  while (e > s && isSpace(buf[e - 1])) e--;
  const t = buf.subarray(s, e);
  const colon = t.indexOf(0x3a);
  if (colon < 5 || colon > 12) return null;
  for (let i = 0; i < colon; i++) if (!isDigit(t[i])) return null;
  const tail = t.length - colon - 1;
  if (tail < 30 || tail > 64) return null;
  for (let i = colon + 1; i < t.length; i++) if (!isTail(t[i])) return null;
  return t;
}

/** The value without surrounding spaces, as a view of the same Buffer. */
function trimmed(buf) {
  let s = 0, e = buf.length;
  while (s < e && isSpace(buf[s])) s++;
  while (e > s && isSpace(buf[e - 1])) e--;
  return buf.subarray(s, e);
}
const isWord = b => isDigit(b) || (b >= 0x41 && b <= 0x5a) || (b >= 0x61 && b <= 0x7a);
/** A Slack token of the given prefix (`xoxb-`, `xapp-`): the prefix, then 20 to 250 of A-Z a-z 0-9 and -. Or null. */
export function slackToken(buf, prefix) {
  const t = trimmed(buf);
  if (t.length < prefix.length + 20 || t.length > prefix.length + 250 || t.subarray(0, prefix.length).toString("latin1") !== prefix) return null;
  for (let i = prefix.length; i < t.length; i++) if (!isWord(t[i]) && t[i] !== 0x2d) return null;
  return t;
}
/** A Discord bot token: three parts of A-Z a-z 0-9 _ - joined by dots, 50 to 120 in all. Or null. */
export function discordToken(buf) {
  const t = trimmed(buf);
  if (t.length < 50 || t.length > 120) return null;
  let dots = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === 0x2e) { if (i === 0 || t[i - 1] === 0x2e) return null; dots++; }
    else if (!isTail(t[i])) return null;
  }
  return dots === 2 && t[t.length - 1] !== 0x2e ? t : null;
}
/** The token of a channel's secret in the right shape, or null. */
const SHAPE = {
  telegram: { token: botToken },
  slack: { token: b => slackToken(b, "xoxb-"), app_token: b => slackToken(b, "xapp-") },
  discord: { token: discordToken },
};
const SHAPE_WORDS = {
  telegram: { token: "this does not look like a Telegram bot token (digits, a colon, then letters and digits)" },
  slack: { token: "this does not look like a Slack bot token (xoxb-…)", app_token: "this does not look like a Slack app-level token (xapp-…)" },
  discord: { token: "this does not look like a Discord bot token (three parts joined by dots)" },
};

/** What a value that is not the token asked for looks like, by its first letters: never the value itself. */
function looksLike(buf) {
  const t = trimmed(buf), head = t.subarray(0, 5).toString("latin1");
  if (head === "xoxb-") return "token";
  if (head === "xapp-") return "app_token";
  if (/^xox[a-z]/.test(head)) return "other-token";
  return t.length === 32 && /^[0-9a-f]{32}$/.test(t.toString("latin1")) ? "app-credential" : undefined;
}
/**
 * A token typed in the page, checked before the agreement (POST /api/runs/secrets/check): its shape, then its own
 * service. Read only: nothing is stored. A value of the wrong shape is never sent anywhere (`why: "shape"`, and
 * `looks` when it is another secret of Slack: the other field's token, a user token, an App Credential).
 * @param {string} channel @param {string} name @param {Buffer} buf @param {{ signal?: AbortSignal }} [opts]
 */
export async function checkToken(channel, name, buf, { signal } = {}) {
  const shape = SHAPE[channel]?.[name];
  if (!shape) return null;
  const value = shape(buf);
  if (!value) { const looks = channel === "slack" ? looksLike(buf) : undefined; return { answer: "refused", why: "shape", ...(looks && looks !== name ? { looks } : {}) }; }
  const said = await tokenAccepted(/** @type {any} */ (channel), /** @type {any} */ (name), value.toString(), { signal });
  // Slack's tokens do not say who made the app: the page shows the persons of the workspace, and its owner is one.
  if (channel !== "slack" || name !== "token" || said.answer !== "accepted") return said;
  return { ...said, ...(await people(value.toString(), { signal }) ?? {}) };
}

/** Is the channel's plugin on this machine? `channels list --all --json` → `chat.<id>.installed`; null: unknown. */
async function pluginHere(channel, signal) {
  if (!PLUGINS[channel]) return true;
  const r = await ocJson(["channels", "list", "--all", "--json"], { signal, timeout: 20000 });
  if (!r.ok || !r.json?.chat) return null;
  return r.json.chat[channel]?.installed === true;
}

/**
 * The channel's accounts in OpenClaw that answer: WhatsApp's once linked, a bot's once its service accepts the token
 * (lib/linked.mjs); an account left without a session, or holding a false token, does not count. A channel whose
 * status does not say counts by its account; null: unknown.
 */
async function accounts(channel, signal) {
  const r = await ocJson(["channels", "list", "--json"], { signal, timeout: 20000 });
  if (!r.ok || !r.json?.chat) return null;
  const a = r.json.chat[channel]?.accounts;
  const n = Array.isArray(a) ? a.length : 0;
  if (!n) return n;
  const st = await ocJson(STATUS(channel), { signal, timeout: 30000 });
  const answers = st.ok ? linkedOf(st.json, channel) : null;
  // Linked and open to others is not in place: connecting again closes it (lib/whatsapp.mjs).
  if (channel === "whatsapp" && answers && await openNow(signal)) return 0;
  return channel === "whatsapp" || channel === "telegram" ? answers : answers ?? n;
}

/**
 * After the tokens are in: does the service accept them? OpenClaw starts the channel after the write, so a "no" is
 * asked again for a while before it is believed. true, "refused" (the service answered no), "unreachable" (the
 * service was not reached from this machine: nothing says the token is false), "off" (OpenClaw does not know the
 * channel: it is not running there), or null when OpenClaw does not say.
 */
async function accepted(channel, signal) {
  const until = Date.now() + ACCEPT.ms;
  for (;;) {
    const n = await accounts(channel, signal);
    if (n) return true;
    if (signal?.aborted || Date.now() >= until) {
      if (n === null) return null;
      const st = await ocJson(STATUS(channel), { signal, timeout: 30000 });
      return (st.ok ? whyNot(st.json, channel) : /unknown channel/i.test(st.err ?? "") ? "off" : null) ?? "refused";
    }
    await sleep(Math.min(2000, ACCEPT.ms / 4), undefined, { signal }).catch(() => {});
  }
}

/** What the card says when the service was not reached: the token is kept, and nothing says it is false. */
const unreachable = (label, many) => `${label} could not be reached from this Mac, so ${many ? "these tokens are" : "this token is"} not checked yet: ${many ? "they are" : "it is"} kept. Check the internet connection, then run this again`;

/** A token the service refused before anything was stored: what to copy again, and where. */
function refusedFirst(label, kind, why, channel) {
  if (why === "scope") return "the app-level token lacks the scope connections:write: nothing was changed. Generate a new one in Basic Information, App-Level Tokens, Generate Token and Scopes, with that scope";
  const where = channel === "slack" ? (kind === "bot token" ? " (OAuth & Permissions, Bot User OAuth Token)" : " (Basic Information, App-Level Tokens)") : channel === "telegram" ? " (from BotFather)" : "";
  return `${label} does not accept this ${kind}: nothing was changed, the tokens held stay. Copy it again${where} and paste it once more`;
}
/** The service not reached before anything was stored. */
const notReachedFirst = label => `${label} could not be reached from this Mac, so the tokens could not be checked: nothing was changed. Check the internet connection, then run this again`;

/** The card of Slack or Discord: its tokens typed here, its plugin first when it is missing. */
function tokenCard(a, probe, label, already, undo) {
  const slack = a.channel === "slack";
  const plugin = probe?.plugin === false;
  const cmds = [...(plugin ? [COMMANDS.plugin[a.channel]] : []), ...COMMANDS.page[a.channel]];
  return {
    summary: `Connect ${label} to OpenClaw`,
    title: say(slack ? "Connect the Slack app" : "Connect the Discord bot", slack ? "Brancher l'app Slack" : "Brancher le bot Discord"),
    body: say(
      (slack ? "The app's two tokens go here: the bot token (xoxb-…) and the app-level token (xapp-…)." : "The bot's token goes here.")
        + (slack ? " They go from this page to this Mac only, where the agents' program keeps them locked. They are never shown, logged or kept anywhere else."
          : " It goes from this page to this Mac only, which keeps it locked. Alta then turns on the bot's Message Content intent in Discord, and lets the owner of the application talk with the agents.")
        + (plugin ? ` OpenClaw first adds its ${label} plugin, from its own catalog.` : ""),
      (slack ? "Les deux jetons de l'app se collent ici : le jeton du bot (xoxb-…) et le jeton d'app (xapp-…)." : "Le jeton du bot se colle ici.")
        + (slack ? " Ils vont de cette page à ce Mac seulement, où le programme des agents les garde sous clé. Ils ne sont jamais affichés, notés ni gardés ailleurs."
          : " Il va de cette page à ce Mac seulement, qui le garde sous clé. Alta active ensuite l'accès au contenu des messages (Message Content) dans Discord, et laisse le propriétaire de l'application parler aux agents.")
        + (plugin ? ` OpenClaw ajoute d'abord son extension ${label}, depuis son propre catalogue.` : "")),
    ways: ["page"],
    secret: { input: "token", ...(slack ? { inputs: ["token", "app_token"] } : {}), via: "stdin" },
    command: cmds.map(shown).join("\n"),
    items: [
      ...(plugin ? [{ name: say(`The ${label} plugin`, `L'extension ${label}`), what: say("added to OpenClaw", "ajoutée à OpenClaw") }] : []),
      { name: say(slack ? "The app's tokens" : "The bot's token", slack ? "Les jetons de l'app" : "Le jeton du bot"), what: say("kept locked on this Mac", "gardé sous clé sur ce Mac") },
      ...(slack ? [] : [{ name: say("The bot's settings", "Les réglages du bot"), what: say("set in Discord", "faits dans Discord") }]),
      { name: say(`The ${label} channel`, `Le canal ${label}`), what: say("turned on in OpenClaw", "allumé dans OpenClaw") },
    ],
    duration: say(plugin ? "about 1 min" : "a few seconds", plugin ? "environ 1 min" : "quelques secondes"),
    writes: [...(plugin ? [`OpenClaw's plugins: ${PLUGINS[a.channel]}`] : []), `OpenClaw's locked values: ${TOKENS[a.channel].map(x => x.store).join(", ")}`, `OpenClaw's config: channels.${a.channel}`, ...(slack ? [] : ["Discord: the application's Message Content intent", "The login keychain: the bot's token, for its channels"])],
    reversible: true, ...(already ? { already: replaces(label, slack ? 2 : 1) } : {}), undo,
  };
}

/**
 * What the card says of a channel already connected: the run is no mere check, the token typed replaces the one held
 * (the page's "Connect again").
 */
function replaces(label, n) {
  return n > 1
    ? say(`${label} is already connected: the new tokens replace the old ones.`, `${label} est déjà connecté\u00a0: les nouveaux jetons remplacent les anciens.`)
    : say(`${label} is already connected: the new token replaces the old one.`, `${label} est déjà connecté\u00a0: le nouveau jeton remplace l'ancien.`);
}

/** Slack or Discord from the card: the plugin when missing, then each token stored and referred to, then the settings. */
async function connectWithTokens(a, ctx) {
  const { signal, log } = ctx;
  const label = LABEL[a.channel];
  if (a.channel === "slack" && !a.owner) return { ok: false, error: "nobody is chosen to talk with the agents: nothing was changed. Connect Slack from its page (System, Channels, Slack)" };
  const taken = TOKENS[a.channel].map(x => ({ ...x, buf: takeSecret(ctx, x.secret) }));
  try {
    for (const x of taken) {
      if (!x.buf) return { ok: false, error: `the ${label} ${x.secret === "app_token" ? "app-level token" : "token"} goes in the card` };
      x.value = SHAPE[a.channel][x.secret](x.buf);
      if (!x.value) return { ok: false, error: SHAPE_WORDS[a.channel][x.secret] };
    }
    // Each token asked to the service first: one it refuses, or a service not reached, stores nothing, so the tokens
    // that work stay ("Connect again").
    const apps = new Set();
    for (const x of taken) {
      const kind = x.secret === "app_token" ? "app-level token" : a.channel === "slack" ? "bot token" : "token";
      const c = await tokenAccepted(a.channel, x.secret, x.value.toString(), { signal });
      if (c.answer === "refused") { log?.("token refused before it was stored"); return { ok: false, error: refusedFirst(label, kind, c.why, a.channel) }; }
      if (c.answer === "unreachable") { log?.("service not reached before the tokens were stored"); return { ok: false, error: notReachedFirst(label) }; }
      if (c.app) apps.add(c.app);
    }
    // Two tokens of two apps: Slack accepts each one, and no message would ever arrive.
    if (apps.size > 1) { log?.("tokens of two apps"); return { ok: false, error: "these two tokens belong to two different Slack apps: nothing was changed. Copy both from the same app" }; }
    if (a.channel === "slack" && await person(taken.find(x => x.secret === "token").value.toString(), a.owner, { signal }) === false) return { ok: false, error: "the person chosen is not in this Slack workspace: nothing was changed" };
    // Discord: the application's settings, with the token just accepted, before anything is stored.
    const app = a.channel === "discord" ? await prepareApp(taken[0].value, { signal }) : null;
    if (app && !app.ok) { log?.("the Discord application is not ready"); return { ok: false, error: app.error }; }
    if (app?.id) log?.("the Discord application is set up", { intent: "message content" });
    const here = await pluginHere(a.channel, signal);
    if (here === false) {
      const r = await oc(COMMANDS.plugin[a.channel], { signal, timeout: 300000 });
      if (!r.ok) { log?.("plugin not installed"); return { ok: false, error: r.aborted ? "cancelled" : `OpenClaw did not add its ${label} plugin (${shown(COMMANDS.plugin[a.channel])})` }; }
      log?.("plugin installed", { plugin: PLUGINS[a.channel] });
    }
    for (const x of taken) {
      const stored = await oc(storeSet(x.store), { stdin: x.value, signal, timeout: 30000, quiet: true });
      if (!stored.ok) { log?.("token not stored"); return { ok: false, error: stored.aborted ? "cancelled" : "OpenClaw did not take the token" }; }
    }
    log?.("tokens kept locked on this Mac");
    /** @type {[string, any][]} */
    const more = [];
    if (app?.id) {
      if (await keepInKeychain(taken[0].value, DISCORD_KEYCHAIN)) log?.("token ready for the bot's channels");
      more.push(["channels.discord.applicationId", app.id]);
      // The owner of the application is let in; whoever was let in before stays.
      if (app.owner) {
        const had = await ocJson(["config", "get", "channels.discord.allowFrom", "--json"], { signal, timeout: 20000 });
        more.push(["channels.discord.allowFrom", [...new Set([...(had.ok && Array.isArray(had.json) ? had.json.map(String) : []), app.owner])]]);
        // Nobody else: a stranger's direct message gets no answer, not even OpenClaw's pairing code.
        more.push(["channels.discord.dmPolicy", "allowlist"]);
      }
    }
    // Slack: the person chosen in the page, and nobody else.
    if (a.channel === "slack") {
      if (await keepInKeychain(taken.find(x => x.secret === "token").value, SLACK_KEYCHAIN)) log?.("token ready for the app's channels");
      more.push(["channels.slack.allowFrom", [a.owner]]);
    }
    const r = await configWrite(a.channel, { signal, more });
    if (!r.ok) { log?.("channel not turned on"); return { ok: false, error: r.aborted ? "cancelled" : `the tokens are kept, but ${label} could not be turned on (openclaw config set failed)` }; }
    log?.("channel set", { channel: a.channel });
    const answer = await accepted(a.channel, signal);
    const many = TOKENS[a.channel].length > 1;
    if (answer === "unreachable") { log?.("service not reached"); return { ok: false, error: unreachable(label, many) }; }
    if (answer === "off") { log?.("channel not started"); return { ok: false, error: `the ${many ? "tokens are" : "token is"} kept, but OpenClaw did not start ${label}: run this again` }; }
    if (answer === "refused") { log?.("token refused"); return { ok: false, error: `${label} does not accept ${many ? "these tokens" : "this token"}: copy ${many ? "them" : "it"} again and paste ${many ? "them" : "it"} once more` }; }
    return { ok: true, set: true, way: "page", ...(app?.owner || a.owner ? { who: app?.owner ?? a.owner } : {}) };
  } finally {
    for (const x of taken) x.buf?.fill(0);
  }
}

export default {
  id: "channel.connect",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) {
      if (k === "token" || k === "app_token") p.push(`${k} is a secret: it is never given in args`);
      else if (k !== "channel" && k !== "owner") p.push(`unknown argument ${k}`);
    }
    if (!CHANNELS.includes(a?.channel)) p.push(`channel must be one of ${CHANNELS.join(", ")}`);
    if (a?.owner !== undefined && (a.channel !== "slack" || typeof a.owner !== "string" || !USER.test(a.owner))) p.push("owner: the Slack id of the person who talks with the agents (Slack only)");
    return p;
  },
  async probe(a, env) {
    return { accounts: await accounts(a.channel), terminal: terminalHere(env), ...(PLUGINS[a.channel] ? { plugin: await pluginHere(a.channel) } : {}) };
  },
  plan(a, probe, env) {
    const term = probe?.terminal ?? terminalHere(env), label = LABEL[a.channel];
    const already = (probe?.accounts ?? 0) > 0;
    const undo = { how: "command", command: undoCommands(a.channel, a.channel !== "whatsapp").map(shown).join("\n"),
      text: say(`To undo: the command shown removes the ${label} account from OpenClaw.`, `Pour revenir en arrière : la commande affichée retire le compte ${label} d'OpenClaw.`) };
    if (a.channel === "slack" || a.channel === "discord") return tokenCard(a, probe, label, already, undo);
    if (a.channel === "whatsapp") {
      const plugin = probe?.plugin === false;
      return {
        summary: "Link WhatsApp with a QR code shown here",
        title: say("Link WhatsApp", "Relier WhatsApp"),
        body: say("A QR code appears here, to scan with WhatsApp on the phone (Linked devices). It renews by itself until it is scanned. Nothing secret passes through Alta."
          + (plugin ? " OpenClaw first adds its WhatsApp plugin, from its own catalog." : ""),
          "Un QR code apparaît ici, à scanner avec WhatsApp sur le téléphone (Appareils connectés). Il se renouvelle tout seul jusqu'au scan. Rien de secret ne passe par Alta."
          + (plugin ? " OpenClaw ajoute d'abord son extension WhatsApp, depuis son propre catalogue." : "")),
        ways: ["page"],
        command: [...(plugin ? [COMMANDS.plugin.whatsapp] : []), ["config", "set", "--batch-json", JSON.stringify(closedWrites())], LOCK, [...QR.start, '{"channel":"whatsapp"}'], [...QR.wait, '{"channel":"whatsapp"}']].map(shown).join("\n") + "\nopenclaw gateway restart   (only when OpenClaw stays busy and gives no QR code)",
        items: [
          ...(plugin ? [{ name: say("The WhatsApp plugin", "L'extension WhatsApp"), what: say("added to OpenClaw", "ajoutée à OpenClaw") }] : []),
          { name: say("WhatsApp link", "Lien WhatsApp"), what: say("the phone as a linked device", "le téléphone comme appareil connecté") },
          { name: say("The contacts", "Les contacts"), what: say("get no code and no answer; groups are left out", "ne reçoivent ni code ni réponse ; les groupes restent à l'écart") },
          { name: say("The agents", "Les agents"), what: say("write only in the owner's own chat: Alta's plugin in OpenClaw holds the rest", "n'écrivent que dans la discussion du propriétaire avec lui-même : le plugin d'Alta dans OpenClaw retient le reste") },
        ],
        duration: say("about 1 min", "environ 1 min"),
        writes: [...(plugin ? [`OpenClaw's plugins: ${PLUGINS.whatsapp}`] : []), "OpenClaw's config: channels.whatsapp, closed to everyone but the owner", "OpenClaw's plugin alta-link", "OpenClaw's channels: a WhatsApp account and its link"], reversible: true, ...(already ? { already: true } : {}), undo,
      };
    }
    return {
      summary: "Connect a Telegram bot to OpenClaw",
      title: say("Connect the Telegram bot", "Brancher le bot Telegram"),
      body: say(
        "The token goes from this page to this Mac only, where the agents' program keeps it locked. It is never shown, logged or kept anywhere else."
          + (term ? " It can also be typed in a Terminal window." : ""),
        "Le jeton va de cette page à ce Mac seulement, où le programme des agents le garde sous clé. Il n'est jamais affiché, noté ni gardé ailleurs."
          + (term ? " Il peut aussi se taper dans une fenêtre Terminal." : "")),
      ways: term ? ["page", "terminal"] : ["page"],
      secret: { input: "token", via: "stdin" },
      command: COMMANDS.page.telegram.map(shown).join("\n"),
      ...(term ? { terminalCommand: shown(COMMANDS.terminal.telegram) } : {}),
      items: [
        { name: say("The bot's token", "Le jeton du bot"), what: say("kept locked on this Mac", "gardé sous clé sur ce Mac") },
        { name: say("Telegram", "Telegram"), what: say("turned on for the agents", "allumé pour les agents") },
      ],
      duration: say("a few seconds", "quelques secondes"),
      writes: ["OpenClaw's locked values: TELEGRAM_BOT_TOKEN", "OpenClaw's config: channels.telegram", "this Mac's passwords: the bot token, for the later Telegram steps"],
      reversible: true, ...(already ? { already: replaces(label, 1) } : {}), undo,
    };
  },
  async run(a, ctx = {}) {
    if (a.channel === "slack" || a.channel === "discord") return connectWithTokens(a, ctx);
    if (a.channel === "whatsapp") return link(ctx, { here: signal => pluginHere("whatsapp", signal), install: COMMANDS.plugin.whatsapp });
    const { signal, log, env } = ctx;
    const label = LABEL[a.channel];
    const secret = a.channel === "telegram" ? takeSecret(ctx) : null;
    try {
      if (secret) {
        const token = botToken(secret);
        if (!token) return { ok: false, error: "this does not look like a Telegram bot token (digits, a colon, then letters and digits)" };
        // Asked to Telegram first: a token it refuses, or Telegram not reached, stores nothing.
        const c = await tokenAccepted("telegram", "token", token.toString(), { signal });
        if (c.answer === "refused") { log?.("token refused before it was stored"); return { ok: false, error: refusedFirst("Telegram", "token", undefined, "telegram") }; }
        if (c.answer === "unreachable") { log?.("Telegram not reached before the token was stored"); return { ok: false, error: notReachedFirst("Telegram") }; }
        const stored = await oc(COMMANDS.page.telegram[0], { stdin: token, signal, timeout: 30000, quiet: true });
        if (!stored.ok) { log?.("token not stored"); return { ok: false, error: stored.aborted ? "cancelled" : "OpenClaw did not take the token" }; }
        log?.("token kept locked on this Mac");
        if (await keepInKeychain(token)) log?.("token ready for the next Telegram steps");
        const r = await configWrite("telegram", { signal });
        if (!r.ok) { log?.("Telegram could not be turned on"); return { ok: false, error: r.aborted ? "cancelled" : "the token is kept, but Telegram could not be turned on (openclaw config set failed)" }; }
        const answer = await accepted("telegram", signal);
        if (answer === "unreachable") { log?.("Telegram not reached"); return { ok: false, error: unreachable("Telegram", false) }; }
        if (answer === "refused") { log?.("Telegram refuses this token"); return { ok: false, error: "Telegram does not accept this token: copy it again from BotFather and paste it once more" }; }
        log?.("Telegram turned on for the agents", { channel: a.channel });
        return { ok: true, set: true, way: "page" };
      }
      if (!terminalHere(env)) return { ok: false, error: "the bot token goes in the card: there is no Terminal window here" };
      const r = await openInTerminal({ name: "openclaw", args: COMMANDS.terminal.telegram, banner: `Alta: connect ${label} to OpenClaw. This window can be closed when it is done.`, log });
      return { ...r, way: "terminal" };
    } finally {
      secret?.fill(0);
    }
  },
  async verify(a) { return { ok: ((await accounts(a.channel)) ?? 0) > 0 }; },
};
