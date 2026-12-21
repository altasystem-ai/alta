// Executor channel.pair-approve: approves the pairing code the player's bot sent them, so their own messages reach the
// Daemon, through the bound runtime's verb `bind { kind: "channel", args: { code } }` (alta-runtime §4). The runtime
// answers who was paired (`who`, RFC 0041): Alta keeps it (lib/paired.mjs) and leaves it out of the run's result.
// Proof: the `channel { id, state: "paired" }` check.

import { routed } from "../runtimes/route.mjs";
import { keepPaired } from "../lib/paired.mjs";
import { groupArgs } from "./channel-connect.mjs";

export const CHANNELS = ["telegram", "whatsapp", "slack", "discord"];

const r = routed("channel.pair-approve", "bind", a => ({ kind: "channel", provider: a.channel, args: { code: a.code, ...groupArgs(a) } }));
export default {
  ...r,
  async run(a, ctx) {
    const res = await r.run(a, ctx);
    if (!res || typeof res !== "object" || !("who" in res)) return res;
    const { who, ...rest } = res;
    if (rest.ok) keepPaired(a.channel, who);
    return rest;
  },
};
