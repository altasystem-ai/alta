// Executor channel.topics { channel, agents? }: the owner's group on the bot already connected, one topic per agent, through the
// bound runtime's verb `bind { kind: "channel", args: { topics: true, names, owner?, kept? } }` (alta-runtime §4). Alta
// knows the names of the agents (lib/agent-directory.mjs) and who is paired on the bot (lib/paired.mjs); the runtime's
// adapter finds the group, says what is left to do in the service (the card's `todo`) and makes the topics. The main agent
// has none of its own: the group's general place is its own. The group's id is kept with the pairing (the owner's alerts go there,
// exec/alert-connect.mjs) and left out of the run's result.
//
// An agent added later gets its topic by itself: `topicsAfter`, once its own run went well (exec/agent-chart.mjs,
// exec/setup-alta.mjs). Proof: the executor's own check.

import { routed } from "../runtimes/route.mjs";
import { boundRuntime, call } from "../runtimes/index.mjs";
import { agentDirectory } from "../lib/agent-directory.mjs";
import { groupOn, keepGroup, whoOn } from "../lib/paired.mjs";
import { roomsAfter } from "./channel-rooms.mjs";
import { sources } from "../lib/charts.mjs";

/** The names of the agents Alta knows, by runtime name, in the owner's language: the one the plan of a chart reads to say where to write. */
let names = {};
async function readNames() {
  const { sessionSpaces } = await import("../sessions/index.mjs");
  const lang = /^fr/i.test(String(sources().owner.language ?? "")) ? "fr" : "en";
  names = Object.fromEntries(agentDirectory(sessionSpaces, boundRuntime()).all().map(x => [x.name, typeof x.ref.title === "string" ? x.ref.title : x.ref.title[lang]]));
}
const fields = a => ({ kind: "channel", provider: a.channel, args: { topics: true, names, ...(whoOn(a.channel) ? { owner: whoOn(a.channel) } : {}), ...(a.agents ? { agents: a.agents } : {}) } });
const r = routed("channel.topics", "bind", fields);

export default {
  ...r,
  async probe(a, env) { await readNames(); return r.probe(a, env); },
  async run(a, ctx) {
    await readNames();
    const group = groupOn(a.channel);
    const { chat, ...res } = await r.run(a, ctx);
    if (!res.ok) return res;
    // The chat id stays out of what the page reads; the undo needs it.
    ctx?.keep?.({ chat, before: res.before, group });
    delete res.before;
    if (chat) keepGroup(a.channel, chat);
    return res;
  },
  async undo(a, ctx = {}) {
    const res = await r.undo(a, { ...ctx, result: { ok: true, ...(ctx.state ?? {}) } });
    // Alta's record goes back with the runtime's: the group kept before the run, unless it just left the runtime.
    const { chat, before, group } = ctx.state ?? {};
    if (res?.ok && chat && groupOn(a.channel) === String(chat)) keepGroup(a.channel, group && (before || group !== String(chat)) ? group : null);
    return res;
  },
};

/** The channels where an agent added later gets its place by itself (on WhatsApp the owner chooses the groups). */
const CHANNELS = ["telegram"];

/**
 * The places missing for agents just added, in the groups already set up. It never fails what added them: a problem is
 * one line of the run's log, and the channel's page shows the topic left to make.
 * @param {import("./proc.mjs").RunCtx} [ctx]
 */
export async function topicsAfter({ log, signal } = {}) {
  await roomsAfter({ log, signal });
  for (const channel of CHANNELS) {
    if (!groupOn(channel)) continue;
    try {
      await readNames();
      const input = fields({ channel });
      const res = await call(boundRuntime(), "bind", { ...input, args: { ...input.args, kept: true } }, "apply", { log, signal });
      if (!res?.ok) log?.(`${channel}: the topic of the new agent is not made (${res?.error ?? "no answer"})`);
    } catch (e) { log?.(`${channel}: the topic of the new agent is not made (${String(e?.message ?? e).slice(0, 200)})`); }
  }
}
