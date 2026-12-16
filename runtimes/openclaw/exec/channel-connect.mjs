// Executor channel.connect: connects a chat channel to OpenClaw, so the owner can talk to the agents from their phone.
// Constant argv only, each command seen in the docs of OpenClaw 2026.12.12 (docs/channels/*, docs/cli/*):
//
// Telegram, way `page` (the owner pasted the bot token in the card; it reaches this executor through the run context,
// `ctx.secret("token")`, a Buffer given once):
//   1. openclaw secrets store set TELEGRAM_BOT_TOKEN --kind secret --value-file -
//        the token on standard input only; the command's output is dropped; the Buffer is zeroed after
//   2. openclaw config set channels.telegram.botToken --ref-source store --ref-provider default --ref-id TELEGRAM_BOT_TOKEN
//        the config holds a reference to the store entry, never the token
//   3. openclaw config set channels.telegram.enabled true --strict-json
// Telegram, way `terminal` (no token given, a local Mac): a Terminal window runs `openclaw channels add --channel
//   telegram`, OpenClaw's guided setup, where the owner pastes the token themselves (server/exec/terminal.mjs).
// Slack (Socket Mode, docs/channels/slack/setup.md) and Discord (docs/channels/discord/setup.md), way `page`: their
//   plugin first when OpenClaw does not have it yet (`openclaw plugins install @openclaw/<id>`, from OpenClaw's own
//   catalog), then each token into the secret store on standard input and a reference to it in the config, as for
//   Telegram: Slack's bot token (xoxb-…) and app-level token (xapp-…, `ctx.secret("app_token")`), `mode` socket;
//   Discord's bot token (`channels.discord.token`).
// WhatsApp, way `page`: its plugin first when OpenClaw does not have it yet, then the Gateway's own QR login, the one
//   OpenClaw's Control UI uses (`openclaw gateway call web.login.start` then `web.login.wait`, scope operator.admin):
//   the QR code comes back as a PNG data URL, shown in the page through the run's `live` state (never a terminal text),
//   and replaced as WhatsApp renews it (`wait` returns the new one; an expired login starts again). The QR is the
//   pairing code the phone scans, shown on screen: not a secret. Nothing secret passes through Alta.
//
// Why not `channels add --token-file`: OpenClaw keeps the PATH of that file in its config (`channels.telegram.tokenFile`,
// read at every start; the setup adapter's patch is `{ tokenFile }`), so a temporary file deleted after the run would
// break the channel, and `/dev/stdin` is refused (a token file must be a regular file). `--token <token>` would put the
// token in argv (seen by `ps`): never. `--use-env` would put it in the program's environment: never. OpenClaw's own
// secret store, fed on standard input, is the documented safe input (docs/cli/secrets.md "Set values safely").
//
// Undo (shown on the card): `openclaw channels remove --channel <id> --delete`, and for the page way
// `openclaw secrets store rm <NAME> --yes` for each token. Proof: the `channel { id }` check.

import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { openInTerminal } from "../../../server/exec/terminal.mjs";
import { errorLine, oc, ocJson, say, shown } from "../lib/oc.mjs";
import { STATUS, linkedOf } from "../lib/linked.mjs";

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
const refSet = (path, name) => ["config", "set", path, "--ref-source", "store", "--ref-provider", "default", "--ref-id", name];
const SETTINGS = {
  telegram: [["config", "set", "channels.telegram.enabled", "true", "--strict-json"]],
  slack: [["config", "set", "channels.slack.mode", '"socket"', "--strict-json"], ["config", "set", "channels.slack.enabled", "true", "--strict-json"]],
  discord: [["config", "set", "channels.discord.enabled", "true", "--strict-json"]],
};

