// Executor channel.connect: connects a chat channel to OpenClaw, so the player can talk to the Daemon from their phone.
// Three ways (`secret.via`), all with constant argv seen in `--help` of OpenClaw 2026.12.2:
//
// Telegram, way `page` (the player pasted the bot token in the game page; it reaches this executor through the run
// context, `ctx.secret("token")`, a Buffer given once):
//   1. openclaw secrets store set TELEGRAM_BOT_TOKEN --kind secret --value-file -
//        the token on standard input only; the command's output is dropped; the Buffer is zeroed after
//   2. openclaw config set channels.telegram.botToken --ref-source store --ref-provider default --ref-id TELEGRAM_BOT_TOKEN
//        the config holds a reference to the store entry, never the token
//   3. openclaw config set channels.telegram.enabled true --strict-json
// Telegram, way `terminal` (no token given, a local Mac): a Terminal window runs `openclaw channels add --channel
//   telegram`, OpenClaw's guided setup, where the player pastes the token themselves (server/exec/terminal.mjs).
// WhatsApp, way `tool`: a Terminal window runs `openclaw channels login --channel whatsapp` (a QR code to scan with the
//   phone). No secret passes through the game.
//
// Why not `channels add --token-file`: OpenClaw keeps the PATH of that file in its config (`channels.telegram.tokenFile`,
// read at every start; the setup adapter's patch is `{ tokenFile }`), so a temporary file deleted after the run would
// break the channel, and `/dev/stdin` is refused (a token file must be a regular file). `--token <token>` would put the
// token in argv (seen by `ps`): never. `--use-env` would put it in the program's environment: never. OpenClaw's own
// secret store, fed on standard input, is the documented safe input (docs/cli/secrets.md "Set values safely").
//
// Undo (shown on the card): `openclaw channels remove --channel <id> --delete`, and for the page way
// `openclaw secrets store rm TELEGRAM_BOT_TOKEN --yes`. Proof: the `channel { id }` check.

import { spawn } from "node:child_process";
import { openInTerminal } from "../../../server/exec/terminal.mjs";
import { oc, ocJson, say, shown } from "../lib/oc.mjs";

export const CHANNELS = ["telegram", "whatsapp"];
export const STORE_NAME = "TELEGRAM_BOT_TOKEN";
const LABEL = { telegram: "Telegram", whatsapp: "WhatsApp" };

/** The commands of each way, in order. */
export const COMMANDS = {
  page: [
    ["secrets", "store", "set", STORE_NAME, "--kind", "secret", "--value-file", "-"],
    ["config", "set", "channels.telegram.botToken", "--ref-source", "store", "--ref-provider", "default", "--ref-id", STORE_NAME],
    ["config", "set", "channels.telegram.enabled", "true", "--strict-json"],
  ],
  terminal: { telegram: ["channels", "add", "--channel", "telegram"] },
  tool: { whatsapp: ["channels", "login", "--channel", "whatsapp"] },
};
export const undoCommands = (channel, page) => [["channels", "remove", "--channel", channel, "--delete"], ...(page ? [["secrets", "store", "rm", STORE_NAME, "--yes"]] : [])];

/** Can a Terminal window open here? A local Mac or Linux desktop with a terminal and a screen. */
const terminalHere = env => env?.host?.mode !== "hosted" && ["terminal", "gui"].every(n => (env?.host?.has ?? []).includes(n));

/** Alta's own copy of the token, for the later Telegram steps (the group found from the owner's hello, the topics):
 *  OpenClaw's store is write-only. The login keychain through `security -i` on standard input (never an argv); on a
 *  test machine only the fake ALTA_PLATFORM_SECURITY. Same item as the engine's (alta-bootstrap TG_KEYCHAIN). */
export const KEYCHAIN = { service: "ai.altasystem.telegram-bot", account: "default" };
export function keepInKeychain(token) {
  const bin = process.env.ALTA_PLATFORM_SECURITY ?? (process.platform === "darwin" && process.env.WORLD_SANDBOX !== "1" ? "/usr/bin/security" : null);
  if (!bin) return Promise.resolve(false);
  const cmd = Buffer.concat([Buffer.from(`add-generic-password -U -s "${KEYCHAIN.service}" -a "${KEYCHAIN.account}" -w "`), token, Buffer.from('"\n')]);
  return new Promise(res => {
    const p = spawn(bin, ["-i"], { stdio: ["pipe", "ignore", "ignore"] });
    p.on("error", () => res(false));
    p.on("close", code => res(code === 0));
    p.stdin.end(cmd, () => cmd.fill(0));
  });
}

