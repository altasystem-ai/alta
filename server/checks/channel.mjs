// channel { id, state? }: a chat channel of the runtime has an account (configured), and no pairing request waits
// (paired). Answered by the bound runtime (alta-runtime §4); never an account id, a sender or a code.
//
// `paired` is Alta's too (RFC 0041): the runtime saying no request waits is not enough (nobody may have written yet),
// so the server also asks that it kept who was paired on the channel (lib/paired.mjs), which only an approved pairing
// writes. A channel group of a space (`group`) keeps the runtime's answer alone.
import { helpers } from "../runtimes/index.mjs";
import { routedCheck } from "../runtimes/route.mjs";
import { whoOn } from "../lib/paired.mjs";

export default async function channel(k, env, via = "") {
  const r = await routedCheck(k, env, via);
  if (k?.state !== "paired" || k.group !== undefined || r?.status !== "pass") return r;
  return whoOn(String(k.id)) ? r : { status: "fail", detail: `nobody is paired on ${String(k.id)} yet: send a message to the bot, then enter the code it answers` };
}
/** Tests reset the runtime's cache between two states of the fake. */
export const forget = () => helpers().forget?.channel?.();