/** The commands of each way, in order. `page[channel]`: each token stored then referred to, then the settings. */
export const COMMANDS = {
  page: Object.fromEntries(Object.entries(TOKENS).map(([c, ts]) => [c, [...ts.flatMap(x => [storeSet(x.store), refSet(x.path, x.store)]), ...SETTINGS[c]]])),
  plugin: Object.fromEntries(Object.entries(PLUGINS).map(([c, p]) => [c, ["plugins", "install", p]])),
  terminal: { telegram: ["channels", "add", "--channel", "telegram"] },
};
/** The Gateway's QR login (WhatsApp): `--params` is JSON built here from constants and the QR shown. */
const gatewayCall = (method, timeout) => ["gateway", "call", method, "--admin", "--json", "--timeout", String(timeout), "--params"];
export const QR = {
  start: gatewayCall("web.login.start", 45000),
  wait: gatewayCall("web.login.wait", 35000),
  /** How long `wait` waits for a scan or a new QR, how long the whole link may take, how many failed calls in a row. */
  waitMs: 20000, totalMs: 6 * 60 * 1000, tries: 6,
};
export const undoCommands = (channel, page) => [["channels", "remove", "--channel", channel, "--delete"], ...(page ? (TOKENS[channel] ?? []).map(x => ["secrets", "store", "rm", x.store, "--yes"]) : [])];

/** Can a Terminal window open here? A local Mac or Linux desktop with a terminal and a screen. */
const terminalHere = env => env?.host?.mode !== "hosted" && ["terminal", "gui"].every(n => (env?.host?.has ?? []).includes(n));

/** Alta's own copy of the token, for the later Telegram steps (the group found from the owner's hello, the topics):
 *  OpenClaw's store is write-only. The login keychain through `security -i` on standard input (never an argv); on a
 *  test machine only the fake ALTA_PLATFORM_SECURITY. Same item as the engine's (alta-bootstrap TG_KEYCHAIN). */
export const KEYCHAIN = { service: "ai.altasystem.telegram-bot", account: "default" };
export function keepInKeychain(token) {
  const bin = process.env.ALTA_PLATFORM_SECURITY ?? (process.platform === "darwin" && process.env.ALTA_SANDBOX !== "1" ? "/usr/bin/security" : null);
  if (!bin) return Promise.resolve(false);
  const cmd = Buffer.concat([Buffer.from(`add-generic-password -U -s "${KEYCHAIN.service}" -a "${KEYCHAIN.account}" -w "`), token, Buffer.from('"\n')]);
  return new Promise(res => {
    const p = spawn(bin, ["-i"], { stdio: ["pipe", "ignore", "ignore"] });
    p.on("error", () => res(false));
    p.on("close", code => res(code === 0));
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

/** Is the channel's plugin on this machine? `channels list --all --json` → `chat.<id>.installed`; null: unknown. */
async function pluginHere(channel, signal) {
  if (!PLUGINS[channel]) return true;
  const r = await ocJson(["channels", "list", "--all", "--json"], { signal, timeout: 20000 });
  if (!r.ok || !r.json?.chat) return null;
  return r.json.chat[channel]?.installed === true;
}

/** The channel's accounts in OpenClaw; WhatsApp's only once linked (an account left without a session does not count). */
async function accounts(channel, signal) {
  const r = await ocJson(["channels", "list", "--json"], { signal, timeout: 20000 });
  if (!r.ok || !r.json?.chat) return null;
  const a = r.json.chat[channel]?.accounts;
  const n = Array.isArray(a) ? a.length : 0;
  if (channel !== "whatsapp" || !n) return n;
  const st = await ocJson(STATUS(channel), { signal, timeout: 30000 });
  return st.ok ? linkedOf(st.json, channel) : null;
}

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
        + " They go from this page to the owner's own server, then into OpenClaw's secret store through its standard input. Alta never shows them, logs them or keeps them."
        + (plugin ? ` OpenClaw first adds its ${label} plugin, from its own catalog.` : ""),
      (slack ? "Les deux jetons de l'app se collent ici : le jeton du bot (xoxb-…) et le jeton d'app (xapp-…)." : "Le jeton du bot se colle ici.")
        + " Ils vont de cette page au serveur du propriétaire, puis dans le coffre à secrets d'OpenClaw par son entrée standard. Alta ne les affiche pas, ne les note pas et ne les garde pas."
        + (plugin ? ` OpenClaw ajoute d'abord son extension ${label}, depuis son propre catalogue.` : "")),
    ways: ["page"],
    secret: { input: "token", ...(slack ? { inputs: ["token", "app_token"] } : {}), via: "stdin" },
    command: cmds.map(shown).join("\n"),
    items: [
      ...(plugin ? [{ name: say(`The ${label} plugin`, `L'extension ${label}`), what: say("added to OpenClaw", "ajoutée à OpenClaw") }] : []),
      { name: say(slack ? "The app's tokens" : "The bot's token", slack ? "Les jetons de l'app" : "Le jeton du bot"), what: say("in OpenClaw's secret store", "dans le coffre d'OpenClaw") },
      { name: say(`The ${label} channel`, `Le canal ${label}`), what: say("turned on in OpenClaw", "allumé dans OpenClaw") },
    ],
    duration: say(plugin ? "about 1 min" : "a few seconds", plugin ? "environ 1 min" : "quelques secondes"),
    writes: [...(plugin ? [`OpenClaw's plugins: ${PLUGINS[a.channel]}`] : []), `OpenClaw's secret store: ${TOKENS[a.channel].map(x => x.store).join(", ")}`, `OpenClaw's config: channels.${a.channel}`],
    reversible: true, ...(already ? { already: true } : {}), undo,
  };
}

