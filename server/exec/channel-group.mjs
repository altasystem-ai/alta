// Executor channel.group: a space's channel group (alta-spaces-0.1 §3 `talk`) on the bot already connected, routed to
// one agent, through the bound runtime's verb `bind { kind: "channel", args: { group, agent, chat?, topic?, name?,
// owner? } }` (alta-runtime §4). The owner creates the group and adds the bot (a bot cannot create a group); `owner`, who
// is paired on the bot (lib/paired.mjs), says which group is theirs and may write in it. Proof: the executor's own check (the route is in the runtime's config).

import { routed } from "../runtimes/route.mjs";
import { whoOn } from "../lib/paired.mjs";

export default routed("channel.group", "bind", a => ({ kind: "channel", provider: a.channel,
  args: { group: a.group, agent: a.agent, ...(a.chat !== undefined ? { chat: a.chat } : {}), ...(a.topic !== undefined ? { topic: a.topic } : {}),
    ...(a.name !== undefined ? { name: a.name } : {}), ...(whoOn(a.channel) ? { owner: whoOn(a.channel) } : {}) } }));
