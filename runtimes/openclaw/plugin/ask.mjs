// A message for a person who may take care of it before the owner is alerted (alta-alerts-0.1 §5, alta-runtime-0.1 §3.11): sent
// to a group with its answers as buttons, and the first answer given in time written down for the engine. OpenClaw takes a tap
// only from someone who may write to the agents in that group; no agent sees the message, nor the tap.
//
//   Ask { id, channel: "telegram", to, text, answers: [{ id, label, after }], until, late }     (asks/<id>.json)

export const NAMESPACE = "alta";

/** What OpenClaw's own sending takes: the text, and a row of buttons whose value names the ask and the answer. */
export const payloadOf = ask => ({
  text: ask.text,
  presentation: { blocks: [{ type: "buttons", buttons: ask.answers.map(a => ({ label: a.label, action: { type: "callback", value: `${NAMESPACE}:${ask.id}:${a.id}` } })) }] },
});

/** @param {ReturnType<typeof import("./spool.mjs").spool>} out */
export async function send(out, id, { adapter, cfg }) {
  const ask = out.ask(id);
  if (!ask) throw new Error("no such message");
  const payload = payloadOf(ask);
  await (await adapter(ask.channel)).sendPayload({ cfg, to: ask.to, text: ask.text, payload });
  return {};
}

/** A tap (OpenClaw's interactive handler for Telegram): the message then says what became of it, without its buttons. */
export async function tapped(out, ctx, now = Date.now()) {
  const [id, answer] = String(ctx.callback?.payload ?? "").split(":"), ask = out.ask(id), a = ask?.answers.find(x => x.id === answer);
  if (!ask || !a || String(ctx.callback.chatId) !== ask.to) { await ctx.respond.clearButtons(); return { handled: true }; }
  const late = now > Date.parse(ask.until);
  // Not written down: the buttons stay, for another try.
  if (!late && !out.quiet({ id, answer }, now)) return { handled: true };
  out.asked(id);
  await ctx.respond.editMessage({ text: `${ask.text}\n\n${late ? ask.late : a.after}` });
  return { handled: true };
}