/** Slack or Discord from the card: the plugin when missing, then each token stored and referred to, then the settings. */
async function connectWithTokens(a, ctx) {
  const { signal, log } = ctx;
  const label = LABEL[a.channel];
  const taken = TOKENS[a.channel].map(x => ({ ...x, buf: takeSecret(ctx, x.secret) }));
  try {
    for (const x of taken) {
      if (!x.buf) return { ok: false, error: `the ${label} ${x.secret === "app_token" ? "app-level token" : "token"} goes in the card` };
      x.value = SHAPE[a.channel][x.secret](x.buf);
      if (!x.value) return { ok: false, error: SHAPE_WORDS[a.channel][x.secret] };
    }
    const here = await pluginHere(a.channel, signal);
    if (here === false) {
      const r = await oc(COMMANDS.plugin[a.channel], { signal, timeout: 300000 });
      if (!r.ok) { log?.("plugin not installed"); return { ok: false, error: r.aborted ? "cancelled" : `OpenClaw did not add its ${label} plugin (${shown(COMMANDS.plugin[a.channel])})` }; }
      log?.("plugin installed", { plugin: PLUGINS[a.channel] });
    }
    for (const x of taken) {
      const stored = await oc(storeSet(x.store), { stdin: x.value, signal, timeout: 30000, quiet: true });
      if (!stored.ok) { log?.("token not stored"); return { ok: false, error: stored.aborted ? "cancelled" : "OpenClaw did not take the token into its secret store" }; }
      const ref = await oc(refSet(x.path, x.store), { signal, timeout: 30000, quiet: true });
      if (!ref.ok) return { ok: false, error: `the token is in OpenClaw's secret store, but ${shown(refSet(x.path, x.store).slice(0, 3))} failed` };
    }
    log?.("tokens stored in OpenClaw's secret store");
    for (const args of SETTINGS[a.channel]) {
      const r = await oc(args, { signal, timeout: 30000, quiet: true });
      if (!r.ok) { log?.("channel not set"); return { ok: false, error: `the tokens are in OpenClaw's secret store, but ${shown(args.slice(0, 3))} failed` }; }
    }
    log?.("channel set", { channel: a.channel });
    return { ok: true, set: true, way: "page" };
  } finally {
    for (const x of taken) x.buf?.fill(0);
  }
}

