// Fake `openclaw channels …`, in the shapes OpenClaw 2026.12.2 prints (read on the owner's Mac, `channels list --json`:
// `{ chat: { <id>: { label, installed, origin, accounts: ["default"] } } }`). Accounts live in
// $ALTA_USER_HOME/.fake-openclaw-channels.json (first filled from FAKE_OPENCLAW_CHANNELS, a comma list of channel ids), and a
// channel whose bot token is set in the fake config (`channels.<id>.botToken`, a SecretRef) has its default account,
// as the real one reads its config (Discord: `channels.discord.token`). WhatsApp, Slack and Discord are plugins: installed
// once `plugins install` added them (./plugins.mjs). Never the real OpenClaw.
//   channels list [--json] [--all]
//   channels add --channel telegram (--token T | --token-file F | --use-env)   non-interactive add; --token-file is kept
//                                                    as a path in the config (`channels.telegram.tokenFile`), like the real one
//   channels add --channel telegram                  guided setup: needs a terminal; FAKE_OPENCLAW_GUIDED=1 plays the
//                                                    player who typed the token in it
//   channels login --channel whatsapp                links WhatsApp (the player scanned the QR code)
//   channels remove --channel <id> [--delete]
//   channels status [--channel <id>] --json          `channelAccounts.<id>[]` with `linked` for WhatsApp (true, unless
//                                                    FAKE_OPENCLAW_WA_UNLINKED=1: an account left without a session, until
//                                                    the fake QR login links it, $ALTA_USER_HOME/.fake-openclaw-walinked)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { values } from "./config.mjs";
import { stopped } from "../lib/channel-stop.mjs";
import { installed as plugins } from "./plugins.mjs";

