// Executor channel.rooms: a channel of its own for each agent on the owner's server of a chat service (Discord) or in the
// owner's workspace (Slack), by the bot already connected, through the bound runtime's verb `bind { kind: "channel", args:
// { rooms: true, who, server?, lang? } }` (alta-runtime §4). Who is known on the channel is Alta's own record
// (lib/paired.mjs), added here for the adapter, never taken from the step. An agent added later gets its channel by itself:
// `roomsAfter`, beside the topics of a Telegram group (exec/channel-topics.mjs `topicsAfter`). Proof: the executor's own
// check (each agent has its channel and its route).

import { routed } from "../runtimes/route.mjs";
import { boundRuntime, call } from "../runtimes/index.mjs";
import { whoOn } from "../lib/paired.mjs";

/** The step's arguments with who is paired on the channel. */
export function resolved(a) {
  const { who: _given, ...rest } = a ?? {};
  const who = whoOn(rest.channel);
  return who ? { ...rest, who } : rest;
}

const r = routed("channel.rooms", "bind", a => ({ kind: "channel", provider: a.channel,
  args: { rooms: true, ...(a.who ? { who: a.who } : {}), ...(a.server !== undefined ? { server: a.server } : {}), ...(a.lang !== undefined ? { lang: a.lang } : {}) } }));
export default {
  ...r,
  validate: a => (a && "who" in a ? ["unknown argument who"] : r.validate(resolved(a))),
  probe: (a, env) => r.probe(resolved(a), env),
  plan: (a, probe, env) => r.plan(resolved(a), probe, env),
  run: (a, ctx) => r.run(resolved(a), ctx),
  verify: a => r.verify(resolved(a)),
  undo: (a, ctx) => r.undo(resolved(a), ctx),
};

/**
 * The channels missing for agents just added, on the Discord server or in the Slack workspace already set up (`kept`:
 * nothing when there is none). It never fails what added them: a problem is one line of the run's log, and the channel's
 * page offers to make what is missing.
 * @param {import("./proc.mjs").RunCtx} [ctx]
 */
export async function roomsAfter({ log, signal } = {}) {
  for (const channel of ["discord", "slack"]) {
    const who = whoOn(channel);
    if (!who) continue;
    const not = why => log?.(`${channel}: the channel of the new agent is not made (${String(why ?? "no answer").slice(0, 200)})`);
    try {
      const res = await call(boundRuntime(), "bind", { kind: "channel", provider: channel, args: { rooms: true, who, kept: true } }, "apply", { log, signal });
      if (!res?.ok) not(res?.error);
    } catch (e) { not(e?.message ?? e); }
  }
}