/** A QR code as the Gateway gives it: a PNG data URL of a sane size, or null. */
export function qrImage(v) {
  return typeof v === "string" && v.length < 200000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(v) ? v : null;
}
/** The JSON object a command printed (the last line that starts one onwards, when something printed before it). */
export function jsonOut(out) {
  const text = String(out ?? "").trim();
  try { return JSON.parse(text); } catch { /* something printed before it */ }
  const lines = text.split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].startsWith("{")) continue;
    try { return JSON.parse(lines.slice(i).join("\n")); } catch { /* not this one */ }
  }
  return null;
}
async function qrCall(base, params, signal) {
  const r = await oc([...base, JSON.stringify(params)], { signal, timeout: 60000 });
  return { ...r, json: r.ok ? jsonOut(r.out) : null };
}

/**
 * WhatsApp: the plugin when missing, then the Gateway's QR login until the phone scanned it. Each QR goes to the page
 * (`ctx.live`, phase `qr`); a renewed one replaces it; an expired login starts a new one, until `QR.totalMs`.
 */
async function linkWhatsApp(ctx) {
  const { signal, log } = ctx;
  const live = v => { try { ctx.live?.(v); } catch { /* the page only */ } };
  const label = say("WhatsApp", "WhatsApp");
  live({ flow: "whatsapp", phase: "starting", label });
  const here = await pluginHere("whatsapp", signal);
  if (here === false) {
    const r = await oc(COMMANDS.plugin.whatsapp, { signal, timeout: 300000, quiet: true });
    if (!r.ok) { log?.("plugin not installed"); return { ok: false, error: r.aborted ? "cancelled" : `OpenClaw did not add its WhatsApp plugin (${shown(COMMANDS.plugin.whatsapp)})` }; }
    log?.("plugin installed", { plugin: PLUGINS.whatsapp });
  }
  const until = Date.now() + QR.totalMs;
  let qr = null, key, force = false, failed = 0, said = "";
  const fail = async (what) => {
    failed++; said = what || said;
    if (failed >= QR.tries) return true;
    await sleep(Math.min(3000, 300 * 2 ** failed), undefined, { signal }).catch(() => {});
    return false;
  };
  while (Date.now() < until) {
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    if (!qr) {
      const s = await qrCall(QR.start, { channel: "whatsapp", timeoutMs: 30000, ...(force ? { force: true } : {}) }, signal);
      if (s.aborted) return { ok: false, error: "cancelled" };
      force = false;
      if (s.json?.connected === true) { log?.("already linked"); live(null); return { ok: true, set: true, way: "page" }; }
      qr = qrImage(s.json?.qrDataUrl);
      if (!qr) { if (await fail(s.ok ? s.json?.message : errorLine(s.err))) break; continue; }
      key = typeof s.json?.sessionKey === "string" ? s.json.sessionKey : undefined;
      failed = 0;
      log?.("QR shown");
      live({ flow: "whatsapp", phase: "qr", label, qr });
    }
    const w = await qrCall(QR.wait, { channel: "whatsapp", timeoutMs: QR.waitMs, currentQrDataUrl: qr, ...(key ? { sessionKey: key } : {}) }, signal);
    if (w.aborted) return { ok: false, error: "cancelled" };
    if (!w.ok || !w.json) { qr = null; if (await fail(errorLine(w.err))) break; continue; }
    if (w.json.connected === true) { log?.("linked"); live({ flow: "whatsapp", phase: "checking", label }); return { ok: true, set: true, way: "page" }; }
    if (w.json.code === "qr-expired" || w.json.code === "signed-out") { qr = null; force = w.json.code === "signed-out"; continue; }
    const next = qrImage(w.json.qrDataUrl);
    if (next) { qr = next; live({ flow: "whatsapp", phase: "qr", label, qr }); continue; }
    if (w.json.code !== "wait-timeout") { qr = null; if (await fail(w.json.message)) break; }
  }
  log?.("not linked");
  return { ok: false, error: failed >= QR.tries ? `OpenClaw gave no WhatsApp QR code${said ? ` (${String(said).slice(0, 160)})` : ""}` : "the QR code was not scanned in time" };
}