const LABELS = { telegram: "Telegram", whatsapp: "WhatsApp", slack: "Slack", discord: "Discord" };
// The config path of each channel's token (Discord: `token`), and whether its plugin ships with OpenClaw.
const TOKEN_PATH = { telegram: "botToken", whatsapp: "botToken", slack: "botToken", discord: "token" };
const file = env => (env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-channels.json") : null);
function state(env) {
  const f = file(env);
  if (f && existsSync(f)) return JSON.parse(readFileSync(f, "utf8"));
  return Object.fromEntries(String(env.FAKE_OPENCLAW_CHANNELS ?? "").split(",").filter(Boolean).map(id => [id, ["default"]]));
}
const save = (env, s) => { const f = file(env); if (f) writeFileSync(f, JSON.stringify(s)); };
const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
function configWrite(env, patch) {
  if (!env.ALTA_USER_HOME) return;
  const f = join(env.ALTA_USER_HOME, ".fake-openclaw-config.json");
  const s = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
  writeFileSync(f, JSON.stringify({ ...s, ...patch }));
}

const waLinked = env => env.FAKE_OPENCLAW_WA_UNLINKED !== "1" || (!!env.ALTA_USER_HOME && existsSync(join(env.ALTA_USER_HOME, ".fake-openclaw-walinked")));
function accounts(env) {
  const s = state(env), cfg = values(env);
  for (const id of Object.keys(LABELS)) {
    if ((cfg[`channels.${id}.${TOKEN_PATH[id]}`] || cfg[`channels.${id}.tokenFile`]) && !(s[id] ?? []).includes("default")) s[id] = [...(s[id] ?? []), "default"];
  }
  return s;
}

export default async ({ argv, env }) => {
  const [sub] = argv;
  const channel = opt(argv, "--channel") ?? (argv[1] && !argv[1].startsWith("--") ? argv[1] : undefined);
  if (sub === "list") {
    const s = accounts(env);
    const ids = argv.includes("--all") ? Object.keys(LABELS) : Object.keys(s).filter(id => s[id]?.length);
    const chat = Object.fromEntries(ids.map(id => [id, { accounts: s[id] ?? [], label: LABELS[id] ?? id, installed: !!s[id]?.length || id === "telegram" || plugins(env).includes(id),
      origin: s[id]?.length ? "configured" : id === "telegram" ? "available" : "installable" }]));
    return { stdout: argv.includes("--json") ? JSON.stringify({ chat }) + "\n" : ids.map(id => `${LABELS[id] ?? id}: ${(s[id] ?? []).length} account(s)`).join("\n") + "\n" };
  }
  if (sub === "status") {
    const s = accounts(env);
    const ids = (channel ? [channel] : Object.keys(s)).filter(id => s[id]?.length);
    const channelAccounts = Object.fromEntries(ids.map(id => [id, s[id].map(accountId => ({ accountId, configured: true, enabled: true,
      ...(id === "whatsapp" ? { linked: waLinked(env), running: waLinked(env), connected: waLinked(env) && env.FAKE_OPENCLAW_WA_DOWN !== "1", ...(waLinked(env) ? { self: { e164: env.FAKE_OPENCLAW_WA_SELF ?? "+15550100001", jid: null } } : {}) } : { running: true }),
      // --probe asks the service with the token. FAKE_OPENCLAW_TOKEN_BAD=1: a token well formed and false;
      // =net: the service is not reached (OpenClaw 2026.12.10: status null, the fetch error).
      ...(id !== "whatsapp" && argv.includes("--probe") ? { probe: env.FAKE_OPENCLAW_TOKEN_BAD === "1" ? { ok: false, status: 401, error: "Unauthorized" } : env.FAKE_OPENCLAW_TOKEN_BAD === "net" ? { ok: false, status: null, error: "fetch failed" } : { ok: true, status: null, error: null } } : {}),
      ...stopped(env, id) }))]));
    return { stdout: JSON.stringify({ channelOrder: ids, channelAccounts }) + "\n" };
  }
  if (!channel || !LABELS[channel]) return { code: 1, stderr: "fake openclaw: unknown channel\n" };
  const s = state(env);
  if (sub === "add") {
    if (opt(argv, "--token-file")) configWrite(env, { [`channels.${channel}.tokenFile`]: opt(argv, "--token-file") });
    else if (opt(argv, "--token")) configWrite(env, { [`channels.${channel}.botToken`]: { source: "store", provider: "default", id: "FAKE_CHANNEL_TOKEN" } });
    else if (argv.includes("--use-env")) { if (!env.TELEGRAM_BOT_TOKEN) return { code: 1, stderr: "Telegram requires token or --token-file (or --use-env).\n" }; }
    else if (env.FAKE_OPENCLAW_GUIDED !== "1") return { code: 1, stderr: "Guided setup requires an interactive terminal.\n" };
    s[channel] = [...new Set([...(s[channel] ?? []), "default"])];
    save(env, s);
    return { stdout: `Added ${LABELS[channel]} account default\n` };
  }
  if (sub === "login") {
    if (channel !== "whatsapp") return { code: 1, stderr: `${LABELS[channel]} does not use channels login\n` };
    s[channel] = [...new Set([...(s[channel] ?? []), "default"])];
    save(env, s);
    return { stdout: "Linked WhatsApp account default\n" };
  }
  if (sub === "remove") {
    // A channel whose token is a reference to the secret store cannot be removed this way (OpenClaw 2026.12.13, played
    // on a real one by scripts/ci/live-channels.mjs): the command cannot read the reference and ends badly, nothing removed.
    const held = values(env)[`channels.${channel}.${TOKEN_PATH[channel]}`];
    if (held && typeof held === "object" && held.source === "store") return { code: 1, stderr: `channels.${channel}.${TOKEN_PATH[channel]}: unresolved SecretRef "store:${held.provider}:${held.id}". Resolve this command against an active gateway runtime snapshot before reading it.\n` };
    s[channel] = [];
    save(env, s);
    configWrite(env, { [`channels.${channel}.botToken`]: null, [`channels.${channel}.tokenFile`]: null });
    return { stdout: `${argv.includes("--delete") ? "Deleted" : "Disabled"} ${LABELS[channel]} account default\n` };
  }
  return { code: 2, stderr: "fake openclaw: unknown channels command\n" };
};
