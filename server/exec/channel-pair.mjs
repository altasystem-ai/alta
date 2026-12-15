// Executor channel.pair-approve: approves the pairing code the player's bot sent them, so their own messages reach the
// Daemon, through the bound runtime's verb `bind { kind: "channel", args: { code } }` (alta-runtime §4). Proof: the
// `channel { id, state: "paired" }` check.

import { routed } from "../runtimes/route.mjs";
import { groupArgs } from "./channel-connect.mjs";

export const CHANNELS = ["telegram", "whatsapp", "slack", "discord"];

export default routed("channel.pair-approve", "bind", a => ({ kind: "channel", provider: a.channel, args: { code: a.code, ...groupArgs(a) } }));
