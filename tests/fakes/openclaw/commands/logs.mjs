// Fake `openclaw logs --json` (OpenClaw 2026.12.19, read on a real one): the Gateway's log lines about the Telegram groups
// its bot is in, as the fake Bot API holds them (ALTA_TELEGRAM_API, tests/fakes/telegram/bot-api.mjs GET /state). A group the
// config does not allow is said when the bot joins it; one that became a supergroup is said with both its ids.
import { resolved, values } from "./config.mjs";

export default async ({ env }) => {
  if (!env.ALTA_TELEGRAM_API) return { stdout: "" };
  const { chats } = await (await fetch(`${env.ALTA_TELEGRAM_API}/state`)).json();
  const allowed = resolved(values(env), "channels.telegram.groups")?.value ?? {};
  const line = (message, fields) => JSON.stringify({ type: "log", level: "info", message, raw: JSON.stringify({ ...(fields ? { 1: fields, 2: message } : { 1: message }), message }) });
  const out = [];
  for (const [id, c] of Object.entries(chats)) {
    if (c.moved) { out.push(line(`[telegram] Group migrated: "${c.title}" ${id} → ${c.moved}`)); continue; }
    if (id in allowed || c.bot.status === "left") continue;
    out.push(line("channel room join introduction settled", { channel: "telegram", accountId: "default", conversationId: id, kind: "skipped", reason: "room-not-allowed" }));
    out.push(line("skipping group message", { chatId: Number(id), title: c.title, reason: "not-allowed" }));
  }
  return { stdout: out.join("\n") + "\n" };
};