/** The secret of the run, once: a Buffer, or null. */
function takeSecret(ctx) {
  const s = typeof ctx?.secret === "function" ? ctx.secret("token") : null;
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

async function accounts(channel, signal) {
  const r = await ocJson(["channels", "list", "--json"], { signal, timeout: 20000 });
  if (!r.ok || !r.json?.chat) return null;
  const a = r.json.chat[channel]?.accounts;
  return Array.isArray(a) ? a.length : 0;
}

export default {
  id: "channel.connect",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) {
      if (k === "token") p.push("token is a secret: it is never given in args");
      else if (k !== "channel") p.push(`unknown argument ${k}`);
    }
    if (!CHANNELS.includes(a?.channel)) p.push(`channel must be one of ${CHANNELS.join(", ")}`);
    return p;
  },
  async probe(a, env) { return { accounts: await accounts(a.channel), terminal: terminalHere(env) }; },
  plan(a, probe, env) {
    const term = probe?.terminal ?? terminalHere(env), label = LABEL[a.channel];
    const already = (probe?.accounts ?? 0) > 0;
    const undo = { how: "command", command: undoCommands(a.channel, a.channel === "telegram").map(shown).join("\n"),
      text: say(`To undo: the command shown removes the ${label} account from OpenClaw.`, `Pour revenir en arrière : la commande affichée retire le compte ${label} d'OpenClaw.`) };
    if (a.channel === "whatsapp") {
      return {
        summary: "Link WhatsApp in a Terminal window",
        title: say("Link WhatsApp", "Relier WhatsApp"),
        body: say("A Terminal window opens and shows a QR code to scan with WhatsApp on the phone (Linked devices). Nothing secret passes through the game.",
          "Une fenêtre Terminal s'ouvre et affiche un QR code, à scanner avec WhatsApp sur le téléphone (Appareils connectés). Rien de secret ne passe par le jeu."),
        ways: ["tool"], command: shown(COMMANDS.tool.whatsapp),
        items: [{ name: say("WhatsApp link", "Lien WhatsApp"), what: say("the phone as a linked device", "le téléphone comme appareil connecté") }],
        duration: say("about 1 min", "environ 1 min"),
        writes: ["OpenClaw's channels: a WhatsApp account and its link"], reversible: true, ...(already ? { already: true } : {}), undo,
        ...(term ? {} : { blocked: say("Linking WhatsApp needs a Terminal window on this machine.", "Relier WhatsApp demande une fenêtre Terminal sur cette machine.") }),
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
      command: COMMANDS.page.map(shown).join("\n"),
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
    const { signal, log, env } = ctx;
    const label = LABEL[a.channel];
    const secret = a.channel === "telegram" ? takeSecret(ctx) : null;
    try {
      if (secret) {
        const token = botToken(secret);
        if (!token) return { ok: false, error: "this does not look like a Telegram bot token (digits, a colon, then letters and digits)" };
        const stored = await oc(COMMANDS.page[0], { stdin: token, signal, timeout: 30000, quiet: true });
        if (!stored.ok) { log?.("token not stored"); return { ok: false, error: stored.aborted ? "cancelled" : "OpenClaw did not take the token into its secret store" }; }
        log?.("token stored in OpenClaw's secret store");
        if (await keepInKeychain(token)) log?.("token kept in the login keychain for the later Telegram steps");
        for (const args of COMMANDS.page.slice(1)) {
          const r = await oc(args, { signal, timeout: 30000, quiet: true });
          if (!r.ok) { log?.("channel not set"); return { ok: false, error: `the token is in OpenClaw's secret store, but ${shown(args.slice(0, 3))} failed` }; }
        }
        log?.("channel set", { channel: a.channel });
        return { ok: true, set: true, way: "page" };
      }
      if (!terminalHere(env)) return { ok: false, error: a.channel === "telegram" ? "the bot token goes in the card: there is no Terminal window here" : `${label} needs a Terminal window on this machine` };
      const args = a.channel === "telegram" ? COMMANDS.terminal.telegram : COMMANDS.tool.whatsapp;
      const r = await openInTerminal({ name: "openclaw", args, banner: `Alta: connect ${label} to OpenClaw. This window can be closed when it is done.`, log });
      return { ...r, way: a.channel === "telegram" ? "terminal" : "tool" };
    } finally {
      secret?.fill(0);
    }
  },
  async verify(a) { return { ok: ((await accounts(a.channel)) ?? 0) > 0 }; },
};
