// Executor channel.connect: connects a chat channel to the runtime, so the player can talk to the Daemon from their
// phone, through the bound runtime's verb `bind { kind: "channel" }` (alta-runtime §4). A bot token typed in the page
// reaches the adapter through the run's context (`ctx.secret("token")`), never in the verb's input, and goes to the
// runtime's own secret store on its standard input. Proof: the `channel { id }` check. For a channel group of a space
// (`space`, `talk`; RFC 0020 §8) the adapter keeps the group under its runtime name, `args: { group }`.

import { boundRuntime, helpers } from "../runtimes/index.mjs";
import { routed } from "../runtimes/route.mjs";
import { keepPaired } from "../lib/paired.mjs";
import { core } from "../lib/core.mjs";

const SP = await core("spaces/spaces.ts");
/** The bind's `args` of a channel group of a space: `{ group }` (its runtime name), else nothing. */
export const groupArgs = a => (a.space && a.talk ? { group: SP.runtimeName(a.space, a.talk) } : undefined);

export const CHANNELS = ["telegram", "whatsapp", "slack", "discord"];
/** The token without surrounding spaces, as a view of the same Buffer, or null when it is not a Telegram bot token. */
export const botToken = buf => helpers().botToken(buf);

/** A token typed in the page, checked with its service before the agreement (engine `checkSecrets`); null: not known here. */
export const checkSecret = async (a, name, buf, ctx) => (await helpers(boundRuntime()).checkToken?.(a.channel, name, buf, ctx)) ?? null;

const r = routed("channel.connect", "bind", a => {
  const args = { ...groupArgs(a), ...(a.owner ? { owner: a.owner } : {}) };
  return { kind: "channel", provider: a.channel, ...(Object.keys(args).length ? { args } : {}) };
});
export default {
  ...r,
  checkSecret,
  // A bot whose service names its owner (Discord), or whose owner is chosen in the page (Slack), is paired by its
  // connection: Alta keeps who (RFC 0041), never in the
  // run's result.
  async run(a, ctx) {
    const res = await r.run(a, ctx);
    if (!res || typeof res !== "object" || !("who" in res)) return res;
    const { who, ...rest } = res;
    if (rest.ok) keepPaired(a.channel, who);
    return rest;
  },
};
