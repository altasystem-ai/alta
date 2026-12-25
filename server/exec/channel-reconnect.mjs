// Repair channel.reconnect { channel } (docs/standards/alta-chart-extensions-0.2.md §13, alta-runtime-0.1 §3.9): a chat channel that
// stopped and does not come back by itself is started again with the account it holds, through the adapter's verb
// `repair { kind: "channel.reconnect" }`. One somebody stopped, signed out or replaced is left to a person.

import { routed } from "../runtimes/route.mjs";

export default routed("channel.reconnect", "repair", a => ({ kind: "channel.reconnect", args: { channel: a.channel } }));