export default {
  id: "channel.connect",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) {
      if (k === "token" || k === "app_token") p.push(`${k} is a secret: it is never given in args`);
      else if (k !== "channel") p.push(`unknown argument ${k}`);
    }
    if (!CHANNELS.includes(a?.channel)) p.push(`channel must be one of ${CHANNELS.join(", ")}`);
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
        command: [...(plugin ? [COMMANDS.plugin.whatsapp] : []), [...QR.start, '{"channel":"whatsapp"}'], [...QR.wait, '{"channel":"whatsapp"}']].map(shown).join("\n"),
        items: [
          ...(plugin ? [{ name: say("The WhatsApp plugin", "L'extension WhatsApp"), what: say("added to OpenClaw", "ajoutée à OpenClaw") }] : []),
          { name: say("WhatsApp link", "Lien WhatsApp"), what: say("the phone as a linked device", "le téléphone comme appareil connecté") },
        ],
        duration: say("about 1 min", "environ 1 min"),
        writes: [...(plugin ? [`OpenClaw's plugins: ${PLUGINS.whatsapp}`] : []), "OpenClaw's channels: a WhatsApp account and its link"], reversible: true, ...(already ? { already: true } : {}), undo,
      };
    }
    return {
      summary: "Connect a Telegram bot to OpenClaw",
      title: say("Connect the Telegram bot", "Brancher le bot Telegram"),
      body: say(
        "The token BotFather gave goes here. It goes from this page to the owner's own server, then into OpenClaw's secret store through its standard input. The game never shows it, logs it or keeps it."
          + (term ? " OpenClaw can also ask for it in a Terminal window." : ""),
        "Le jeton donné par BotFather se colle ici. Il va de cette page au serveur du propriétaire, puis dans le coffre à secrets d'OpenClaw par son entrée standard. Le jeu ne l'affiche pas, ne le note pas et ne le garde pas."
          + (term ? " OpenClaw peut aussi le demander dans une fenêtre Terminal." : "")),
      ways: term ? ["page", "terminal"] : ["page"],
      secret: { input: "token", via: "stdin" },
      command: COMMANDS.page.telegram.map(shown).join("\n"),
      ...(term ? { terminalCommand: shown(COMMANDS.terminal.telegram) } : {}),
      items: [
        { name: say("The bot's token", "Le jeton du bot"), what: say("in OpenClaw's secret store", "dans le coffre d'OpenClaw") },
        { name: say("The Telegram channel", "Le canal Telegram"), what: say("turned on in OpenClaw", "allumé dans OpenClaw") },
      ],
      duration: say("a few seconds", "quelques secondes"),
      writes: ["OpenClaw's secret store: TELEGRAM_BOT_TOKEN", "OpenClaw's config: channels.telegram", "the login keychain: the bot token, for the later Telegram steps"],
      reversible: true, ...(already ? { already: true } : {}), undo,
    };
  },
  async run(a, ctx = {}) {
    if (a.channel === "slack" || a.channel === "discord") return connectWithTokens(a, ctx);
    if (a.channel === "whatsapp") return linkWhatsApp(ctx);
    const { signal, log, env } = ctx;
    const label = LABEL[a.channel];
    const secret = a.channel === "telegram" ? takeSecret(ctx) : null;
    try {
      if (secret) {
        const token = botToken(secret);
        if (!token) return { ok: false, error: "this does not look like a Telegram bot token (digits, a colon, then letters and digits)" };
        const stored = await oc(COMMANDS.page.telegram[0], { stdin: token, signal, timeout: 30000, quiet: true });
        if (!stored.ok) { log?.("token not stored"); return { ok: false, error: stored.aborted ? "cancelled" : "OpenClaw did not take the token into its secret store" }; }
        log?.("token stored in OpenClaw's secret store");
        if (await keepInKeychain(token)) log?.("token kept in the login keychain for the later Telegram steps");
        for (const args of COMMANDS.page.telegram.slice(1)) {
          const r = await oc(args, { signal, timeout: 30000, quiet: true });
          if (!r.ok) { log?.("channel not set"); return { ok: false, error: `the token is in OpenClaw's secret store, but ${shown(args.slice(0, 3))} failed` }; }
        }
        log?.("channel set", { channel: a.channel });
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
