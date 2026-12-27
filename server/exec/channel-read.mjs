// Executor channel.read { channel, state, except? }: the owner's own messages on a channel, kept on this machine for their
// main agent, through the bound runtime's verb `bind { kind: "channel", args: { read: true, state, except? } }` (alta-runtime
// §4). `off` deletes what was kept. Proof: the executor's own check.

import { routed } from "../runtimes/route.mjs";

export default routed("channel.read", "bind", a => ({ kind: "channel", provider: a.channel, args: { read: true, state: a.state, ...(a.except ? { except: a.except } : {}) } }));
